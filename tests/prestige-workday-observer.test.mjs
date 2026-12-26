// Offline controls. No browser, transactions, stored world or installed receipt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {workdayMonitor,observeWorkday,routeOwners,relocation,watchFrames,rankShiftSeats,planShiftAside} from '../tools/civilization/workday-observer.mjs';

const scope={site:'control',seed:1,generator:'fixture'};
function setup(){
  const role=generalStoreSources.find(r=>r.key==='needlepeak');
  const job=role.key+':'+role.occupation,intents=role.intents,appearance=role.appearance;
  const course=role.route.map(([x,y,z])=>[x+4287.5,y+17,z-1169.5]),owners=routeOwners(course,appearance);
  const plan={job,intents,course,appearance,owners,point:[4300.5,19,-1151.5],counter:[4301,19,-1153],
    protectedKeys:[],aside:[[4300,19,-1153],[4300,19,-1152]]};
  const before={id:scope.site+':'+job,intent:intents.rest[0],registrationRevision:1,placementRevision:1,
    actor:{id:'control',grounded:true,state:'idle',position:course.at(-1)},completedCycles:1};
  const sample=(frame=1,elapsed=0)=>({frame,elapsed,site:scope,lease:true,registered:true,health:100,
    glError:0,lost:false,graphics:{lost:false,shaderReady:true},faults:[],w:structuredClone(before),
    p:{x:4300.5,feet:19,z:-1151.5,onGround:true,creative:false,seed:1},available:false,
    live:owners.map(o=>({...o,resident:true})),chunks:owners.map(o=>o.key),pending:[]});
  const states=[sample(),sample(2,1),sample(3,4),sample(4,9)];
  states[1].w.intent=intents.travel[1];states[1].w.actor.position=course[4];
  states[2].w.intent=intents.rest[1];states[2].w.actor.position=course[0];
  states[3].w.intent=intents.travel[0];states[3].w.actor.position=course[0];states[3].w.completedCycles++;
  for(const row of states)row.now=1000*row.elapsed;
  return {sample,before,plan,states,read:workdayMonitor(scope,plan,before)};
}

test('observed return and rest, then one genuine readback increment with same grounded actor',()=>{
  const {read,states}=setup();
  assert.deepEqual(states.map(s=>read(s,s.now).phase),['rest','travel','rest','observed']);
  const missing=setup();
  missing.states.at(-1).w.completedCycles=1;
  assert.equal(missing.states.map(s=>missing.read(s,s.now)).at(-1).reason,'cycle-not-committed');
  const gap=setup(); gap.read(gap.states[0],0);
  assert.equal(gap.read(gap.states.at(-1),9000).reason,'unobserved-cycle');
  const a=setup(); a.states.at(-1).w.actor.grounded=false;
  assert.equal(a.states.map(s=>a.read(s,s.now)).at(-1).phase,'travel');
});

test('head owner, pending, nearby-only, forged scope, actor, clock, counter and graphics controls',()=>{
  const {plan,before}=setup();
  assert.deepEqual(plan.owners.map(o=>o.key),['268,-72','sky:268,-72,0']);
  assert.throws(()=>workdayMonitor(scope,{...plan,owners:plan.owners.slice(0,1)},before));
  const lose=s=>{s.chunks.pop();Object.assign(s.live[1],{resident:false,nearbyResident:true});};
  for(const [change,reason] of [[lose,'route-residency-lost'],[s=>s.pending.push(s.chunks[1]),'route-residency-lost'],
    [s=>s.live.pop(),'unverified-route-owners'],[s=>s.p.creative=true],[s=>s.p.x=4301.5],
    [s=>s.p.onGround=false],[s=>s.available=true],[s=>s.w.actor.id='other'],[s=>s.w.id='wrong'],
    [s=>s.w.actor.state='dormant'],[s=>s.w.distant={}],[s=>s.lease=false],[s=>s.frame=0],[s=>s.lost=true],
    [s=>s.w.completedCycles=0],[s=>s.w.completedCycles=3],[s=>s.faults.push('upload')],[s=>s.glError=1282]]){
    const {read,states}=setup(); read(states[0],0);change(states[1]);
    const bad=read(states[1],1000);assert(bad.reason,String(change));
    if(reason)assert.equal(bad.reason,reason);
    assert.equal(relocation(plan,bad),undefined);
  }
});

