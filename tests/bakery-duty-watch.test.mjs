// Qualification guard controls. No profiles, paid proof or acceptance output.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {villageBakeries} from '../src/civilization/original-village-bakeries.mjs';
import {dutyMonitor, playerFault, requireRefillTrace, waitForDuty, checkCustomer} from '../tools/civilization/bakery-duty-watch.mjs';

const row = villageBakeries.find(r=>r.key==='slatecrust');
const origin = [-433,13,237], at = p=>p.map((v,i)=>v+origin[i]);
const route = row.route.map(p=>at(p).map((v,i)=>v+(i===1 ? 0 : .5)));
const tile = at(row.publicCourse.at(-2)), scope = {site:'civ:surface-v1:27051:-1:0',seed:27051};
const id = scope.site+':slatecrust:baker', {intents, publicShift} = row;
const options = {scope,id,route,tile,intents,publicShift,phase:'refill-away',cycle:2,off:true,actorId:'control'};
function control(position=route.at(-1),intent=intents.travel[1],completedCycles=1) {
  return {customer:{seed:scope.seed,x:tile[0]+.5,feet:tile[1],z:tile[2]+.5,onGround:true,creative:false},
    worker:{id,intent,completedCycles,registrationRevision:1,placementRevision:1,
      actor:{id:'control',position,grounded:true,state:'active'}},health:100,lease:true,tradeAvailable:false};
}
const refused = reason=>e=>e.dutyRefusal?.reason===reason && e.dutyRefusal.decision==='fresh-candidate-required' &&
  e.dutyRefusal.reusable===false;

test('reported Slatecrust B terminal fields refuse on the very first read, even without a health reading',async()=>{
  assert.equal(row.canonicalId,'r2:bakery:mountain:small:02');
  assert.deepEqual(tile,[-423,15,254]);
  const sample={status:'CREATURE ENCOUNTER — returned safely to spawn',customer:{x:.5,feet:7,z:.5},
    worker:{intent:'return-to-oven',completedCycles:1,actor:{state:'dormant',position:[-409.725,15,260.5]}}};
  let reads=0;
  await assert.rejects(waitForDuty({evaluate:async()=>{reads++;return sample;}},options,900000),refused('player-respawn'));
  assert.equal(reads,1);
});

test('same-sample completion never hides knockout, sticky damage, respawn, displacement, missing HP or lease loss',()=>{
  const s=control(route[0],intents.travel[0],2);
  assert.ok(dutyMonitor(options)(s,0).done);
  for(const [change,reason] of [
    [{health:0},'player-down'],[{health:undefined},'player-health-unverified'],
    [{incident:{reason:'player-health-loss'}},'player-health-loss'],
    [{status:'CREATURE ENCOUNTER · returned safely to spawn'},'player-respawn'],
    [{incident:{reason:'player-respawn'}},'player-respawn'],
    [{customer:{...s.customer,x:.5,feet:7,z:.5}},'player-left-required-tile'],
    [{customer:{...s.customer,creative:true}},'player-context-changed'],
    [{lease:false},'save-lease-lost'],[{tradeAvailable:true},'counter-still-active']])
    assert.deepEqual(dutyMonitor(options)({...s,...change},10),{reason});
  const check=dutyMonitor(options);
  check(control(),0);
  assert.equal(check({...s,health:93},100).reason,'player-health-loss');
  assert.equal(playerFault({health:0},scope.seed),'player-down');
});

test('dormancy is bounded even on nominal completion, brief dormancy can recover',()=>{
  const s=control(route[0],intents.travel[0],2),check=dutyMonitor(options);
  s.worker.actor.state='dormant';
  assert.equal(check(s,0).done,undefined);
  assert.equal(check(s,14999).reason,undefined);
  assert.equal(check(s,15000).reason,'worker-dormant');
  const brief=dutyMonitor(options);
  brief(s,0);
  s.worker.actor.state='active';
  assert.ok(brief(s,1000).done);
  const missing=dutyMonitor(options);
  s.worker=null;
  missing(s,0);
  assert.equal(missing(s,15000).reason,'worker-unavailable');
});

test('reversal, jitter and intermittent dormancy do not reset forward progress',()=>{
  const check=dutyMonitor(options);
  check(control(route.at(-3)),0);
  assert.equal(check(control(route.at(-2)),13000).stillMs,13000);
  const d=control(route.at(-3));d.worker.actor.state='dormant';
  check(d,17500);
  assert.equal(check(control(route.at(-3).map((v,i)=>v+(i===0?.02:0))),29999).stillMs,29999);
  assert.equal(check(control(route.at(-3)),30000).reason,'workday-no-progress');
  const progress=dutyMonitor(options);
  progress(control(),0);
  assert.equal(progress(control(route.at(-2)),29000).stillMs,0);
  assert.equal(progress(control(route.at(-2)),31000).stillMs,2000);
});

