import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {frontierFaunaGeneration} from '../src/age-of-integration/frontier-fauna-observation.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {FRONTIER_FAUNA_SEED} from '../src/veilreach-expansion/frontier-archipelago-catalog.mjs';
import {worldGeneratorForArchipelagoBotany} from '../src/veilreach-expansion/frontier-botany-catalog.mjs';
import {frontierProgressAchievements} from '../src/veilreach-expansion/frontier-progress-achievements.mjs';

const testPadScale=process.argv.includes('--cloudwell-pad-scale');
const testRetreat=testPadScale||process.argv.includes('--cloudwell-retreat');
const cloudwell=testRetreat||process.argv.includes('--cloudwell-wallrunner');
const plan=cloudwell?{seed:FRONTIER_FAUNA_SEED,results:[{
  layout:'cloudwell-ring',generator:worldGeneratorForArchipelagoBotany('cloudwell-ring'),
  observed:[{id:'frontier-frostcrown-wallrunner',perch:[577.5,152,521.5],
    stance:testRetreat?[575.5,152,521.5]:[579.5,152,523.5],flyer:false}]
}]}:JSON.parse(await readFile(process.env.FRONTIER_FAUNA_PLAN,'utf8'));
const {seed,results}=plan;
const habitat=results.find(({layout})=>layout===(cloudwell?'cloudwell-ring':process.env.FRONTIER_FAUNA_LAYOUT));
assert.ok(habitat);
const award=frontierProgressAchievements.find(({requires})=>requires.length===habitat?.observed.length&&
  requires.every(({source,kind})=>kind==='frontier-wildlife-observed'&&habitat.observed.some(({id})=>id===source)));
if(cloudwell)assert.equal(award,undefined);
else assert.ok(award);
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
    const sight={id,revision:receipt.revision,proof,stance};
    if(cloudwell){
      const resident=await page.evaluate(id=>window.__mythwroughtTest.frontierWildlife(id)[0],id);
      assert.equal(resident.id,proof.actorId);
      assert.deepEqual(resident.origin,perch);
      assert.equal(resident.health,24);
      assert.equal(resident.species.combat.damage,4);
      assert.ok(resident.grounded);
      sight.resident={origin:resident.origin,position:resident.position,grounded:resident.grounded,
        health:resident.health,damage:resident.species.combat.damage};
    }
    return sight;
  }finally{
    await page.evaluate(()=>{window.stopTrackingFrontierFauna=true;});
  }
}

async function setSky(id){
  await page.locator('#menu').tap();
  await page.locator('#'+id).tap();
  await page.locator('#closeHelp').tap();
}

async function witnessRetreat(id){
  await wait(()=>window.__mythwroughtTest.mobStatus()?.health===96,null,20000);
  await page.evaluate(id=>{
    window.wallrunnerRetreatFrames=[];
    window.trackWallrunnerRetreat=true;
    function track(){
      if(!window.trackWallrunnerRetreat)return;
      const game=window.__mythwroughtTest,actor=game.frontierWildlife(id)[0];
      if(actor){
        const [x,y,z]=actor.position;
        game.aimAtStagedPoint(x,y+actor.species.body.height*.58,z);
        if(actor.motionMode==='climb')window.wallrunnerRetreatFrames.push(actor.position);
      }
      requestAnimationFrame(track);
    }
    requestAnimationFrame(track);
  },id);
  try{
    await wait(()=>Number(document.querySelector('#scene').dataset.mobDrawCalls)>0);
    await page.locator('#dig').tap();
    await wait(id=>window.__mythwroughtTest.frontierWildlife(id)[0]?.health===20,id,12000);
    const atLip=await wait(id=>{
      const actor=window.__mythwroughtTest.frontierWildlife(id)[0];
      return actor?.grounded&&Math.hypot(actor.position[0]-576.5,actor.position[1]-155,actor.position[2]-522.5)<.19?actor:null;
    },id,16000).then(handle=>handle.jsonValue());
    const frames=await page.evaluate(()=>window.wallrunnerRetreatFrames);
    assert.ok(frames.length>=3&&frames.at(-1)[1]-frames[0][1]>1.5);
    const currentHealth=await page.evaluate(()=>window.__mythwroughtTest.mobStatus().health);
    assert.equal(currentHealth,96);
    report.retreat={actorId:atLip.id,playerHealthBefore:100,playerHealthAfter:currentHealth,health:atLip.health,
      feet:atLip.position,grounded:atLip.grounded,climbFrames:frames.length,firstClimb:frames[0],lastClimb:frames.at(-1)};
    console.log('Original guard dealt four damage and climbed to the native lip');
  }finally{
    await page.evaluate(()=>{window.trackWallrunnerRetreat=false;});
  }
}

