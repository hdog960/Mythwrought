import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { mobSaveKey } from '../src/mobs/live-game.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const fixturePath = process.env.ALPHA_LIVESTOCK_ROUTE;
const output = process.env.ALPHA_LIVESTOCK_PAIR_REPORT;
assert.ok(fixturePath && output, 'Set ALPHA_LIVESTOCK_ROUTE and ALPHA_LIVESTOCK_PAIR_REPORT');
const ownershipPath = process.env.ALPHA_LIVESTOCK_OWNERSHIP;
const nativeOwnership = ownershipPath ? JSON.parse(await readFile(ownershipPath, 'utf8')) : null;
const groundPath = process.env.ALPHA_LIVESTOCK_GROUND;
const ground = groundPath ? JSON.parse(await readFile(groundPath, 'utf8')) : null;
const requestedSpecies = process.env.ALPHA_LIVESTOCK_SPECIES;
assert.ok(!requestedSpecies || ['cow','horse'].includes(requestedSpecies));
const observedSpecies = nativeOwnership ? ['cow'] : requestedSpecies ? [requestedSpecies] : ['cow','horse'];
const { seed, generator, start, end, route, forward, reverse, routeSha256 } = JSON.parse(await readFile(fixturePath, 'utf8'));
assert.deepEqual(route[0], start);
assert.deepEqual(route.at(-1), end);
assert.ok(forward.ok && reverse.ok);
assert.equal(createHash('sha256').update(JSON.stringify(route)).digest('hex'), routeSha256);
if(nativeOwnership){
  assert.deepEqual([nativeOwnership.seed,nativeOwnership.generator],[seed,generator]);
  assert.ok(nativeOwnership.pass&&nativeOwnership.coldExactRoster&&nativeOwnership.exactTerrainAndPack2);
  assert.equal(nativeOwnership.west.ownership.length,2);
  assert.deepEqual(nativeOwnership.west.ownership[0].approach[0],end);
  assert.deepEqual(nativeOwnership.west.ownership[1].approach[0],nativeOwnership.west.ownership[0].approach.at(-1));
}
if(ground){
  assert.ok(nativeOwnership&&ground.exactTerrainAndPack2);
  assert.deepEqual([ground.seed,ground.generator,ground.origins],
    [seed,generator,nativeOwnership.west.ownership.map(actor=>actor.origin)]);
  assert.equal(createHash('sha256').update(JSON.stringify(ground.connections)).digest('hex'),ground.sha256);
}
const historicalKey = worldSlotKey(179);
const historicalSave = JSON.stringify({ schema:1, seed:179, edits:[[42,64,-42,3]] });
const terrainKey = V8_STORAGE_PREFIX + worldSlotKey(seed);
const rosterKey = V8_STORAGE_PREFIX + mobSaveKey(seed);
const report = { seed, generator, routeSha256, stage:'install', errors:[], walked:[], pairs:{}, observedSpecies };
const reportBytes = () => JSON.stringify(report,null,2)+'\n';
await writeFile(output,reportBytes(),{flag:'wx'});
async function saveReport() {
  const temporary=output+'.writing';
  await writeFile(temporary,reportBytes(),{flag:'wx'});
  await rename(temporary,output);
}
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_EXECUTABLE_PATH, args:[
  '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
] });
const context = await browser.newContext({ viewport:{width:820,height:400}, isMobile:true, hasTouch:true });
const page = await context.newPage();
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
page.on('pageerror', error=>report.errors.push(error.message));
page.on('dialog', dialog=>dialog.accept());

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

async function observePair(species) {
  const pair = await (await wait(({species,end,origins}) => {
    const game = window.__mythwroughtTest;
    const actors = game.mobRoster().filter(mob => mob.species===species && ['idle','active'].includes(mob.state))
      .map(mob=>game.mobAcceptanceSnapshot(mob.id).tracked)
      .filter(actor=>actor?.grounded && !actor.juvenile && actor.homeChunk && actor.origin &&
        Math.hypot(actor.position[0]-end[0]-.5, actor.position[1]-end[1], actor.position[2]-end[2]-.5)<=18)
      .filter(actor=>actor.homeChunk===[Math.floor(actor.origin[0]/16),Math.floor(actor.origin[2]/16),0].join(','));
    const selected=origins?
      origins.map(origin=>actors.find(actor=>actor.origin.every((value,index)=>Math.abs(value-origin[index])<.02))):
      actors.slice(0,2);
    if(selected.length<2||selected.some(actor=>!actor)) return false;
    return selected.map(({id,position,origin,homeChunk})=>({id,position,origin,homeChunk}));
  }, {species,end,origins:nativeOwnership?.west.ownership.map(actor=>actor.origin)}, 240000)).jsonValue();
  assert.notEqual(pair[0].id,pair[1].id);
  assert.notDeepEqual(pair[0].origin,pair[1].origin);
  return pair;
}

