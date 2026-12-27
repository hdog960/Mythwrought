import test from 'node:test';
import assert from 'node:assert/strict';
import {bindWholeSourceReceipt,terrainResident,preloadWholeSource} from '../tools/civilization/prestige-whole-source-preflight.mjs';

const signed={placementSha256:'1'.repeat(64),pavingSha256:'2'.repeat(64)};
test('evaluate required receipt bindings before opening a profile',()=>{
  assert.throws(()=>bindWholeSourceReceipt(()=>({placementSha256,pavingSha256}),signed,{}),ReferenceError);
  for(const name of Object.keys(signed)){
    assert.throws(()=>bindWholeSourceReceipt(()=>({...signed,[name]:undefined}),signed,{}),/Missing receipt/);
    assert.throws(()=>bindWholeSourceReceipt(()=>({...signed,[name]:'9'.repeat(64)}),signed,{}),/Changed receipt/);
  }
  assert.equal(bindWholeSourceReceipt(()=>signed,signed,{}).pavedStageSha256,signed.pavingSha256);
});

// Deliberately smaller than the archived 61-owner case. No fixed resident count.
function fixture(){
  const scope={site:'sample',seed:17,generator:'sample'},plot={sourceVersion:'3'.repeat(64)};
  const receipt=bindWholeSourceReceipt(()=>signed,signed,plot);
  const c={scope,plot,receipt,seat:[10,4,8],stock:['a','b'],owners:['b','c'],allowed:['a','b','c'],
    manifestSha256:'4'.repeat(64),pairSha256:'5'.repeat(64),limits:{residentBytes:67108864}};
  const stock={health:100,mob:{health:100,enabled:true,gpuSafe:true,readonly:false,damaged:false},lease:true,monitor:{samples:1},
    pose:{x:10.5,z:8.5,feet:4.01,onGround:true,creative:false,seed:17},chunks:['b','a'],pending:[],faults:[],status:{active:false},
    qualification:{...scope,active:true,naturalBirthAllowed:false,placementSha256:signed.placementSha256,pavedStageSha256:signed.pavingSha256}};
  const preview={...stock,chunks:['c','a','b'],status:{active:true,scope,plot,sourceOwners:c.owners,allowed:c.allowed,limits:c.limits,
    manifestSha256:c.manifestSha256,pairSha256:c.pairSha256,sourceVersion:plot.sourceVersion,measured:true,budgetVerified:true,
    stagedBytes:0,residentOwners:3,residentBytes:1024,peakBytes:1024,residentByteLimit:c.limits.residentBytes}};
  return {c,stock,preview};
}
test('stock set must settle before grant, source set before fresh witnesses',async()=>{
  const {c,stock,preview}=fixture(),events=[];
  const result=await preloadWholeSource(c,{read:async active=>{events.push(active);return active?preview:stock},begin:async()=>events.push('begin')});
  assert.deepEqual(events,[false,'begin',true]);assert.equal(result.visualAccepted,false);
  assert(!terrainResident(c,{...stock,bodyResident:false},false));
  assert(!terrainResident(c,{...stock,chunks:['a','d']},false));
  assert(!terrainResident(c,{...preview,chunks:['a','b','d']},true));
  assert(!terrainResident(c,{...preview,pending:['c']},true));
  assert(!terrainResident(c,{...preview,status:{...preview.status,residentOwners:2}},true));
});
test('unhealthy, stale, ungrounded, over-budget and missing dependencies fail closed',async()=>{
  const {c,stock,preview}=fixture();
  for(const change of [{health:99},{lease:false},{incident:{}},{faults:['gpu']},{monitor:{samples:1,fault:'damage'}},
    {pose:{...stock.pose,x:9.5}},{pose:{...stock.pose,onGround:false}},{qualification:{...stock.qualification,naturalBirthAllowed:true}}]){
    let called=false;
    await assert.rejects(preloadWholeSource(c,{read:async()=>({...stock,...change}),begin:()=>{called=true}}));assert(!called);
  }
  for(const change of [{sourceVersion:'wrong'},{pairSha256:'wrong'},{manifestSha256:'wrong'},{sourceOwners:['b']},
    {allowed:['a','b','d']},{peakBytes:67108865},{measured:false},{budgetVerified:false}]){
    assert.throws(()=>terrainResident(c,{...preview,status:{...preview.status,...change}},true));
  }
  await assert.rejects(preloadWholeSource(c,{read:()=>stock}),/Missing preload dependencies/);
});
test('stalled native read cannot start a preview',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let started=false;
  const stop=assert.rejects(preloadWholeSource(fixture().c,{read:()=>new Promise(()=>{}),begin:()=>{started=true}}),/Stock terrain cutoff/);
  t.mock.timers.tick(16001);await stop;assert(!started);
});
