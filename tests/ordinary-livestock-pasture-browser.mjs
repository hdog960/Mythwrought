import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { mobSaveKey } from '../src/mobs/live-game.mjs';
import { pack2StorageKey } from '../src/pack2-world.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const fixturePath = process.env.ALPHA_LIVESTOCK_PASTURE;
const output = process.env.ALPHA_LIVESTOCK_PASTURE_REPORT;
assert.ok(fixturePath && output, 'Set ALPHA_LIVESTOCK_PASTURE and ALPHA_LIVESTOCK_PASTURE_REPORT');
const followAndStay = process.argv.includes('--follow-and-stay');
const { seed, generator, spawn, natural, walked, follow, stay, pass, exactTerrainAndPack2 } = JSON.parse(await readFile(fixturePath, 'utf8'));
assert.ok(pass && exactTerrainAndPack2 && natural.homeChunk && walked.length);
const start = [Math.floor(spawn.x),spawn.feet,Math.floor(spawn.z)];
if(followAndStay)assert.ok(follow?.approachStops>0 && follow.route.length>1 && stay?.route.length>1);
const route = [start,...walked.slice(0,followAndStay?follow.approachStops:walked.length).map(row=>row.point)];
if(followAndStay)assert.deepEqual(route.at(-1),follow.route[0]);
const routeSha256 = createHash('sha256').update(JSON.stringify(route)).digest('hex');
const historicalKey = worldSlotKey(179);
const historicalSave = JSON.stringify({ schema:1, seed:179, edits:[[42,64,-42,3]] });
const terrainKey = V8_STORAGE_PREFIX + worldSlotKey(seed);
const rosterKey = V8_STORAGE_PREFIX + mobSaveKey(seed);
const pack2Key = V8_STORAGE_PREFIX + pack2StorageKey(seed);
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_EXECUTABLE_PATH, args:[
  '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
] });
const context = await browser.newContext({ viewport:{width:820,height:400}, isMobile:true, hasTouch:true });
let page = await context.newPage();
let observer;
const report = { seed, generator, routeSha256, stage:'install', errors:[], walked:[] };
const wait = (fn, arg, timeout=90000) => page.waitForFunction(fn, arg, {timeout,polling:90});
const active = () => wait(({seed,generator}) => {
  const game=window.__mythwroughtTest;
  const profile=game?.fourBiomeProfile();
  return profile?.seed===seed && profile.generator===generator &&
    document.querySelector('#scene').dataset.mobWriter==='active';
}, {seed,generator}, 180000);
const read = key => page.evaluate(key=>localStorage.getItem(key), key);
const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
const position = ([x,feet,z]) => wait(([x,feet,z]) => {
  const player=window.__mythwroughtTest.m5ObservedPose();
  return !player.creative && player.onGround && window.__mythwroughtTest.flightInfo().resident &&
    Math.abs(player.feet-feet)<.05 && Math.hypot(player.x-x-.5, player.z-z-.5)<.24;
}, [x,feet,z], 15000);
function observePage(){
  page.on('pageerror', error=>report.errors.push(error.message));
  page.on('dialog', dialog=>dialog.accept());
}
observePage();

