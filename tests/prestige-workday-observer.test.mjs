// Offline controls. No browser, transactions, stored world or installed receipt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {generalStoreSources} from '../src/civilization/original-general-store.mjs';
import {workdayMonitor,observeWorkday,routeOwners,relocation,watchFrames} from '../tools/civilization/workday-observer.mjs';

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
