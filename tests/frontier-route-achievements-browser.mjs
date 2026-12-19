import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {frontierRouteGeneration} from '../src/age-of-integration/frontier-route-owner.mjs';
import {frontierLandmarkGeneration} from '../src/age-of-integration/frontier-landmark-owner.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {frontierProgressAchievements} from '../src/veilreach-expansion/frontier-progress-achievements.mjs';
import {hasWindfoldCommission,windfoldReturnLine,windfoldShouldersCommission}
  from '../src/veilreach-expansion/frontier-commissions.mjs';

const routePlan=await readFile(process.env.FRONTIER_ROUTE_PLAN);
const {seed,proofs,results}=JSON.parse(routePlan);
const landmarkId=process.env.FRONTIER_LANDMARK_ID;
const landmark=results?.find(row=>row.id===landmarkId);
const layout=landmark?.archipelago??process.env.FRONTIER_ROUTE_LAYOUT;
const testCommission=process.env.FRONTIER_ROUTE_COMMISSION==='windfold-shoulders';
const testReturnLine=process.env.FRONTIER_ROUTE_COMMISSION==='windfold-return-line';
const expectedRelease=process.env.FRONTIER_ROUTE_EXPECTED_RELEASE;
if(testCommission)assert.ok(!landmark&&layout===windfoldShouldersCommission.scope);
if(testReturnLine){
  assert.ok(!landmark&&layout===windfoldReturnLine.scope);
  assert.ok(expectedRelease,'Windfold Return Line requires the exact installed release');
}
const routes=landmark?(landmark.span?[{...landmark.span,span:landmark.span.layout,
  from:landmark.span.layout.from,to:landmark.span.layout.to,results:landmark.span}]:[]):
  proofs.filter(row=>row.layout===layout);
assert.ok((landmark||routes.length)&&routes.every(row=>row.results.forward.ok&&row.results.reverse.ok));
const generator=landmark?.generator??routes[0].generator;
const routeKey=({from,to})=>from+':'+to;
const definition=frontierProgressAchievements.find(({requires})=>landmark?
  requires.some(({source})=>source===landmark.id):
  requires.some(({source})=>source===routeKey(routes[0]))&&requires.every(({kind,source})=>
    kind==='frontier-site-visited'||routes.some(row=>source===routeKey(row))));
assert.ok(definition);
const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
if(testReturnLine)assert.ok(hasWindfoldCommission(base),'Windfold Return Line requires the original v85 seed and source');
const islands=new Map(base.celestialFrontierArchipelago.islands.map(row=>['veilreach:island:'+row.id,row]));
const landmarkPlan=landmark?.kind==='structure'?base.celestialFrontierStructure:base.celestialFrontierCavern;
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,layout,generator,...(landmark?{landmark:landmark.id}:{}),errors:[],groundedEndpointStaging:true,witnesses:[]};
const prior={key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const journal=page.locator('dialog.adventure-fixture-dialog');
const awards='adventure:frontier-achievements';
const windfoldGeneration='adventure:frontier-commission-windfold-shoulders';
const scopeFor=kind=>!landmark||kind==='frontier-route-segment-completed'?frontierRouteGeneration:frontierLandmarkGeneration;
const wait=(predicate,arg,timeout=60000)=>page.waitForFunction(predicate,arg,{timeout,polling:80});
const tap=(name,root=page)=>root.getByRole('button',{name,exact:true}).tap();
const center=({x,feet,z})=>[x+.5,feet,z+.5];
const centered=([x,y,z])=>[x+.5,y,z+.5];
const ready=()=>wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected&&
  document.querySelector('#scene')?.dataset.mobWriter==='active',generator);
let offline=false;

async function records(generation){
  return page.evaluate(({database,store,key})=>new Promise((resolve,reject)=>{
    const open=indexedDB.open(database);
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction(store),get=tx.objectStore(store).get(key);
      tx.oncomplete=()=>{db.close();resolve(get.result??null);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  }),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,key:JSON.stringify(['world:'+seed,generator,generation])});
}

async function untilReceipt(generation,claim){
  for(let attempt=0;attempt<95;attempt++){
    const row=JSON.parse(await records(generation))?.receipts.find(row=>row.claim===claim);
    if(row)return row;
    await page.waitForTimeout(100);
  }
  assert.fail('Missing receipt '+claim);
}

async function place([x,y,z]){
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),[x,y,z]);
  await wait(([x,y,z])=>{
    const game=window.__mythwroughtTest,pose=game.m5ObservedPose();
    return pose.onGround&&game.flightInfo().resident&&Math.abs(y-pose.feet)<.04&&Math.hypot(pose.x-x,pose.z-z)<.12;
  },[x,y,z]);
}

