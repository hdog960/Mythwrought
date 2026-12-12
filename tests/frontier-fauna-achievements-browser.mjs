import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {frontierFaunaGeneration} from '../src/age-of-integration/frontier-fauna-observation.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {frontierProgressAchievements} from '../src/veilreach-expansion/frontier-progress-achievements.mjs';

const {seed,results}=JSON.parse(await readFile(process.env.FRONTIER_FAUNA_PLAN,'utf8'));
const habitat=results.find(({layout})=>layout===process.env.FRONTIER_FAUNA_LAYOUT);
const award=frontierProgressAchievements.find(({requires})=>requires.length===habitat?.observed.length&&
  requires.every(({source,kind})=>kind==='frontier-wildlife-observed'&&habitat.observed.some(({id})=>id===source)));
assert.ok(award);
const {layout,generator}=habitat,achievements='adventure:frontier-achievements';
const prior={key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,layout,generator,errors:[],groundedTestStaging:true,sightings:[]};
const wait=(predicate,arg,timeout=45000)=>page.waitForFunction(predicate,arg,{timeout,polling:100});
const journal=page.locator('dialog.adventure-fixture-dialog');
const ready=()=>wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected&&
  document.querySelector('#scene')?.dataset.mobWriter==='active',generator);

function records(generation){
  return page.evaluate(({database,store,key})=>new Promise((resolve,reject)=>{
    const open=indexedDB.open(database);
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      if(!db.objectStoreNames.contains(store)){db.close();resolve(null);return;}
      const tx=db.transaction(store),get=tx.objectStore(store).get(key);
      tx.oncomplete=()=>{db.close();resolve(get.result??null);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  }),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,key:JSON.stringify(['world:'+seed,generator,generation])});
}

async function waitReceipt(generation,id){
  for(let attempt=0;attempt<490;attempt++){
    const saved=JSON.parse(await records(generation))?.receipts.find(row=>row.claim===id);
    if(saved)return saved;
    await page.waitForTimeout(100);
  }
  assert.fail('Missing verified sighting or award '+id);
}

async function place(point){
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),point);
  await wait(([x,y,z])=>{
    const game=window.__mythwroughtTest,pose=game.m5ObservedPose();
    return pose.onGround&&game.flightInfo().resident&&Math.abs(y-pose.feet)<.04&&Math.hypot(x-pose.x,z-pose.z)<.13;
  },point);
}

async function lookForAnimal({id,perch,stance,flyer}){
  await place(stance);
  await wait(id=>window.__mythwroughtTest.frontierWildlife(id).some(row=>row.state==='active'||row.state==='idle'),id);
  await page.evaluate(({id,flyer})=>{
    window.stopTrackingFrontierFauna=false;
    function follow(){
      if(window.stopTrackingFrontierFauna)return;
      const game=window.__mythwroughtTest;
      const animal=game.frontierWildlife(id).find(row=>row.state==='active'||row.state==='idle');
      if(animal&&(!flyer||animal.motionMode==='fly'&&!animal.grounded)){
        const [x,y,z]=animal.position;
        game.aimAtStagedPoint(x,y+animal.species.body.height*.6,z);
      }
      requestAnimationFrame(follow);
    }
    requestAnimationFrame(follow);
  },{id,flyer});
  try{
    const receipt=await waitReceipt(frontierFaunaGeneration,id),proof=JSON.parse(receipt.outcome);
    assert.equal(proof.source,id);
    assert.deepEqual(proof.perch,perch);
    assert.equal(proof.airborne,flyer);
    assert.equal(receipt.request.source,'frontier-wildlife-observed');
    return {id,revision:receipt.revision,proof,stance};
  }finally{
    await page.evaluate(()=>{window.stopTrackingFrontierFauna=true;});
  }
}

async function reopen(){
  await context.setOffline(true);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await ready();
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },{...prior,selection:SELECTED_SEED_KEY});
  await page.goto((process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4325/')+'?alpha-preview&frontier-fauna='+layout,
    {waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await ready();
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  await page.locator('#menu').tap();
  await page.locator('#skySetDay').tap();
  await page.locator('#closeHelp').tap();
  await page.getByRole('button',{name:'Adventure Journal',exact:true}).waitFor();
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(JSON.parse(await records(frontierFaunaGeneration)).revision,0);
  for(const [index,source] of habitat.observed.entries()){
    report.stage=source.id;
    const sight=await lookForAnimal(source);
    report.sightings.push(sight);
    console.log('Observed',source.id,sight.proof.actorId);
    if(index===0){
      const bytes=await records(frontierFaunaGeneration);
      await reopen();
      assert.equal(await records(frontierFaunaGeneration),bytes);
    }
  }
  const badge=await waitReceipt(achievements,award.id);
  assert.equal(JSON.parse(badge.outcome).fauna.length,2);
  const generations=[frontierFaunaGeneration,achievements],snapshots=await Promise.all(generations.map(records));
  await reopen();
  await page.getByRole('button',{name:'Adventure Journal',exact:true}).tap();
  await journal.getByRole('heading',{name:award.name,exact:true}).waitFor();
  assert.deepEqual(await Promise.all(generations.map(records)),snapshots);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',pass:true,badge:award.id,exactOfflineRecovery:true,priorSavePreserved:true});
  console.log('Recovered',award.name,'and both original sightings offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(ids=>({status:document.querySelector('#status')?.textContent,
    pose:window.__mythwroughtTest?.m5ObservedPose(),daylight:document.querySelector('#scene')?.dataset.skyDaylight,
    animals:ids.map(id=>window.__mythwroughtTest?.frontierWildlife(id)??[])}),habitat.observed.map(row=>row.id)).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.FRONTIER_FAUNA_REPORT,JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
