import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { review } from '../assets/civilization/seed32231-v55-desert-city/review.mjs';
import { DEFAULT_ACTIVE_MOBS } from '../src/mobs/engine.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const context=await browser.newContext({viewport:{width:720,height:360},isMobile:true,hasTouch:true});
const page=await context.newPage();
const report={scope:review.scope,chromium:browser.version(),errors:[]};
const historical={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),value:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const wait=(callback,arg,timeout=180000)=>page.waitForFunction(callback,arg,{timeout,polling:200});
const menu=()=>page.locator('#menu').tap();
const verifyResidents=process.argv.includes('--residents');
const verifyTavern=process.argv.includes('--duneflute');
const tavern=verifyTavern?(await import('../assets/civilization/seed32231-v55-desert-city/tavern-workday.mjs')).tavernWorkday:null;
const homes=verifyResidents?(await import('../assets/civilization/seed32231-v55-desert-city/residents.mjs')).desertCityHomes:[];
const first=homes[0];
const workdayKey=first?V8_STORAGE_PREFIX+'mythwrought-civ-'+first.id+'-workday-v1:'+review.scope.seed:null;
const residentStates=()=>page.evaluate(()=>window.__mythwroughtTest.stockDesertCityResidents());
const readWorkday=()=>page.evaluate(key=>localStorage.getItem(key),workdayKey);

async function visitHome(openMenu=true){
  if(openMenu)await menu();
  await page.evaluate(([x,feet,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),feet,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),first.route.at(-5));
  await page.locator('#closeHelp').tap();
}

function assertRegistered(rows){
  assert.deepEqual(rows.map(({id})=>id).sort(),homes.map(({id})=>id).sort());
  assert.ok(rows.every(({registrationRevision,placementRevision})=>registrationRevision===1&&placementRevision===1));
}

const tavernKey=tavern?V8_STORAGE_PREFIX+'mythwrought-civ-'+tavern.residentId+':duneflute-ledger-workday-v1:'+review.scope.seed:null;
const readTavernWorkday=()=>page.evaluate(key=>localStorage.getItem(key),tavernKey);
const dunefluteMarker=()=>page.locator('#navLandmarkList option[value="duneflute-tavern"]');
async function visitLedger(point,openMenu=true){
  if(openMenu)await menu();
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,y,z),point);
  await page.locator('#closeHelp').tap();
  await wait(([x,y,z])=>{
    const stance=window.__mythwroughtTest.m5ObservedPose();
    return stance.onGround&&!stance.creative&&Math.floor(stance.x)===x&&Math.floor(stance.z)===z&&Math.abs(stance.feet-y)<.03;
  },point);
}
async function awaitPublican(){
  return wait(({id,counter})=>{
    const row=window.__mythwroughtTest.stockDunefluteCityPublican();
    return row?.id===id&&row.registrationRevision===1&&row.placementRevision===1&&row.intent==='staff-tavern-ledger'&&
      row.actor?.grounded&&Math.hypot(...row.actor.position.map((value,axis)=>value-counter[axis]))<.21?row:null;
  },{id:tavern.residentId,counter:tavern.counter}).then(handle=>handle.jsonValue());
}