async function walk(point) {
  const [x,,z] = point;
  await page.evaluate(([x,z]) => {
    document.activeElement?.blur();
    const game=window.__mythwroughtTest;
    const player=game.m5ObservedPose();
    game.setOrientation(Math.atan2(x-player.x,z-player.z),0);
  }, [x+.5,z+.5]);
  await page.keyboard.down('w');
  try {
    const result = await page.evaluate(([x,feet,z]) => new Promise(resolve => {
      const game=window.__mythwroughtTest;
      const end=performance.now()+24000;
      function sample() {
        const player=game.m5ObservedPose();
        const dx=x+.5-player.x,dz=z+.5-player.z;
        if ((!player.creative && player.onGround && Math.abs(player.feet-feet)<.05 && Math.hypot(dx,dz)<.12) ||
            performance.now()>=end) {
          document.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW',bubbles:true}));
          resolve(player);
          return;
        }
        if(Math.hypot(dx,dz)>.085) game.setOrientation(Math.atan2(dx,dz),0);
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }), point);
    assert.ok(result.onGround && !result.creative && Math.abs(result.feet-point[1])<.05 &&
      Math.hypot(result.x-point[0]-.5,result.z-point[2]-.5)<.12, JSON.stringify({point,result}));
    return result;
  } finally { await page.keyboard.up('w'); }
}

const decode = raw => JSON.parse(JSON.parse(raw).payload);
const readRoster = async () => decode(await read(rosterKey));
async function aimedNaturalCow() {
  return (await wait(({origin,homeChunk}) => {
    const game=window.__mythwroughtTest;
    const player=game.m5ObservedPose();
    for(const row of game.mobRoster()) {
      if(row.species!=='cow'||!['idle','active'].includes(row.state))continue;
      const actor=game.mobAcceptanceSnapshot(row.id).tracked;
      if(!actor?.grounded||actor.juvenile||actor.homeChunk!==homeChunk||
         !actor.origin?.every((value,index)=>value===origin[index]))continue;
      const [x,feet,z]=actor.position;
      if(Math.hypot(x-player.x,feet-player.feet,z-player.z)>1.72)continue;
      const ground=[Math.floor(x),Math.floor(feet-.02),Math.floor(z)];
      if(game.block(...ground)!==1)continue;
      game.aimAtStagedPoint(x,feet+actor.species.body.height*.55,z);
      return {id:actor.id,origin:actor.origin,homeChunk,position:actor.position,ground,player};
    }
  },natural,35000)).jsonValue();
}

async function followNaturalCow(id) {
  async function nearby(aim=false){
    return (await wait(({id,natural,aim})=>{
      const game=window.__mythwroughtTest;
      const {tracked}=game.mobAcceptanceSnapshot(id);
      const player=game.m5ObservedPose();
      if(!tracked?.grounded||tracked.juvenile||tracked.homeChunk!==natural.homeChunk||
        !tracked.origin?.every((value,axis)=>value===natural.origin[axis]))return null;
      const [x,feet,z]=tracked.position;
      const range=Math.hypot(x-player.x,feet-player.feet,z-player.z);
      if(range>1.95||!player.onGround||player.creative||!game.flightInfo().resident)return null;
      if(aim)game.aimAtStagedPoint(x,feet+tracked.species.body.height*.55,z);
      return {actor:tracked.position,player,range};
    },{id,natural,aim},24000)).jsonValue();
  }
  const actor=()=>page.evaluate(id=>window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked,id);
  const distance=(a,b)=>Math.hypot(...a.map((value,axis)=>value-b[axis]));
  report.stage='guide the original cow along the supported pasture with stock Follow';
  const initial=(await actor()).position;
  await page.locator('#mobFollow').tap();
  assert.equal(await page.locator('#mobInfo').textContent(),'Cow ordered to follow');
  await page.locator('#closeHelp').tap();
  report.follow={initial,steps:[]};
  for(const point of follow.route.slice(1)){
    await walk(point);
    report.follow.steps.push({point,...await nearby()});
  }
  const followed=await nearby(true);
  report.follow.finished=followed;
  assert.ok(distance(initial,followed.actor)>4.4,JSON.stringify(report.follow));
  report.stage='check stock Stay while Survival walks away and returns';
  await page.locator('#menu').tap();
  if(!await page.locator('#advancedMenu').evaluate(details=>details.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#mobStay').tap();
  assert.equal(await page.locator('#mobInfo').textContent(),'Cow ordered to stay');
  const saved=await readRoster();
  assert.ok(saved.stayingTames.includes(id));
  const stationed=saved.engine.entities.find(row=>row.id===id).position;
  await page.locator('#closeHelp').tap();
  for(const point of stay.route.slice(1))await walk(point);
  const away=await pose();
  const held=await actor();
  assert.ok(held?.grounded&&distance(stationed,held.position)<.15);
  assert.ok(distance([away.x,away.feet,away.z],stationed)>3.25);
  for(const point of stay.route.toReversed().slice(1))await walk(point);
  const back=await nearby();
  assert.ok(distance(stationed,back.actor)<.15);
  report.stay={stationed,away,originalActor:held.position,back};
  await page.locator('#menu').tap();
}

try {
  const initTarget=followAndStay?context:page;
  await initTarget.addInitScript(({selection,historicalKey,historicalSave,rosterKey}) => {
    window.pastureInitialRoster=localStorage.getItem(rosterKey);
    if (localStorage.getItem(selection)!==null) return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(historicalKey,historicalSave);
  }, {selection:SELECTED_SEED_KEY,historicalKey,historicalSave,rosterKey});
  const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4181/';
  const url=new URL('?alpha-preview',origin).href;
  await page.goto(url);
  await wait(()=>Boolean(window.__mythwroughtTest));
  assert.equal(await page.evaluate(async () => {
    const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }),true);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  if(followAndStay){
    observer=await context.newPage();
    assert.ok((await observer.goto(new URL('assets/icon.svg',origin).href)).ok());
    assert.equal(await observer.evaluate(()=>document.documentElement.localName),'svg');
    await page.bringToFront();
  }
  await context.setOffline(true);
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  report.build=await page.locator('meta[data-mw-release]').getAttribute('content');
  assert.equal(report.build,'20261213-underworld-new-world-rc1');
  if(await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const terrain=await read(terrainKey);
  const pack2=followAndStay?await read(pack2Key):undefined;
  assert.ok(terrain);
  assert.equal(await read(historicalKey),historicalSave);
  await position(start);
  report.stage='walk from real spawn to the original natural pasture';
  report.spawn=await pose();
  for(const point of route.slice(1)) report.walked.push(await walk(point));
  report.stage='observe and tame the original naturally spawned adult cow';
  const target=report.natural=await aimedNaturalCow();
  await page.locator('#menu').tap();
  if(!await page.locator('#advancedMenu').evaluate(details=>details.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#mobInteract').tap();
  assert.match(await page.locator('#mobInfo').textContent(),/Cow tamed/);
  const tamed=await readRoster();
  assert.ok(tamed.tamed.some(([id,owner])=>id===target.id&&owner==='player'));
  assert.deepEqual(tamed.creativeSpawnIds??[],[]);
  assert.ok(!tamed.livestockCare?.some(([id])=>id===target.id));
  report.stage='graze the same owned cow on the original grass';
  await page.locator('#closeHelp').tap();
  const grazing=report.grazing=await aimedNaturalCow();
  assert.equal(grazing.id,target.id);
  await page.locator('#menu').tap();
  if(!await page.locator('#advancedMenu').evaluate(details=>details.open))await page.locator('#advancedMenu summary').tap();
  await page.getByRole('button',{name:'GRAZE OWNED ANIMAL',exact:true}).tap();
  assert.match(await page.locator('#mobInfo').textContent(),/Cow grazed on natural pasture/);
  if(followAndStay)await followNaturalCow(target.id);
  let exact=await read(rosterKey);
  report.stage='reopen the same owned cow and exact care with the origin disconnected';
  if(followAndStay){
    const beforeClose=decode(exact);
    await page.close();
    exact=await observer.evaluate(key=>localStorage.getItem(key),rosterKey);
    const afterClose=decode(exact);
    const savedCow=roster=>roster.engine.entities.find(row=>row.id===target.id);
    const savedCare=roster=>roster.livestockCare.find(([id])=>id===target.id);
    assert.deepEqual(savedCow(afterClose),savedCow(beforeClose));
    assert.ok(afterClose.stayingTames.includes(target.id));
    const [id,graze,drink]=savedCare(afterClose);
    assert.equal(id,target.id);
    assert.ok(drink===0&&graze>0&&graze<=savedCare(beforeClose)[1]);
    report.beforeCloseCare=savedCare(beforeClose);
    page=await context.newPage();
    observePage();
    assert.ok((await page.goto(url,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  }else assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  const after=decode(exact);
  report.care=after.livestockCare.find(([id])=>id===target.id);
  assert.ok(report.care?.[1]>0);
  assert.equal(report.care[2],0);
  assert.equal(await read(terrainKey),terrain);
  await active();
  assert.equal(await page.evaluate(()=>window.pastureInitialRoster),exact);
  const recovered=await readRoster();
  assert.deepEqual(recovered.livestockCare.find(([id])=>id===target.id),report.care);
  assert.ok(recovered.tamed.some(([id,owner])=>id===target.id&&owner==='player'));
  if(followAndStay){
    assert.ok(recovered.stayingTames.includes(target.id));
    assert.deepEqual(recovered.engine.entities.find(row=>row.id===target.id),after.engine.entities.find(row=>row.id===target.id));
    assert.equal(await read(pack2Key),pack2);
    report.exactColdStay=true;
  }
  assert.equal(await read(terrainKey),terrain);
  assert.equal(await read(historicalKey),historicalSave);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',pass:true,originDisconnected:true,terrainExact:true,historicalPreserved:true,exactCareRecovered:true});
} catch(error) {
  report.failure=error.message;
  report.observed=await page.evaluate(() => ({pose:window.__mythwroughtTest?.m5ObservedPose(),
    roster:window.__mythwroughtTest?.mobRoster(),notice:document.querySelector('#notice')?.textContent})).catch(()=>null);
  throw error;
} finally {
  await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  await browser.close();
}