async function collectPadScale(id){
  const generation='frontier-survival-v1',itemId='artifice:material:frontier-wallrunner-pad-scale';
  const collect=page.getByRole('button',{name:'Collect Wallrunner Pad Scale',exact:true});
  assert.equal(await collect.isVisible(),false);
  const course=[[577.5,152,521.5],[577.5,151,522.5],[577.5,153,524.5]],landings=[];
  report.padScaleApproach={course,landings};
  for(const [index,point] of course.entries()){
    await page.evaluate(([x,_feet,z])=>{
      const game=window.__mythwroughtTest;
      game.aimAtStagedPoint(x,game.m5ObservedPose().feet+1.55,z);
    },point);
    await page.keyboard.down('w');
    try{
      await page.waitForFunction(({axis,target})=>{
        const pose=window.__mythwroughtTest.m5ObservedPose();
        return pose[axis]>=target-.12;
      },{axis:index===0?'x':'z',target:point[index===0?0:2]},{timeout:6000,polling:'raf'});
    }finally{await page.keyboard.up('w');}
    await wait(([x,y,z])=>{
      const pose=window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround&&Math.abs(pose.feet-y)<.04&&Math.hypot(pose.x-x,pose.z-z)<.25;
    },point,3500);
    landings.push(await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose()));
  }
  for(const health of [16,12,8,4,0]){
    await page.evaluate(id=>{
      const game=window.__mythwroughtTest,actor=game.frontierWildlife(id)[0];
      const [x,y,z]=actor.position;
      game.aimAtStagedPoint(x,y+actor.species.body.height*.58,z);
    },id);
    await page.locator('#dig').tap();
    await wait(({id,health})=>window.__mythwroughtTest.frontierWildlife(id)[0]?.health===health,{id,health},10000);
    if(health)assert.equal(await collect.isVisible(),false);
  }
  const downed=await page.evaluate(id=>window.__mythwroughtTest.frontierWildlife(id)[0],id);
  assert.equal(downed.state,'downed');
  assert.equal(downed.id,report.retreat.actorId);
  report.downed={id:downed.id,origin:downed.origin,position:downed.position};
  await collect.tap({timeout:12000});
  const receipt=await waitReceipt(generation,'wallrunner-pad-scale:'+downed.id);
  const raw=await records(generation),saved=JSON.parse(raw);
  assert.equal(saved.receipts.length,1);
  assert.equal(JSON.parse(saved.state).inventory.stock[itemId],1);
  assert.deepEqual(JSON.parse(receipt.outcome),{kind:'harvest-collected',creature:downed.id,itemId,quantity:1});
  assert.equal(receipt.request.source,'harvest:encounter:wallrunner-pad-scale');
  const proof=JSON.parse(receipt.request.evidence);
  assert.equal(proof.actorId,downed.id);
  assert.equal(proof.healthBefore,4);
  assert.deepEqual(proof.origin,downed.origin);
  assert.deepEqual(proof.point,downed.position);
  await collect.waitFor({state:'hidden'});
  assert.equal(await records(generation),raw);
  report.padScale={receipt,landings,quantity:1,duplicateRefused:true};
  console.log('Collected one original Pad Scale after the grounded route and verified encounter');
  return {generation,raw};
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
  const profileOption=cloudwell?'frontier-botany':'frontier-fauna';
  await page.goto((process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4325/')+'?alpha-preview&'+profileOption+'='+layout,
    {waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await ready();
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  await setSky('skySetDay');
  await page.getByRole('button',{name:'Adventure Journal',exact:true}).waitFor();
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(JSON.parse(await records(frontierFaunaGeneration)).revision,0);
  for(const [index,source] of habitat.observed.entries()){
    report.stage=source.id;
    const sight=await lookForAnimal(source);
    report.sightings.push(sight);
    console.log('Observed',source.id,sight.proof.actorId);
    if(index===0&&!cloudwell){
      const bytes=await records(frontierFaunaGeneration);
      await reopen();
      assert.equal(await records(frontierFaunaGeneration),bytes);
    }
  }
  let scale=null;
  if(award){
    const badge=await waitReceipt(achievements,award.id);
    assert.equal(JSON.parse(badge.outcome).fauna.length,2);
  }else{
    if(testRetreat){
      report.stage='guarded retreat';
      await witnessRetreat(habitat.observed[0].id);
    }
    if(testPadScale){
      report.stage='walk to the retreated creature and collect within stock reach';
      scale=await collectPadScale(habitat.observed[0].id);
    }
    await setSky('skySetNight');
    await wait(id=>window.__mythwroughtTest.frontierWildlife(id).length===0,habitat.observed[0].id);
    report.departedAtNight=true;
  }
  const generations=[frontierFaunaGeneration,achievements],snapshots=await Promise.all(generations.map(records));
  if(cloudwell){
    assert.equal(JSON.parse(snapshots[0]).receipts.length,1);
    assert.deepEqual(JSON.parse(snapshots[1])?.receipts??[],[]);
  }
  await reopen();
  if(award){
    await page.getByRole('button',{name:'Adventure Journal',exact:true}).tap();
    await journal.getByRole('heading',{name:award.name,exact:true}).waitFor();
  }
  assert.deepEqual(await Promise.all(generations.map(records)),snapshots);
  if(scale){
    assert.equal(await records(scale.generation),scale.raw);
    report.padScale.exactOfflineRecovery=true;
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',pass:true,badge:award?.id??null,exactOfflineRecovery:true,priorSavePreserved:true});
  console.log('Recovered',award?.name??'the Cloudwell Wallrunner sighting','and exact sighting records offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(ids=>({status:document.querySelector('#status')?.textContent,
    pose:window.__mythwroughtTest?.m5ObservedPose(),daylight:document.querySelector('#scene')?.dataset.skyDaylight,
    playerHealth:window.__mythwroughtTest?.mobStatus()?.health,retreatFrames:window.wallrunnerRetreatFrames?.slice(-10),
    animals:ids.map(id=>window.__mythwroughtTest?.frontierWildlife(id)??[])}),habitat.observed.map(row=>row.id)).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.FRONTIER_FAUNA_REPORT,JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