function endpoints(row){
  const a=islands.get('veilreach:island:'+row.from),b=islands.get('veilreach:island:'+row.to);
  return a[row.span.axis]<b[row.span.axis]?[row.first,row.last]:[row.last,row.first];
}

async function walk(row){
  const [start,end]=endpoints(row),destination=center(end);
  await place(center(start));
  await page.evaluate(yaw=>{
    document.activeElement?.blur();
    window.__mythwroughtTest.setOrientation(yaw,0);
  },Math.atan2(end.x-start.x,end.z-start.z));
  await page.keyboard.down('w');
  try{
    await wait(([x,y,z])=>{
      const pose=window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround&&Math.abs(y-pose.feet)<.04&&Math.hypot(pose.x-x,pose.z-z)<.38;
    },destination,45000);
  }finally{
    await page.keyboard.up('w');
  }
  return {start,end};
}

async function walkLandmark(){
  const approach=landmarkPlan.approach??landmarkPlan.approaches[0];
  const target=landmark.point;
  await place(centered(approach));
  const walked=[];
  for(const cell of landmarkPlan.walk){
    const [x,y,z]=centered(cell);
    const {x:fromX,z:fromZ}=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
    const dx=x-fromX,dz=z-fromZ,distance=Math.hypot(dx,dz);
    if(distance>.13){
      await page.evaluate(yaw=>{
        document.activeElement?.blur();
        window.__mythwroughtTest.setOrientation(yaw,0);
      },Math.atan2(dx,dz));
      await page.keyboard.down('w');
      try{
        const reached=await page.evaluate(({x,z,ux,uz})=>new Promise(resolve=>{
          const deadline=performance.now()+20000;
          function sample(){
            const at=window.__mythwroughtTest.m5ObservedPose();
            const arrived=(x-at.x)*ux+(z-at.z)*uz<=.08;
            if(!arrived&&performance.now()<deadline){requestAnimationFrame(sample);return;}
            document.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW',bubbles:true}));
            resolve(arrived);
          }
          requestAnimationFrame(sample);
        }),{x,z,ux:dx/distance,uz:dz/distance});
        assert.ok(reached,'The native landmark waypoint must remain reachable '+JSON.stringify(cell));
      }finally{await page.keyboard.up('w');}
    }
    await wait(([x,y,z])=>{
      const at=window.__mythwroughtTest.m5ObservedPose();
      return at.onGround&&Math.abs(at.feet-y)<.04&&Math.hypot(at.x-x,at.z-z)<.33;
    },[x,y,z],15000);
    walked.push(cell);
    if(cell.every((value,axis)=>value===target[axis]))break;
  }
  assert.deepEqual(walked.at(-1),target);
  if(landmark.kind==='structure')await tap('Read inscription');
  return {approach,walked};
}

async function reopen(){
  if(!offline){await context.setOffline(true);offline=true;}
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await ready();
  await page.getByRole('button',{name:'Adventure Journal',exact:true}).waitFor();
}

async function qualifyWindfoldCommission(oldRouteAndBadge,generations){
  const definition=windfoldShouldersCommission;
  const generation=windfoldGeneration;
  const [visit,ascent,descent]=definition.stages.map(([objective])=>objective);
  const verge=islands.get(visit.sourceRef);
  const startingPoint=[verge.x+.5,verge.floor+1,verge.z+.5];
  const [,firstEnd]=endpoints(routes.find(row=>routeKey(row)===ascent.sourceRef));
  const [,lastEnd]=endpoints(routes.find(row=>routeKey(row)===descent.sourceRef));
  report.commission={quest:definition.id,stagedFirstApproach:startingPoint};
  report.stage='begin the original Windfold commission after walking the old achievement';
  await tap('Begin '+definition.name,journal);
  await untilReceipt(generation,definition.id);
  await tap('Close',journal);
  await place(startingPoint);
  await untilReceipt(generation,visit.id);
  const checkpoint=await records(generation);
  assert.equal(JSON.parse(checkpoint).revision,2);
  await place(center(firstEnd));
  await page.waitForTimeout(750);
  assert.equal(await records(generation),checkpoint,'Existing achievement and staged endpoint cannot settle an active span');
  await reopen();
  assert.equal(await records(generation),checkpoint);
  report.commission.shortcutAndPriorAwardRefused=true;
  report.commission.activeRecoveredOffline=true;
  report.stage='walk both original grades in one continuous stock-input trip';
  await place(startingPoint);
  await page.evaluate(()=>window.__mythwroughtTest.setOrientation(Math.PI/2,0));
  await page.keyboard.down('w');
  try{
    await wait(({x,z,feet})=>{
      const at=window.__mythwroughtTest.m5ObservedPose();
      return at.onGround&&at.x>=x&&at.x<x+2&&Math.abs(at.z-z-.5)<.2&&Math.abs(at.feet-feet)<.04;
    },lastEnd,55000);
  }finally{await page.keyboard.up('w');}
  const left=await untilReceipt(generation,ascent.id);
  const right=await untilReceipt(generation,descent.id);
  const spanProof=objective=>{
    const [start,end]=endpoints(routes.find(row=>routeKey(row)===objective.sourceRef));
    return {source:objective.sourceRef,kind:objective.kind,from:[start.x,start.z],to:[end.x,end.z]};
  };
  assert.deepEqual([left.revision,right.revision],[3,4]);
  assert.deepEqual(JSON.parse(left.outcome).proof,spanProof(ascent));
  assert.deepEqual(JSON.parse(right.outcome).proof,spanProof(descent));
  report.stage='complete the commission and verify the separate records offline';
  await tap('Adventure Journal');
  await tap('Complete '+definition.name,journal);
  await untilReceipt(generation,definition.id+':complete');
  const raw=await records(generation);
  const {receipts,state,revision}=JSON.parse(raw);
  assert.equal(revision,5);
  assert.equal(JSON.parse(state)[definition.id].status,'completed');
  await reopen();
  await tap('Adventure Journal');
  await journal.getByRole('heading',{name:definition.name,exact:true}).waitFor();
  assert.equal(await records(generation),raw);
  assert.deepEqual(await Promise.all([...generations,awards].map(records)),oldRouteAndBadge);
  Object.assign(report.commission,{continuous:true,receipts,state,exactCompletedRecovery:true,priorAwardBytesPreserved:true});
}

