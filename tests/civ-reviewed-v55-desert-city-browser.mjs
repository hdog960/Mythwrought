import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { review } from '../assets/civilization/seed32231-v55-desert-city/review.mjs';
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
  await menu();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved',{exact:true}).waitFor({timeout:90000});
  const saved=await readWorld();
  assert.deepEqual(saved,placed);
  report.stage='cold reopen the exact city and historical slot offline';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.deepEqual(await readWorld(),saved);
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
    text:document.body.innerText.slice(-700)})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.MW_CITY_REPORT??'civ-reviewed-v55-desert-city-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