async function liveApproach(original,entry){
  const distance=(a,b)=>Math.hypot(...a.map((coordinate,axis)=>coordinate-b[axis]));
  const coordinates=key=>key.split(',').map(Number);
  const stand=([x,feet,z])=>[x+.5,feet,z+.5];
  const observations=entry.pursuit=[];
  async function live(){
    return page.evaluate(({id,origin})=>{
      const game=window.__mythwroughtTest,player=game.m5ObservedPose();
      const {tracked}=game.mobAcceptanceSnapshot(id);
      if(!player.onGround||player.creative||!tracked?.grounded||tracked.juvenile||
        !['active','idle'].includes(tracked.state)||!tracked.origin.every((value,index)=>value===origin[index]))return null;
      const others=game.mobRoster().filter(actor=>actor.id!==id&&actor.state!=='dormant').map(actor=>actor.position);
      return {player,actor:tracked.position,others,height:tracked.species.body.height};
    },original);
  }
  for(let attempt=0;attempt<36;attempt++){
    const state=await live();
    if(!state){await page.waitForTimeout(150);continue;}
    const {player,actor,others,height}=state;
    const current=[player.x,player.feet,player.z];
    const near=(point,target=actor,neighbors=others)=>{
      const range=distance(point,target);
      return range<=1.58&&neighbors.every(other=>distance(point,other)>range+.1);
    };
    if(near(current)){
      await page.locator('#menu').tap();
      const paused=await live();
      if(paused&&near([paused.player.x,paused.player.feet,paused.player.z],paused.actor,paused.others)){
        await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y,z),
          [paused.actor[0],paused.actor[1]+height*.55,paused.actor[2]]);
        return {id:original.id,actor:paused.actor,player:paused.player};
      }
      await page.locator('#closeHelp').tap();
      continue;
    }
    const start=[Math.floor(player.x),Math.round(player.feet),Math.floor(player.z)].join(',');
    assert.ok(ground.connections[start],JSON.stringify({start,player}));
    const visited=new Set([start]),queue=[{key:start,prior:null}];
    let best=queue[0],closest=distance(stand(coordinates(start)),actor);
    for(let index=0;index<queue.length;index++){
      const row=queue[index],point=stand(coordinates(row.key)),range=distance(point,actor);
      if(near(point)){best=row;break;}
      if(range<closest){best=row;closest=range;}
      for(const key of ground.connections[row.key]){
        if(visited.has(key))continue;
        visited.add(key);
        queue.push({key,prior:row});
      }
    }
    const route=[];
    for(let row=best;row.prior;row=row.prior)route.unshift(coordinates(row.key));
    observations.push({start,actor,steps:route.slice(0,3)});
    for(const point of route.slice(0,3))entry.walked.push(await walk(point));
    if(!route.length)await page.waitForTimeout(150);
    if((attempt+1)%4===0)await saveReport();
  }
  assert.fail('No supported live approach reached original cow '+original.id);
}