test('only an observed initial residency fault can call for one protected relocation',()=>{
  const {plan,states,read}=setup(),s=states[0];
  const key=s.chunks.pop();s.live.at(-1).resident=false;
  plan.alternate={protectedKeys:[key],aside:plan.aside,point:[4299.5,19,-1152.5]};
  assert.equal(relocation(plan,read(s,1)),undefined);
  const lost=read({...s,frame:2},2000);
  assert.equal(relocation(plan,lost),plan.alternate);
  assert.equal(relocation(plan,{...lost,pending:[key]}),undefined);
  assert.equal(relocation({...plan,alternate:{...plan.alternate,protectedKeys:[]}},lost),undefined);
  assert.equal(read({...s,frame:3},16000).reason,'route-never-resident');
});
test('stationary travel and excess rest are distinct from an unresponsive frame clock',()=>{
  const {sample,plan,read}=setup();
  const moving=(n,t)=>{const a=sample(n,t);a.w.intent=plan.intents.travel[1];return a;};
  read(sample(),0);read(moving(1,0),0);
  assert.equal(read(moving(50,3),12000).reason,'travel-stalled');
  const a=setup(),b=setup();
  a.read(a.sample(),0);b.read(b.sample(),0);
  assert.equal(a.read(a.sample(2,9),9000).reason,'rest-overrun');
  assert.equal(b.read(b.sample(),10000).reason,'frames-stopped');
});

test('counter observation needs the public spot, actual staffing and availability',()=>{
  const {sample,plan}=setup(), read=workdayMonitor(scope,plan,undefined,1);
  const s=sample();
  s.p.x=4301.5;s.p.z=-1152.5;
  assert.equal(read(s,100).phase,'rest');
  assert.equal(read({...s,available:true,frame:3},200).phase,'observed');
  assert.equal(read({...s,available:true,frame:4,p:{...s.p,feet:19.06}},300).reason,'observer-left-seat');
});

test('a hung browser call cannot outlive an earlier deadline',async()=>{
  const {before,plan}=setup(),logs=[];
  await assert.rejects(observeWorkday({evaluateHandle:()=>new Promise(()=>{})},
    {scope,plan,before,deadline:Date.now()+45,log:r=>logs.push(r)}),/read-timeout|stage-deadline/);
  assert.equal(logs.length,1);
});

test('only forward travel resets stall time, even with repeated frames and small jitter',()=>{
  const {read,sample,plan}=setup();
  function travel(frame,t,i,offset=0){
    const s=sample(frame,t);
    s.w.intent=plan.intents.travel[1];s.w.actor.position=[...plan.course[i]];s.w.actor.position[0]+=offset;
    return s;
  }
  read(sample(),0);read(travel(1,0,6),0);
  assert.equal(read(travel(41,2,5),9000).phase,'travel');
  assert.equal(read(travel(71,4,5,.03),15000).phase,'travel');
  assert.equal(read(travel(90,5,5,-.02),21000).reason,'travel-stalled');
});