test('idle oven still has a finite progress deadline',()=>{
  const check=dutyMonitor(options),s=control(route[0],intents.rest[1]);
  check(s,0);
  assert.equal(check(s,74999).reason,undefined);
  assert.equal(check(s,75000).reason,'workday-no-progress');
});

test('replacement, unobserved extra cycle, wrong leg, bad station and lost restoration are refused',()=>{
  const s=control();
  s.worker.actor.id='replacement';
  assert.equal(dutyMonitor(options)(s,0).reason,'worker-replaced');
  assert.equal(dutyMonitor(options)(control(route[0],intents.travel[0],3),0).reason,'unexpected-cycle');
  assert.equal(dutyMonitor(options)(control(route.at(-1),intents.travel[1],2),0).reason,'missed-refill-leg');
  assert.equal(dutyMonitor(options)(control(route[0],intents.rest[0]),0).reason,'wrong-duty-station');
  assert.equal(dutyMonitor(options)(control([0,0,0]),0).reason,'worker-off-course');
  assert.equal(dutyMonitor({...options,off:false,phase:'cold'})(control(),0).reason,'cold-worker-not-restored');
});

test('unresponsive renderer and failed page do not hold the watchdog open',async()=>{
  await assert.rejects(waitForDuty({evaluate:()=>new Promise(()=>{})},options,25),refused('observer-unavailable'));
  await assert.rejects(waitForDuty({evaluate:async()=>{throw Error('closed');}},options),refused('observer-unavailable'));
});

test('hostile risk blocks the planned stock walk before departure',async()=>{
  const s=control();
  s.elapsed=0; // synthetic guard input, not live evidence
  s.roster=[{species:'goblin',state:'active',position:[-422,15,254]}];
  await assert.rejects(checkCustomer({evaluate:async()=>s},scope.seed,'walk',tile,[tile]),refused('hostile-near-route'));
});

// The archive records worker motion only in warmTrace. Scope, identity and
// poses are from the same report. Other fields are guard inputs for tests,
// never a reconstruction of live health, lease, activation or trade evidence.
const raw=readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-26/business-bakery-slatecrust-verified/report.json',import.meta.url));
const r=JSON.parse(raw), trace=r.warmTrace;
test('pinned historical Slatecrust movement tolerates the real 40.401 s oven rest',()=>{
  assert.equal(createHash('sha256').update(raw).digest('hex'),'c1ee6f505867a3dd588d0724deadf110a4456af48377d8032c408a1561139a0a');
  assert.equal(trace.length,692);
  const find=(i,n)=>trace.findIndex(x=>x.intent===i&&x.completedCycles===n);
  const first=find(intents.rest[0],1),away=find(intents.travel[1],1),oven=find(intents.rest[1],1);
  const walk=find(intents.travel[0],2),last=find(intents.rest[0],2);
  assert.equal(trace[walk].elapsedMs-trace[oven].elapsedMs,40401);
  for(const [from,to,off,cycle] of [[0,first,false,1],[away,walk,true,2],[walk,last,false,2]]){
    const customer=off?r.restockMovement.off.customer:r.customerWalk.arrived;
    const check=dutyMonitor({scope:r.scope,id:r.workerId,route:r.route,intents,publicShift,cycle,off,
      tile:off?r.customerWalk.steps.at(-2).point.map(Math.floor):r.counter});
    for(const p of trace.slice(from,to+1)){
      const worker={...r.firstShift,intent:p.intent,completedCycles:p.completedCycles,
        actor:{...r.firstShift.actor,position:p.position,grounded:p.grounded}};
      const step=check({worker,customer,health:100,lease:true,tradeAvailable:p.intent===intents.rest[0]},
        p.elapsedMs-trace[from].elapsedMs);
      assert.equal(step.reason,undefined,JSON.stringify({p,step}));
      assert.equal(!!step.done,p===trace[to]);
    }
  }
});
test('the actual refill trace must include every ordered leg before Save',()=>{
  requireRefillTrace(trace,r.route,intents,1);
  for(const [intent,n] of [[intents.rest[0],1],[intents.travel[1],1],[intents.rest[1],1],[intents.travel[0],2],[intents.rest[0],2]]){
    const missing=trace.filter(p=>p.intent!==intent||p.completedCycles!==n);
    assert.throws(()=>requireRefillTrace(missing,r.route,intents,1),refused('missing-duty-observation'));
  }
});
