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
import {collectPadScale,witnessRetreat} from './frontier-wallrunner-stock.mjs';

const testPadScale=process.argv.includes('--cloudwell-pad-scale');
const testRetreat=testPadScale||process.argv.includes('--cloudwell-retreat');
const cloudwell=testRetreat||process.argv.includes('--cloudwell-wallrunner');
const commission=process.argv.includes('--halflight-commission');
const bellfloat=commission||process.argv.includes('--halflight-bellfloat');
assert.ok(!(cloudwell&&bellfloat));
const plan=cloudwell?{seed:FRONTIER_FAUNA_SEED,results:[{
  layout:'cloudwell-ring',generator:worldGeneratorForArchipelagoBotany('cloudwell-ring'),
  observed:[{id:'frontier-frostcrown-wallrunner',perch:[577.5,152,521.5],
    stance:testRetreat?[575.5,152,521.5]:[579.5,152,523.5],flyer:false}]
}]}:JSON.parse(await readFile(process.env.FRONTIER_FAUNA_PLAN,'utf8'));
const {seed,results}=plan;
const habitat=results.find(({layout})=>layout===(cloudwell?'cloudwell-ring':
  bellfloat?'lantern-confluence':process.env.FRONTIER_FAUNA_LAYOUT));
assert.ok(habitat);
const award=frontierProgressAchievements.find(({requires})=>requires.length===habitat?.observed.length&&
  requires.every(({source,kind})=>kind==='frontier-wildlife-observed'&&habitat.observed.some(({id})=>id===source)));
if(cloudwell||bellfloat)assert.equal(award,undefined);
else assert.ok(award);
const {layout,generator}=habitat,achievements='adventure:frontier-achievements';
const prior={key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,layout,generator,errors:[],groundedTestStaging:true,sightings:[]};
const wait=(predicate,arg,timeout=45000)=>page.waitForFunction(predicate,arg,{timeout,polling:100});
const journal=page.locator('dialog.adventure-fixture-dialog:not(.stock-commerce-dialog)');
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