async function ownOriginalPair(pair){
  report.ownership=[];
  for(const [index,source] of nativeOwnership.west.ownership.entries()){
    const original=pair[index],entry={original,walked:[]};
    report.ownership.push(entry);
    report.stage='approach original cow '+original.id;
    if(!ground)for(const point of source.approach.slice(1)) entry.walked.push(await walk(point));
    const witness=ground?await liveApproach(original,entry):await wait(({id,origin})=>{
      const game=window.__mythwroughtTest,player=game.m5ObservedPose();
      const {tracked}=game.mobAcceptanceSnapshot(id);
      if(!player.onGround||player.creative||!tracked?.grounded||tracked.juvenile||
        !['active','idle'].includes(tracked.state)||!tracked.origin.every((value,index)=>value===origin[index]))return null;
      const [x,feet,z]=tracked.position;
      if(Math.hypot(x-player.x,feet-player.feet,z-player.z)>1.75)return null;
      game.aimAtStagedPoint(x,feet+tracked.species.body.height*.55,z);
      return {id,actor:tracked.position,player};
    },original,24000).then(handle=>handle.jsonValue());
    entry.witness=witness;
    if(!ground)await page.locator('#menu').tap();
    if(!await page.locator('#advancedMenu').evaluate(details=>details.open))await page.locator('#advancedMenu summary').tap();
    await page.locator('#mobInteract').tap();
    assert.equal(await page.locator('#mobInfo').textContent(),'Cow tamed');
    let roster=JSON.parse(JSON.parse(await read(rosterKey)).payload);
    assert.ok(roster.tamed.some(([id,owner])=>id===original.id&&owner==='player'));
    await page.locator('#mobStay').tap();
    assert.equal(await page.locator('#mobInfo').textContent(),'Cow ordered to stay');
    await page.getByRole('button',{name:'GRAZE OWNED ANIMAL',exact:true}).tap();
    assert.equal(await page.locator('#mobInfo').textContent(),'Cow grazed on natural pasture');
    roster=JSON.parse(JSON.parse(await read(rosterKey)).payload);
    assert.ok(roster.stayingTames.includes(original.id));
    entry.care=roster.livestockCare.find(([id])=>id===original.id);
    assert.ok(entry.care[1]>0);
    await page.locator('#closeHelp').tap();
    await saveReport();
  }
}

try {
  await page.addInitScript(({selection,historicalKey,historicalSave,rosterKey}) => {
    window.originalPairInitialRoster=localStorage.getItem(rosterKey);
    if (localStorage.getItem(selection)!==null) return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(historicalKey,historicalSave);
  }, {selection:SELECTED_SEED_KEY,historicalKey,historicalSave,rosterKey});
  await page.goto(new URL('?alpha-preview',process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4181/').href);
  await wait(()=>Boolean(window.__mythwroughtTest));
  assert.equal(await page.evaluate(async () => {
    const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }),true);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  report.build=await page.locator('meta[data-mw-release]').getAttribute('content');
  assert.equal(report.build,nativeOwnership?'20261213-frontier-cave-relics-rc1':'20261213-underworld-new-world-rc1');
  if(await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const terrain=await read(terrainKey);
  assert.ok(terrain);
  assert.equal(await read(historicalKey),historicalSave);
  await position(start);
  report.stage='walk from the actual stock spawn to the original observer';
  report.spawn=await pose();
  for (const point of route.slice(1)) report.walked.push(await walk(point));
  await position(end);
  await saveReport();
  for (const species of observedSpecies) {
    report.stage='observe a natural grounded adult '+species+' pair';
    report.pairs[species]=await observePair(species);
    await saveReport();
  }
  if(nativeOwnership)await ownOriginalPair(report.pairs.cow);
  assert.equal(await read(terrainKey),terrain);
  const roster=await read(rosterKey);
  if(roster) assert.deepEqual(JSON.parse(JSON.parse(roster).payload).creativeSpawnIds??[],[]);
  if(nativeOwnership){
    const saved=JSON.parse(JSON.parse(roster).payload);
    for(const entry of report.ownership){
      entry.finalCare=saved.livestockCare.find(([id])=>id===entry.original.id);
      assert.ok(entry.finalCare?.[1]>0);
    }
  }
  report.stage='reopen exact terrain and historical save with the origin disconnected';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  if(nativeOwnership){
    assert.equal(await page.evaluate(()=>window.originalPairInitialRoster),roster);
    const recovered=JSON.parse(JSON.parse(roster).payload);
    for(const {original,finalCare} of report.ownership){
      assert.ok(recovered.tamed.some(([id,owner])=>id===original.id&&owner==='player'));
      assert.ok(recovered.stayingTames.includes(original.id));
      assert.deepEqual(recovered.livestockCare.find(([id])=>id===original.id),finalCare);
    }
    report.exactColdOwnedPair=true;
  }
  assert.equal(await read(terrainKey),terrain);
  assert.equal(await read(historicalKey),historicalSave);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',pass:true,originDisconnected:true,terrainExact:true,historicalPreserved:true});
} catch(error) {
  report.failure=error.message;
  report.observed=await page.evaluate(() => ({pose:window.__mythwroughtTest?.m5ObservedPose(),
    roster:window.__mythwroughtTest?.mobRoster(),notice:document.querySelector('#notice')?.textContent})).catch(()=>null);
  throw error;
} finally {
  await saveReport();
  await browser.close();
}