async function qualifyWindfoldReturnLine(oldRouteAndBadge,generations){
  const definition=windfoldReturnLine,generation=windfoldGeneration;
  const objectives=definition.stages.map(([objective])=>objective);
  const directions=['windfold-verge:paired-spurs','paired-spurs:windfold-headland',
    'windfold-headland:paired-spurs','paired-spurs:windfold-verge'];
  assert.deepEqual(objectives.map(({sourceRef})=>sourceRef),directions);
  const spanProof=objective=>{
    const [from,to]=objective.sourceRef.split(':');
    const row=routes.find(route=>routeKey(route)===objective.sourceRef||routeKey(route)===to+':'+from);
    assert.ok(row,'Missing native route '+objective.sourceRef);
    const [start,end]=endpoints({...row,from,to});
    return {source:objective.sourceRef,kind:objective.kind,from:[start.x,start.z],to:[end.x,end.z]};
  };
  const verge=islands.get('veilreach:island:windfold-verge');
  const headland=islands.get('veilreach:island:windfold-headland');
  const footing=island=>[island.x+.5,island.floor+1,island.z+.5];
  const walkTo=async(island,direction)=>{
    await page.evaluate(yaw=>{
      document.activeElement?.blur();
      window.__mythwroughtTest.setOrientation(yaw,0);
    },direction*Math.PI/2);
    await page.keyboard.down('w');
    try{
      return await wait(([x,y,z])=>{
        const game=window.__mythwroughtTest,pose=game.m5ObservedPose();
        return pose.onGround&&!pose.creative&&game.flightInfo().resident&&Math.abs(y-pose.feet)<.04&&
          Math.hypot(pose.x-x,pose.z-z)<.38&&pose;
      },footing(island),65000).then(handle=>handle.jsonValue());
    }finally{await page.keyboard.up('w');}
  };
  report.returnLine={quest:definition.id,stagedStart:footing(verge),
    routePlanSha256:createHash('sha256').update(routePlan).digest('hex')};
  report.stage='begin Windfold Return Line and refuse a staged crossing';
  await tap('Begin '+definition.name,journal);
  const accepted=await untilReceipt(generation,definition.id);
  const opened=await records(generation);
  assert.equal(accepted.revision,1);
  await tap('Close',journal);
  const [,endpoint]=endpoints(routes.find(row=>routeKey(row)===directions[0]));
  await place(center(endpoint));
  await page.waitForTimeout(750);
  assert.equal(await records(generation),opened,'A staged endpoint and historical route award cannot settle the Return Line');
  await reopen();
  assert.equal(await records(generation),opened);
  report.returnLine.shortcutAndPriorAwardRefused=true;

  report.stage='walk both original Windfold spans outward and back without staging between crossings';
  await place(footing(verge));
  report.returnLine.turn=await walkTo(headland,1);
  const outbound=await Promise.all(objectives.slice(0,2).map(({id})=>untilReceipt(generation,id)));
  report.returnLine.reached=await walkTo(verge,-1);
  const inbound=await Promise.all(objectives.slice(2).map(({id})=>untilReceipt(generation,id)));
  const received=[...outbound,...inbound];
  for(const [index,row] of received.entries()){
    assert.equal(row.revision,index+2);
    assert.equal(row.request.actorId,'player:veilreach');
    assert.equal(row.request.sourceRevision,base.upperSourceProfile.sourceVersion);
    assert.deepEqual(JSON.parse(row.outcome),{quest:definition.id,proof:spanProof(objectives[index])});
  }
  const readyRaw=await records(generation);
  assert.equal(JSON.parse(JSON.parse(readyRaw).state)[definition.id].status,'ready');
  report.returnLine.directedSpans=received.map(row=>JSON.parse(row.outcome).proof);
  await reopen();
  assert.equal(await records(generation),readyRaw);
  report.returnLine.exactReadyRecovery=true;

  report.stage='complete the Return Line through the Adventure Journal and reopen offline';
  await tap('Adventure Journal');
  await tap('Complete '+definition.name,journal);
  await untilReceipt(generation,definition.id+':complete');
  const raw=await records(generation);
  const {receipts,state,revision}=JSON.parse(raw);
  assert.equal(revision,6);
  assert.equal(JSON.parse(state)[definition.id].status,'completed');
  await reopen();
  await tap('Adventure Journal');
  await journal.getByRole('heading',{name:definition.name,exact:true}).waitFor();
  assert.equal(await records(generation),raw);
  assert.deepEqual(await Promise.all([...generations,awards].map(records)),oldRouteAndBadge);
  Object.assign(report.returnLine,{continuous:true,receipts,state,exactCompletedRecovery:true,priorAwardBytesPreserved:true});
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },{...prior,selection:SELECTED_SEED_KEY});
  const query=landmark?'frontier-'+landmark.kind+'='+landmark.id:'frontier-archipelago='+layout;
  await page.goto((process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4322/')+'?alpha-preview&'+query,
    {waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await ready();
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  await page.getByRole('button',{name:'Adventure Journal',exact:true}).waitFor();
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  if(expectedRelease)assert.equal(report.build,expectedRelease);
  const generations=[...new Set(definition.requires.map(({kind})=>scopeFor(kind)))];
  if(landmark){
    await place(centered(landmark.point));
    if(landmark.kind==='structure')await tap('Read inscription');
  }else{
    const [first,last]=endpoints(routes[0]);
    await place(center(first));
    await place(center(last));
    if(layout==='lockwater-courts'){
      const second=islands.get('veilreach:island:locks-second-court');
      await place([second.x+.5,second.floor+1,second.z+.5]);
    }
  }
  await page.waitForTimeout(350);
  for(const generation of generations)assert.equal(JSON.parse(await records(generation))?.revision??0,0);
  report.shortcutRejected=true;
  const revisions=new Map();
  for(const [index,{kind,source}] of definition.requires.entries()){
    report.stage=source;
    const row=routes.find(route=>source===routeKey(route));
    let travel;
    if(kind==='frontier-site-visited'){
      const island=islands.get(source);
      await place([island.x+.5,island.floor+1,island.z+.5]);
    }else if(row)travel=await walk(row);
    else travel=await walkLandmark();
    const generation=scopeFor(kind),revision=(revisions.get(generation)??0)+1;
    revisions.set(generation,revision);
    const receipt=await untilReceipt(generation,source);
    assert.equal(receipt.revision,revision);
    assert.equal(receipt.request.source,kind);
    report.witnesses.push({source,kind,revision:receipt.revision,...travel});
    if(index===0){
      const halfway=await records(generation);
      await reopen();
      assert.equal(await records(generation),halfway);
    }
  }
  const badge=await untilReceipt(awards,definition.id);
  assert.equal(JSON.parse(badge.outcome)[landmark?'landmarks':'routes'].length,definition.requires.length);
  const snapshots=await Promise.all([...generations,awards].map(records));
  await reopen();
  await tap('Adventure Journal');
  await journal.getByRole('heading',{name:definition.name,exact:true}).waitFor();
  assert.deepEqual(await Promise.all([...generations,awards].map(records)),snapshots);
  if(testCommission)await qualifyWindfoldCommission(snapshots,generations);
  if(testReturnLine)await qualifyWindfoldReturnLine(snapshots,generations);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{pass:true,stage:'complete',badge:definition.id,exactOfflineRecovery:true,priorSavePreserved:true});
  console.log('Recovered',definition.name,'from',report.witnesses.length,'original witnesses offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,
    pose:window.__mythwroughtTest?.m5ObservedPose(),
    journal:document.querySelector('dialog.adventure-fixture-dialog')?.textContent})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.FRONTIER_ROUTE_REPORT,JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