async function lookForAnimal({id,perch,stance,flyer,approach}){
  await place(approach??stance);
  if(approach){
    await page.evaluate(([x,,z])=>{
      const game=window.__mythwroughtTest,p=game.m5ObservedPose();
      document.activeElement?.blur();
      game.setOrientation(Math.atan2(x-p.x,z-p.z),0);
    },stance);
    await page.keyboard.down('w');
    try{
      const stopped=await page.evaluate(([x,feet,z])=>new Promise(resolve=>{
        const game=window.__mythwroughtTest,expires=performance.now()+18000;
        function sample(){
          const pose=game.m5ObservedPose(),dx=x-pose.x,dz=z-pose.z;
          const distance=Math.hypot(dx,dz);
          const arrived=pose.onGround&&!pose.creative&&Math.abs(pose.feet-feet)<.04&&distance<.16;
          if(arrived||performance.now()>expires){
            document.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW',bubbles:true}));
            resolve({arrived,pose});
          }else{
            if(distance>.085)game.setOrientation(Math.atan2(dx,dz),0);
            requestAnimationFrame(sample);
          }
        }
        requestAnimationFrame(sample);
      }),stance);
      assert.ok(stopped.arrived,JSON.stringify({stance,observed:stopped.pose}));
    }finally{await page.keyboard.up('w');}
  }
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
    if(bellfloat){
      const resident=await page.evaluate(id=>window.__mythwroughtTest.frontierWildlife(id)[0],id);
      assert.equal(resident.id,proof.actorId);
      assert.deepEqual(resident.origin,perch);
      assert.equal(resident.species.behavior.defensive,true);
      assert.equal(resident.species.combat.damage,2);
      const rendered=await page.evaluate(id=>window.__mythwroughtTest.mobAcceptanceSnapshot(id),proof.actorId);
      assert.ok(rendered.tracked&&rendered.drawn>0&&rendered.glError===0&&!rendered.contextLost);
      sight.resident={origin:resident.origin,health:resident.health,damage:resident.species.combat.damage,
        defensive:resident.species.behavior.defensive,originalGroundedApproach:true};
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

async function reopen(){
  await context.setOffline(true);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await ready();
}

async function walkBasinTrack(track,onStance=()=>{}){
  for(const [x,feet,z] of track.slice(1)){
    await page.evaluate(([x,z])=>{
      const g=window.__mythwroughtTest,p=g.m5ObservedPose();document.activeElement?.blur();
      g.setOrientation(Math.atan2(x-p.x,z-p.z),0);
    },[x+.5,z+.5]);
    await page.keyboard.down('w');
    try{
      const result=await page.evaluate(([x,feet,z])=>new Promise(resolve=>{
        const g=window.__mythwroughtTest,deadline=performance.now()+15000;
        function sample(){
          const p=g.m5ObservedPose(),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
          const ok=p.onGround&&!p.creative&&Math.abs(p.feet-feet)<.05&&d<.13;
          if(ok||performance.now()>deadline){
            document.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW',bubbles:true}));
            resolve({ok,p});
          }else{
            if(d>.085)g.setOrientation(Math.atan2(dx,dz),0);
            requestAnimationFrame(sample);
          }
        }
        requestAnimationFrame(sample);
      }),[x+.5,feet,z+.5]);
      if(!result.ok)throw Error('Original Lantern Basin route stopped '+JSON.stringify({x,feet,z,result}));
      await onStance();
    }finally{await page.keyboard.up('w');}
  }
}


async function observeOriginalBasinDefense(reviewedRoute, originalActor) {
  report.stage='enter and leave the original Lantern Basin territory';
  const route=reviewedRoute??JSON.parse(await readFile(process.env.HALFLIGHT_DEFENSE_PLAN,'utf8'));
  assert.deepEqual([route.seed,route.generator],[seed,generator]);
  const actorId=originalActor??report.sightings[0].proof.actorId;
  const probe=()=>page.evaluate(actorId=>{
    const game=window.__mythwroughtTest,pose=game.m5ObservedPose();
    const state=game.mobAcceptanceSnapshot(actorId), mob=state.tracked;
    return {pose,health:state.health,actor:mob?{id:mob.id,mode:mob.motionMode,position:mob.position,visual:mob.visual}:null,
      status:document.querySelector('#status')?.textContent};
  },actorId);
  const walked=[];
  const before=await probe();
  const sample=async()=>walked.push(await probe());
  await walkBasinTrack(route.track,sample);
  const hold=[];
  for(let attempt=0;attempt<36;attempt++){
    const state=await probe();
    hold.push(state);
    if(state.health<before.health)break;
    await page.waitForTimeout(250);
  }
  await walkBasinTrack(route.track.toReversed(),sample);
  if(reviewedRoute)await walkBasinTrack(route.commission.boundary.track.toReversed(),sample);
  const returned=await probe();
  const samples=[...walked,...hold];
  report.territorial={before,inner:hold[0],lastInner:hold.at(-1),returned,walked,hold,
    approachedDefensively:samples.some(x=>['detect','acquire','pursue','prepare-attack','attack'].includes(x.actor?.visual)),
    playerHit:samples.some(x=>x.health<before.health),
    closestActor:samples.reduce((best,x)=>x.actor?Math.min(best,Math.hypot(x.actor.position[0]-x.pose.x,x.actor.position[1]-x.pose.feet,x.actor.position[2]-x.pose.z)):best,Infinity)};
  console.log(JSON.stringify({defend:report.territorial.approachedDefensively,playerHit:report.territorial.playerHit,
    closestActor:report.territorial.closestActor,heldModes:[...new Set(hold.map(p=>p.actor?.mode))],
    heldVisual:[...new Set(hold.map(p=>p.actor?.visual))],returnedHealth:returned.health}));
}

async function verifyOriginalBellfloatCommission(){
  const route=JSON.parse(await readFile(process.env.HALFLIGHT_DEFENSE_PLAN,'utf8'));
  assert.deepEqual([route.seed,route.generator],[seed,generator]);
  const plan=route.commission;
  assert.ok(plan.outerDistance>route.territory);
  const generation='adventure:frontier-commission-let-bellfloat-settle';
  const definition='discovery:quest:frontier-commission-let-bellfloat-settle';
  const [visitClaim,defenseClaim]=[1,2].map(stage=>'discovery:objective:commission-let-bellfloat-settle-'+stage+'-1');
  const name='Let the Bellfloat Settle',id=habitat.observed[0].id;
  const entry=page.getByRole('button',{name:'Adventure Journal',exact:true});
  const button=(action)=>journal.getByRole('button',{name:action,exact:true});
  const openJournal=async()=>{await entry.tap();await journal.waitFor({state:'visible'});};
  const closeJournal=()=>button('Close').tap();
  report.stage='accept the original Halflight commission on its natural Basin approach';
  await place([plan.visit[0]+.5,plan.visit[1],plan.visit[2]+.5]);
  assert.equal(await page.evaluate(id=>window.__mythwroughtTest.frontierWildlife(id).length,id),0);
  await openJournal();
  await button('Begin '+name).tap();
  await waitReceipt(generation,definition);
  await closeJournal();
  const visited=await waitReceipt(generation,visitClaim);
  assert.deepEqual(JSON.parse(visited.outcome),{quest:definition,proof:plan.observe});
  await walkBasinTrack(plan.approach.track);
  assert.equal(JSON.parse(await records(generation)).receipts.length,2);
  await setSky('skySetNight');
  const actor=await wait(id=>window.__mythwroughtTest.frontierWildlife(id).find(row=>row.health>0),id).then(handle=>handle.jsonValue());
  await walkBasinTrack(plan.boundary.track);
  await observeOriginalBasinDefense(route,actor.id);
  report.stage='settle the original Halflight commission after the grounded exit';
  const witness=await waitReceipt(generation,defenseClaim);
  const {quest,proof}=JSON.parse(witness.outcome);
  assert.equal(quest,definition);
  assert.equal(proof.id,id);
  assert.deepEqual(proof.perch,route.perch);
  assert.equal(proof.challenge.actorId,actor.id);
  assert.ok(['prepare-attack','strike'].includes(proof.challenge.cue));
  assert.ok(Math.hypot(...proof.exit.map((value,axis)=>value-route.perch[axis]))>route.territory);
  assert.equal(witness.revision,3);
  await openJournal();
  await button('Complete '+name).tap();
  await waitReceipt(generation,definition+':complete');
  await button('Complete '+name).waitFor({state:'hidden'});
  await closeJournal();
  const bytes=await records(generation);
  const {state,receipts}=JSON.parse(bytes);
  assert.deepEqual(receipts.map(({claim})=>claim),[definition,visitClaim,defenseClaim,definition+':complete']);
  assert.equal(JSON.parse(state)[definition].status,'completed');
  await reopen();
  assert.equal(await records(generation),bytes);
  report.commission={definition,visit:visited,defense:witness,receipts,exactOfflineRecovery:true,liveSightingRequired:false};
  await openJournal();
  await journal.getByText(name,{exact:true}).waitFor({state:'visible'});
  assert.equal(await button('Complete '+name).count(),0);
  await closeJournal();
  report.commission.coldJournalCompleted=true;
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },{...prior,selection:SELECTED_SEED_KEY});
  const profileOption=cloudwell?'frontier-botany':bellfloat?'frontier-structure':'frontier-fauna';
  const reviewedSite=bellfloat?'halflight-cairns':layout;
  await page.goto((process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4325/')+'?alpha-preview&'+profileOption+'='+reviewedSite,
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
  if(commission)await verifyOriginalBellfloatCommission();
  if(bellfloat&&!commission){
    const {id,stance}=habitat.observed[0];
    await place(stance);
    assert.equal(await page.evaluate(id=>window.__mythwroughtTest.frontierWildlife(id).length,id),0);
    await setSky('skySetNight');
  }
  for(const [index,source] of (commission?[]:habitat.observed).entries()){
    report.stage=source.id;
    const sight=await lookForAnimal(source);
    report.sightings.push(sight);
    console.log('Observed',source.id,sight.proof.actorId);
    if(index===0&&!cloudwell&&!bellfloat){
      const bytes=await records(frontierFaunaGeneration);
      await reopen();
      assert.equal(await records(frontierFaunaGeneration),bytes);
    }
  }
  if(bellfloat&&!commission&&process.env.HALFLIGHT_DEFENSE_PLAN){
    await observeOriginalBasinDefense();
    const {before,returned,hold}=report.territorial;
    assert.equal(before.health-returned.health,2);
    assert.ok(hold.some(row=>row.actor?.mode==='fly'&&row.actor?.visual==='pursue'));
    assert.ok(hold.some(row=>row.actor?.visual==='prepare-attack'));
  }
  let scale=null;
  if(commission){
    assert.equal(report.commission.coldJournalCompleted,true);
  }else if(award){
    const badge=await waitReceipt(achievements,award.id);
    assert.equal(JSON.parse(badge.outcome).fauna.length,2);
  }else{
    if(testRetreat){
      report.stage='guarded retreat';
      await witnessRetreat({page,wait,report,id:habitat.observed[0].id});
    }
    if(testPadScale){
      report.stage='walk to the retreated creature and collect within stock reach';
      scale=await collectPadScale({page,wait,report,records,waitReceipt,id:habitat.observed[0].id});
    }
    await setSky(bellfloat?'skySetDay':'skySetNight');
    await wait(id=>window.__mythwroughtTest.frontierWildlife(id).length===0,habitat.observed[0].id);
    if(bellfloat)report.departedInDaylight=true;
    else report.departedAtNight=true;
  }
  const generations=[frontierFaunaGeneration,achievements],snapshots=await Promise.all(generations.map(records));
  if(cloudwell||bellfloat){
    assert.equal(JSON.parse(snapshots[0]).receipts.length,commission?0:1);
    assert.deepEqual(JSON.parse(snapshots[1])?.receipts??[],[]);
  }
  if(!commission)await reopen();
  if(award){
    await page.getByRole('button',{name:'Adventure Journal',exact:true}).tap();
    await journal.getByRole('heading',{name:award.name,exact:true}).waitFor();
  }
  if(!commission)assert.deepEqual(await Promise.all(generations.map(records)),snapshots);
  if(scale){
    assert.equal(await records(scale.generation),scale.raw);
    report.padScale.exactOfflineRecovery=true;
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',pass:true,badge:award?.id??null,exactOfflineRecovery:true,priorSavePreserved:true});
  console.log('Recovered',commission?'the original Bellfloat commission':award?.name??
    (bellfloat?'the original Astral Bellfloat sighting':'the Cloudwell Wallrunner sighting'),
    'and exact sighting records offline');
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