async function readWorld(){
  return page.evaluate(async scope=>{
    const [{ readReviewedSettlementReceipts },{ readVillagePlacementSave },{ mountainV8Storage }]=await Promise.all([
      import('/src/civilization/reviewed-settlement-startup.mjs'),
      import('/src/civilization/placement-save-repair.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    ]);
    const receipts=await readReviewedSettlementReceipts({...scope,indexedDB,verifyCurrent:()=>true});
    const save=readVillagePlacementSave(mountainV8Storage(localStorage),scope.seed,{includePack3:false});
    return {receipts,save};
  },review.scope);
}
async function active(){
  await wait(({seed,generator})=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator&&
    window.__mythwroughtTest?.m5ObservedPose()?.seed===seed,review.scope,480000);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:480000});
}
async function stockStreet(){
  await menu();
  await page.evaluate(()=>{
    window.__mythwroughtTest.teleportCave(2678,8,3330);
    window.__mythwroughtTest.setOrientation(-Math.PI/2,0);
  });
  await page.locator('#closeHelp').tap();
  await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround);
  await page.keyboard.down('w');
  try{
    await page.waitForFunction(()=>{
      const p=window.__mythwroughtTest.m5ObservedPose();
      return p.onGround&&p.x<=2677.76&&Math.abs(p.feet-8)<.12&&Math.abs(p.z-3330.5)<.1;
    },null,{timeout:90000});
  }finally{
    await page.keyboard.up('w');
  }
  return await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
}
page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,value})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,value);
  },historical);
  report.stage='install the exact candidate worker';
  const origin=process.env.MW_CITY_ORIGIN??'http://127.0.0.1:4222/';
  await page.goto(origin+'?alpha-preview&frontier-qualification=cloudwell-tube',{waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await menu();
  await page.locator('#seedInput').fill('27206');
  await page.locator('#switchWorld').tap();
  await wait(()=>window.__mythwroughtTest?.fourBiomeProfile()?.generator==='mythwrought-world-ascension-v73'&&
    Boolean(navigator.serviceWorker.controller));
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await context.setOffline(true);
  const startup=await page.goto(origin+'?alpha-preview&civ-qualification=reviewed-v55',{waitUntil:'domcontentloaded'});
  assert.ok(startup.fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  report.stage='create the native reviewed city through ordinary stock seed selection';
  await menu();
  await page.locator('#seedInput').fill(String(review.scope.seed));
  await page.locator('#switchWorld').tap();
  await active();
  const placed=await readWorld();
  assert.ok(placed.receipts&&placed.save);
  assert.deepEqual(placed.receipts.scope,review.scope);
  assert.equal(placed.receipts.placement.revision,1);
  assert.equal(placed.receipts.paving.revision,2);
  assert.deepEqual(JSON.parse(placed.receipts.placement.outcome).placements,review.selection);
  console.log('The offline stock writer placed all twenty exact buildings and completed the paired paving receipt');

  report.stage='walk a native city street and save through the stock menu';
  report.streetPose=await stockStreet();
  if(verifyResidents){
    report.stage='observe registered residents at original City beds';
    await wait(count=>window.__mythwroughtTest.stockDesertCityResidents().length===count,homes.length);
    assertRegistered(await residentStates());
    await visitHome();
    const moving=await wait(({id,home})=>{
      const row=window.__mythwroughtTest.stockDesertCityResidents().find(row=>row.id===id);
      const position=row?.actor?.position;
      return row?.actor?.grounded&&row.intent==='walk-to-home-door'&&
        Math.hypot(position[0]-home[0],position[2]-home[2])>1?row:null;
    },{id:first.id,home:first.route.at(-1)}).then(handle=>handle.jsonValue());
    const awake=await page.evaluate(()=>window.__mythwroughtTest.mobStatus().counts.awake);
    assert.ok(awake>0&&awake<=DEFAULT_ACTIVE_MOBS);
    report.residents={registered:homes.length,awake,moving};
  }
  if(verifyTavern){
    report.stage='observe the original grounded Duneflute workday';
    const [x,y,z]=tavern.standing;
    await visitLedger([x+1,y,z]);
    await page.locator('#miniMapButton').tap();
    assert.equal(await dunefluteMarker().count(),0);
    await page.locator('#closeExploration').tap();
    await visitLedger(tavern.standing);
    const publican=await awaitPublican();
    await page.locator('#miniMapButton').tap();
    assert.equal(await dunefluteMarker().textContent({timeout:15000}),'Duneflute Caravan Tavern');
    await page.locator('#closeExploration').tap();
    report.tavern={publican,neighborRefused:true,mapWitness:true};
  }
  await menu();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved',{exact:true}).waitFor({timeout:90000});
  if(verifyResidents){
    report.residents.savedWorkday=await readWorkday();
    assert.ok(report.residents.savedWorkday);
    const payload=JSON.parse(JSON.parse(report.residents.savedWorkday).payload);
    assert.equal(payload.id,first.id);
    assert.equal(payload.placement,review.placementSha256);
    report.residents.savedPosition=payload.movement.position;
  }
  if(verifyTavern){
    report.tavern.workday=await readTavernWorkday();
    const payload=JSON.parse(JSON.parse(report.tavern.workday).payload);
    assert.equal(payload.id,tavern.residentId);
    assert.equal(payload.placement,review.placementSha256);
    assert.ok(payload.movement.wait>0);
  }
  const saved=await readWorld();
  assert.deepEqual(saved,placed);
  report.stage='cold reopen the exact city and historical slot offline';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.deepEqual(await readWorld(),saved);
  if(verifyResidents){
    report.stage='recover the original resident workday offline';
    await wait(count=>window.__mythwroughtTest.stockDesertCityResidents().length===count,homes.length);
    assertRegistered(await residentStates());
    assert.equal(await readWorkday(),report.residents.savedWorkday);
    await visitHome(!(await page.locator('#closeHelp').isVisible()));
    const restored=await wait(id=>{
      const row=window.__mythwroughtTest.stockDesertCityResidents().find(row=>row.id===id);
      return row?.restored&&row.actor?.grounded?row:null;
    },first.id).then(handle=>handle.jsonValue());
    assert.ok(Math.hypot(...restored.actor.position.map((coordinate,axis)=>coordinate-report.residents.savedPosition[axis]))<1.5);
    report.residents.restored=restored;
    report.residents.exactColdWorkday=true;
  }
  if(verifyTavern){
    report.stage='restore the original staffed Duneflute venue offline';
    assert.equal(await readTavernWorkday(),report.tavern.workday);
    await visitLedger(tavern.standing,!(await page.locator('#closeHelp').isVisible()));
    const restored=await awaitPublican();
    assert.equal(restored.restored,true);
    await page.locator('#miniMapButton').tap();
    assert.equal(await dunefluteMarker().textContent({timeout:15000}),'Duneflute Caravan Tavern');
    await page.locator('#closeExploration').tap();
    report.tavern.restored=restored;
    report.tavern.exactColdWorkday=true;
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.value);
  assert.equal(await page.locator('#scene').evaluate(scene=>scene.getContext('webgl2').getError()),0);
  assert.deepEqual(report.errors,[]);
  report.receipts=[saved.receipts.placement.revision,saved.receipts.paving.revision];
  report.placementSha256=review.placementSha256;
  report.pavedStageSha256=review.pavedStageSha256;
  report.placements=review.selection.length;
  report.browserAppliedNativeCohort=true;
  report.exactColdOrdinarySave=true;
  report.pass=true;
  console.log('Walked the original street and cold recovered both city receipts and the original save offline');
}catch(error){
  report.failure=error.message;
  report.status=await page.locator('#status').textContent().catch(()=>null);
  report.observed=await page.evaluate(()=>({scene:document.querySelector('#scene')?.dataset,
    publican:window.__mythwroughtTest?.stockDunefluteCityPublican?.(),
    cityResidents:window.__mythwroughtTest?.stockDesertCityResidents?.()?.length,
    text:document.body.innerText.slice(-700)})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.MW_CITY_REPORT??'civ-reviewed-v55-desert-city-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
