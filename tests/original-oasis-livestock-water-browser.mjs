import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile, writeFile} from 'node:fs/promises';
import {WATER_CANDIDATE_ID} from '../src/block-packs/pack-2/water.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {mobSaveKey} from '../src/mobs/live-game.mjs';
import {pack2StorageKey} from '../src/pack2-world.mjs';
import {SELECTED_SEED_KEY, worldSlotKey} from '../src/seeds.mjs';

const fixture = process.env.ALPHA_ORIGINAL_OASIS_CARE;
const output = process.env.ALPHA_ORIGINAL_OASIS_CARE_REPORT;
assert.ok(fixture && output, 'Set the original oasis fixture and fresh report paths');
const native = JSON.parse(await readFile(fixture, 'utf8'));
const {seed, generator, actorId, preparedRoster, stance} = native;
assert.ok(native.pass && native.terrainAndPack2Exact);
assert.equal(native.rosterKey, mobSaveKey(seed));
const rosterKey = V8_STORAGE_PREFIX + native.rosterKey;
const terrainKey = V8_STORAGE_PREFIX + worldSlotKey(seed);
const pack2Key = V8_STORAGE_PREFIX + pack2StorageKey(seed);
const historical = {selection:SELECTED_SEED_KEY, key:worldSlotKey(179),
  raw:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const water = stance.waterId.slice('water:'.length).split('/').map(Number);
const origin = process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4181/';
const {chromium} = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context = await browser.newContext({viewport:{width:820,height:400},isMobile:true,hasTouch:true});
const report = {seed,generator,stage:'install',errors:[],
  scope:'Original generated oasis with one prepared owned animal and a supported player stance'};
let page;
const wait = (fn, arg, timeout=90000) => page.waitForFunction(fn,arg,{timeout,polling:100});
const active = () => wait(({seed,generator})=>{
  const profile=window.__mythwroughtTest?.fourBiomeProfile();
  return profile?.seed===seed&&profile.generator===generator&&document.querySelector('#scene').dataset.mobWriter==='active';
},{seed,generator},180000);
const rawAt = (surface,key) => surface.evaluate(name=>localStorage.getItem(name),key);
const decode = raw => JSON.parse(JSON.parse(raw).payload);

async function launch(){
  page=await context.newPage();
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('dialog',dialog=>dialog.accept());
  return page.goto(new URL('?alpha-preview',origin).href,{waitUntil:'domcontentloaded'});
}

async function aimAtOriginalWaterAnimal(){
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
  const [x,feet,z]=stance.approach;
  await page.evaluate(point=>window.__mythwroughtTest.teleportCave(...point),[Math.floor(x),feet,Math.floor(z)]);
  const observed=await wait(({actorId,stance,water})=>{
    const game=window.__mythwroughtTest;
    const player=game.m5ObservedPose(), animal=game.mobAcceptanceSnapshot(actorId).tracked;
    if(!player.onGround||player.creative||!game.flightInfo().resident||!animal?.grounded||animal.juvenile)return false;
    if(Math.hypot(player.x-stance.approach[0],player.feet-stance.approach[1],player.z-stance.approach[2])>.08||
       Math.hypot(...animal.position.map((value,axis)=>value-stance.point[axis]))>.08)return false;
    const [ax,ay,az]=animal.position;
    game.aimAtStagedPoint(ax,ay+animal.species.body.height*.58,az);
    return {player,actor:animal.id,position:animal.position,waterBlock:game.block(...water)};
  },{actorId,stance,water});
  const witness=await observed.jsonValue();
  assert.equal(witness.waterBlock,WATER_CANDIDATE_ID);
  return witness;
}

try{
  await context.addInitScript(({historical,rosterKey})=>{
    window.oasisEntryRoster=localStorage.getItem(rosterKey);
    if(localStorage.getItem(historical.selection)!==null)return;
    localStorage.setItem(historical.selection,'179');
    localStorage.setItem(historical.key,historical.raw);
  },{historical,rosterKey});
  await launch();
  await wait(()=>Boolean(window.__mythwroughtTest));
  assert.equal(await page.evaluate(async()=>{
    const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }),true);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  const observer=await context.newPage();
  assert.ok((await observer.goto(new URL('assets/icon.svg',origin).href)).ok());
  assert.equal(await observer.evaluate(()=>document.documentElement.localName),'svg');
  await page.bringToFront();
  await context.setOffline(true);
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.build,'20261213-underworld-new-world-rc1');
  const terrain=await rawAt(page,terrainKey);
  const pack2=await rawAt(page,pack2Key);
  assert.ok(terrain);
  assert.equal(await rawAt(page,historical.key),historical.raw);
  await page.close();
  await observer.evaluate(({key,roster})=>localStorage.setItem(key,roster),{key:rosterKey,roster:preparedRoster});
  assert.ok((await launch()).fromServiceWorker());
  assert.equal(await page.evaluate(()=>window.oasisEntryRoster),preparedRoster);
  await active();
  report.stage='verify the original water and use the stock livestock action';
  report.source={id:stance.waterId,cell:water,...await aimAtOriginalWaterAnimal()};
  await page.locator('#menu').tap();
  if(!await page.locator('#advancedMenu').evaluate(details=>details.open))await page.locator('#advancedMenu summary').tap();
  const waterButton=page.getByRole('button',{name:'WATER OWNED ANIMAL',exact:true});
  await waterButton.tap();
  assert.match(await page.locator('#mobInfo').textContent(),/Cow drank from a natural water source/);
  const careRow=raw=>decode(raw).livestockCare.find(([id])=>id===actorId);
  report.care=careRow(await rawAt(page,rosterKey));
  assert.deepEqual(report.care,[actorId,0,120000]);
  await waterButton.tap();
  assert.match(await page.locator('#mobInfo').textContent(),/Cow has recently drunk/);
  await page.close();
  const saved=await rawAt(observer,rosterKey);
  report.savedCare=careRow(saved);
  assert.deepEqual(report.savedCare.slice(0,2),[actorId,0]);
  assert.ok(report.savedCare[2]>0&&report.savedCare[2]<=report.care[2]);
  report.stage='recover the original water care and historical save offline';
  assert.ok((await launch()).fromServiceWorker());
  assert.equal(await page.evaluate(()=>window.oasisEntryRoster),saved);
  await active();
  const recovered=decode(await rawAt(page,rosterKey));
  assert.deepEqual(recovered.livestockCare.find(([id])=>id===actorId),report.savedCare);
  assert.ok(recovered.tamed.some(([id,owner])=>id===actorId&&owner==='player'));
  assert.equal(await rawAt(page,terrainKey),terrain);
  assert.equal(await rawAt(page,pack2Key),pack2);
  assert.equal(await rawAt(page,historical.key),historical.raw);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',pass:true,duplicateRefused:true,exactColdRoster:true,
    terrainExact:true,pack2Exact:true,historicalPreserved:true});
}catch(error){
  report.failure=error.message;
  throw error;
}finally{
  try{await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});}
  finally{await browser.close();}
}
