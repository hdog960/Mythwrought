import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';
import {checkWorkerDay,shopRole,sha} from '../tools/civilization/shop-cohort-roles.mjs';
import {checkShopSession} from '../tools/civilization/reviewed-shop-cohort.mjs';
import {verifyRegisteredShopCounter} from '../tools/civilization/reviewed-general-store.mjs';
import {verifyBakerCounterVisit} from '../tools/civilization/reviewed-village-bakery-job.mjs';

const paths=['business-three-bakery-verified/frostmill/','claude-five-butchers-batch4/thornhook-butcher-job-ready/site-1/'];
async function sample(index){
  const read=file=>readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-26/'+paths[index]+file,import.meta.url));
  const original=read(index?'actual-job-report.json':'report.json');
  assert.equal(sha(original),['9550668ae178210ceb2681834a283a693c591020d09be51dfb1037d4dbee69ce',
    '1c2fc1b1c6b5809c4f1590d2db8445f55e9f8eaa406cc1eff1f674c2536ffe70'][index]);
  const {placement,paving}=JSON.parse(read(index?'native-pair.json':'pair.json'));
  const scope=villagePlacementStageScope(placement),{stage}=openVillagePlacementStage(paving,scope);
  const accepted=JSON.parse(read('native-report.json')).results[0].accepted;
  const r=await shopRole({plot:stage.plots[0],scope,accepted,road:stage.road,index,
    sourceBytes:read(index?'../original-source.json':'original-source.json')});
  const report=JSON.parse(original),day=index?JSON.parse(read('workdays.json'))[0]:read('workday.json');
  const {p,w}=index?report.warm.workers[0]:{p:report.customerWalk.arrived,w:report.firstShift};
  return {r,placement,day,report,p,w};
}

test('archived individual counter visits and saved routes must match each separate role', async()=>{
  const samples=await Promise.all([sample(0),sample(1)]);
  for(const [i,{r,p,w,day,report,placement}] of samples.entries()){
    const other=samples[1-i];
    verifyRegisteredShopCounter(r,w,p);
    if(r.baker)verifyBakerCounterVisit(report,{...r,row:r.role});
    assert.equal(checkWorkerDay(day,r,placement),2);
    assert.throws(()=>checkWorkerDay(day,r,other.placement));
    assert.throws(()=>checkWorkerDay(other.day,r,other.placement));
    assert.throws(()=>verifyRegisteredShopCounter(r,other.w,p));
    assert.throws(()=>verifyRegisteredShopCounter(r,w,other.p));
    assert.throws(()=>verifyRegisteredShopCounter(r,{...w,actor:null},p));
  }
});

test('synthetic session shape only, no owner, role, writer or browser credit',()=>{
  const scope={site:'test',seed:1,generator:'unit'},expected=[sha('placement'),sha('paving')];
  const n={scope,expected,nativeSha256:sha('native'),pairSha256:sha('pair'),ownerStamp:{unit:true}},assets={'./':sha('html')};
  const r={...n,schema:'mythwrought.installed-shop-cohort.v1',candidateOnly:true,admitted:false,installed:true,
    completed:true,errors:[],saved:'World edits verified and saved',originClosed:'ECONNREFUSED',coldReadyMs:29999,
    boots:['warm','cold'].map(phase=>({phase,fromServiceWorker:true,offline:true,originStopped:phase==='cold',htmlSha256:assets['./']})),
    qualifications:[1,2].map(()=>({...scope,active:true,naturalBirthAllowed:false,placementSha256:expected[0],pavedStageSha256:expected[1]})),
    glError:0,contextLost:false,faults:[],roles:['a','b'].map(i=>({workerId:i,canonicalId:i,occupation:i,workdayKey:i,
      sourceVersion:i,workdaySha256:sha(i),itemId:i,visualSha256:sha(i+'view'),firstShift:{actor:{id:i}}}))};
  checkShopSession(r,n,assets);
  for(const change of [x=>x.boots.pop(),x=>x.boots[1].originStopped=false,x=>x.boots[1].fromServiceWorker=false,
    x=>x.coldReadyMs=30000,x=>delete x.saved,x=>x.qualifications[1].seed++,x=>x.faults.push('fault'),
    x=>x.roles[1].firstShift.actor.id='a',x=>x.roles.pop(),
    ...Object.keys(r.roles[0]).map(k=>x=>x.roles[1][k]=x.roles[0][k])]){
    const bad=structuredClone(r);change(bad);assert.throws(()=>checkShopSession(bad,n,assets));
  }
});