test('drain captures a transient owner loss between two healthy reads, including while walking',()=>{
  const {sample,plan}=setup(),s=sample(),o=plan.owners[1];
  let frame;
  const api={ordinaryVillageWorkday:()=>s.w,ordinaryVillageAcceptance:()=>({site:scope,citizens:[s.w.id],tradeAvailable:false}),
    ordinarySettlementStatus:()=>({saveLease:true}),snapshot:()=>s,mobAcceptanceSnapshot:()=>({...s,contextLost:false}),
    m5ObservedPose:()=>s.p,frontierFormationResidency:()=>structuredClone(s.live),gpuUploadFaults:()=>[]};
  const original=['window','document','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,globalThis[k]]);
  try{
    globalThis.window={__mythwroughtTest:api};globalThis.document={getElementById:()=>({dataset:{renderedFrames:'1'}})};
    globalThis.requestAnimationFrame=cb=>{frame=cb;return 1;};globalThis.cancelAnimationFrame=()=>{};
    const h=watchFrames({...plan,site:scope.site});
    s.live[1].resident=false;s.chunks.pop();frame();s.live[1].resident=true;s.chunks.push(o.key);
    assert.deepEqual(h.drain().map(r=>r.live[1].resident),[true,false,true]);h.stop();
  }finally{for(const [k,v] of original)if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});

test('player loss and confirmed recovery refuse before seat drift, motion or cycle credit',()=>{
  for(const condition of ['drop','respawn','drift']){
    const {sample,read}=setup(),s=sample(2,.1);
    assert.equal(read(sample(),0).phase,'rest');
    s.p.x=s.p.z=.5;
    if(condition==='drop')s.health=4;
    if(condition==='respawn')s.incident={reason:'player-respawn',loss:{health:4}};
    const expected={drop:'player-health-loss',respawn:'player-respawn',drift:'observer-left-seat'};
    assert.equal(read(s,100).reason,expected[condition]);
  }
  const {sample,read}=setup();
  assert.equal(read({...sample(),health:4},0,null).reason,'player-low-health');
  const control=setup();
  assert.equal(control.states.map(row=>control.read(row,row.now)).at(-1).phase,'observed');
});

function harness(rows){
  const stream={drain:()=>{assert(rows.length,'unexpected replay');return rows.shift();},
    stop(){},evaluate:async function(fn){return fn(this);},dispose:async()=>{}};
  return {evaluateHandle:async()=>stream};
}
function atCounter(sample){
  const s=sample();s.now=0;s.available=true;s.p.x=4301.5;s.p.z=-1152.5;return s;
}
test('paid handoff starts before the stock walk and only the real off-counter shape is returned',async()=>{
  const {before,sample,states,plan}=setup(),calls=[],logs=[];
  const page=harness([[atCounter(sample)],states]);
  const off=await observeWorkday(page,{scope,plan,before,log:e=>logs.push(e),
    move:async(...args)=>{calls.push(args);}});
  assert.deepEqual(calls,[['walk',plan.aside]]);
  assert.deepEqual(off,{p:states[3].p,w:states[3].w,available:false});
  assert.deepEqual(logs.map(e=>e.phase),['rest','travel','rest','observed']);
});
test('one relocation, no second retry and no credit if the initial owner never arrives',async()=>{
  const {before,sample,plan}=setup(),calls=[],logs=[];
  const lost=now=>{const s=sample(now/1000);s.now=now;if(now===2000){s.p.x=4299.5;s.p.z=-1152.5;}s.chunks.pop();s.live[1].resident=false;return [s];};
  plan.point=[4299.5,19,-1152.5];
  plan.alternate={protectedKeys:[plan.owners[1].key],aside:plan.aside,point:[4300.5,19,-1151.5]};
  plan.aside=[plan.aside[0],[4299,19,-1153]];
  const page=harness([[atCounter(sample)],lost(2000),lost(5000),lost(16000)]);
  await assert.rejects(observeWorkday(page,{scope,plan,before,log:e=>logs.push(e),
    move:async kind=>{calls.push(kind);}}),/route-never-resident/);
  assert.deepEqual(calls,['walk','relocation']);
  assert.equal(logs.at(-1).relocated,true);
});

// Frame fixtures only. A save lease may precede publication of the roster.
function coldFrames(){
  const {sample,plan}=setup(),ready=atCounter(sample);
  Object.assign(ready,{now:900,frame:25,writer:'active',world:scope,pack5Ready:true,citizens:[ready.w.id]});
  ready.w.restored=true;
  const pending={...structuredClone(ready),now:0,frame:22,writer:'pending',site:null,w:null,health:undefined,
    elapsed:undefined,citizens:[],registered:false,pack5Ready:false,available:false,chunks:[],
    live:ready.live.map(o=>({...o,resident:false}))};
  const logs=[];
  const run=(rows,options={})=>observeWorkday(harness([rows]),{scope,plan,cold:true,cycles:1,log:r=>logs.push(r),...options});
  return {ready,pending,run,logs};
}

test('cold lease at frame 22, no roster or chunks, then real registration and grounding before strict counter',async()=>{
  const {pending,ready,run,logs}=coldFrames();
  const landing=structuredClone(ready);landing.now=250;landing.frame=23;landing.w.actor.grounded=false;
  const loading=structuredClone(ready);loading.now=500;loading.frame=24;loading.pending=[ready.chunks[1]];
  assert.deepEqual(await run([pending,landing,loading,ready]),{p:ready.p,w:ready.w});
  assert.deepEqual(logs.map(r=>r.phase),['registering','grounding','loading','observed']);
  assert.deepEqual(logs[0].missing,ready.chunks);
  assert.equal(logs[0].w,null);
  await assert.rejects(run([pending,ready],{cold:false}),/owner-or-lease-changed/);
});

test('pending never hides foreign identity, busy writer, lease loss, failed graphics or an active empty site',async()=>{
  for(const change of [s=>s.site={...scope,site:'foreign'},s=>s.world={...scope,generator:'wrong'},
      s=>s.p.seed++,s=>s.lease=false,s=>s.citizens=['foreign'],s=>s.writer='busy',s=>s.writer='unavailable',
      s=>s.writer='active',s=>s.glError=1282,s=>s.health=0,s=>s.faults.push('upload')]){
    const {run,pending,ready}=coldFrames(),bad=structuredClone(pending);change(bad);
    await assert.rejects(run([pending,bad,ready]),/owner-or-lease-changed|health-or-graphics/,String(change));
  }
});

test('cold requires this exact worker, site, saved cycle, restoration and pack before the next good row',async()=>{
  for(const change of [s=>s.w.id='foreign',s=>s.site={...scope,site:'other'},s=>s.registered=false,
      s=>s.w.placementRevision++,s=>s.w.registrationRevision++,s=>s.w.restored=false,
      s=>s.w.completedCycles++,s=>s.pack5Ready=false,s=>s.lease=false,s=>s.w=null]){
    const {run,pending,ready}=coldFrames(),bad=structuredClone(ready);change(bad);
    await assert.rejects(run([pending,bad,ready]),/owner-or-lease-changed|cold-workday-changed/,String(change));
  }
  const {run,pending,ready}=coldFrames(),lost={...pending,now:920,frame:26};
  await assert.rejects(run([pending,ready,lost]),/owner-or-lease-changed/);
  const late=structuredClone(ready);late.now=920;late.frame=26;late.chunks.pop();late.live.at(-1).resident=false;
  await assert.rejects(run([pending,ready,late]),/route-residency-lost/);
});

test('30s inclusive refusal, earlier deadline and the 16s strict residency limit cannot be renewed',async()=>{
  const {run,pending,ready,logs}=coldFrames();
  await assert.rejects(run([pending,{...ready,now:30000}]),/cold-start-timeout/);
  assert.equal(logs.at(-1).last.phase,'registering');
  await assert.rejects(run([pending],{deadline:Date.now()-1}),/stage-deadline/);
  await assert.rejects(run([pending,ready],{coldUntil:performance.now()+500}),/cold-start-timeout/);
  await assert.rejects(run([pending,ready],{coldUntil:performance.now()-1}),/cold-start-timeout/);
  const loading={...ready,pending:[ready.chunks[1]]};
  await assert.rejects(run([pending,loading,{...loading,frame:50,now:16900}]),/route-never-resident/);
  const late={...ready,now:29999};
  assert.deepEqual(await run([pending,late]),{p:ready.p,w:ready.w});
});

test('frame sampler records empty pending roster, refreshes health on activation and preserves transient lease loss',()=>{
  const {pending,ready}=coldFrames(),{plan}=setup();
  let s=pending,frame;
  const dataset={mobWriter:s.writer,renderedFrames:String(s.frame)};
  const api={ordinaryVillageWorkday:()=>s.w,ordinaryVillageAcceptance:()=>({site:s.site,citizens:s.citizens,tradeAvailable:s.available}),
    ordinarySettlementStatus:()=>({saveLease:s.lease,pack5Ready:s.pack5Ready}),fourBiomeProfile:()=>s.world,
    snapshot:()=>s,mobAcceptanceSnapshot:()=>({...s,contextLost:s.lost}),m5ObservedPose:()=>s.p,
    frontierFormationResidency:()=>s.live,gpuUploadFaults:()=>[]};
  const original=['window','document','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,globalThis[k]]);
  try{
    globalThis.window={__mythwroughtTest:api};globalThis.document={getElementById:()=>({dataset})};
    globalThis.requestAnimationFrame=cb=>{frame=cb;return 1;};globalThis.cancelAnimationFrame=()=>{};
    const h=watchFrames({...plan,site:scope.site,cold:true});
    s={...pending,lease:false};frame();s=ready;dataset.renderedFrames='25';dataset.mobWriter=s.writer;
    const rows=h.drain();h.stop();
    assert.deepEqual(rows.map(r=>[r.writer,r.registered,r.lease,r.health]),[
      ['pending',false,true,undefined],['pending',false,false,undefined],['active',true,true,100]]);
    assert.deepEqual(rows[2].citizens,[ready.w.id]);
  }finally{for(const [k,v] of original)if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});

test('preflight uses the fitted Flintstar route and its own role. Floor and shifted boundary are offline controls',async()=>{
  // Public archived inputs for a DIFFERENT settlement, no mounted world, saved bank or proof generation.
  const base='../docs/developer-checkpoints/evidence/2026-12-25/business-pool-02-arcane-nine-verified/flintstar/';
  const read=async name=>JSON.parse(await readFile(new URL(base+name+'.json',import.meta.url)));
  const source=generalStoreSources.find(s=>s.key==='flintstar'),bp=await read('original-source');
  const {role}=await prepareReviewedGeneralStore(bp,source.sourceVersion);
  const native=(await read('native-report')).results[0].accepted;
  const {route,publicCell}=native.interiors.nativeWorkday,door=native.mountedEntrances[0].at;
  const floor={get:(_,y)=>y<publicCell[1]?1:0};
  const plan=rankShiftSeats(floor,{route,publicCell},role,door);
  assert.equal(plan.job,'flintstar:shopkeeper');
  assert.deepEqual(plan.owners.map(r=>r.key),['-82,31','-82,30']);
  assert.deepEqual(plan.ranked[0],plan.aside);
  assert.equal(plan.ranked.length,9);assert.deepEqual(plan.rejected,{'worker-path':1});
  const report=await read('actual-job-report'),worker=report.cold.workers[0];
  assert.equal(report.scope.seed,1417612859);
  const row={...coldFrames().ready,...worker,world:report.scope,site:report.scope,citizens:[worker.w.id],
    live:plan.owners.map(o=>({...o,resident:true})),chunks:plan.owners.map(o=>o.key)};
  const observed=await observeWorkday(harness([[row,{...row,frame:26,now:950}]]),{
    scope:report.scope,plan,cold:true,cycles:report.refills[0].cycle,log:()=>{}});
  assert.deepEqual(observed,worker);
  const move=([x,y,z])=>[x,y,z+5];
  assert.throws(()=>rankShiftSeats(floor,{route:route.map(move),publicCell:move(publicCell)},role,move(door)),
    e=>e.message.startsWith('no-grounded-resident-aside')&&e.diagnostic.rejected['unprotected:-82,32']===10);
  assert.throws(()=>rankShiftSeats({get:()=>0},{route,publicCell},role,door),/ungrounded/);
  assert.throws(()=>planShiftAside(floor,bp,{sourceVersion:'0'.repeat(64)},door),/unverified-shop-route/);
});
