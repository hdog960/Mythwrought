import test from 'node:test';
import assert from 'node:assert/strict';
import {createHarvestActivity} from '../src/age-of-harvest/activity.mjs';
const a={world:'w',profile:'p',actor:'a',attempt:'t',source:'s',kind:'fishing',cell:[0,2,0],biteDelayMs:300};
const base={...a,revision:7,resident:true,allowed:true,protected:false,natural:true,placed:false,creative:false,eligible:true,toolEligible:true,available:true,obstructed:false,distance:3,water:true,baitEligible:true,biteDelayMs:800,sourceClass:'fungal',harvestable:true,buried:true,surveyed:true,extractionAllowed:true,durationMs:500};
test('fishing timing is owner observed, not caller controlled',()=>{
 let o={...base},calls=0;const g=createHarvestActivity({observe:()=>o,submit:()=>{calls++;}});
 assert.equal(g.start(a,0).ok,true);assert.equal(g.advance(300).stage,'cast');assert.equal(g.advance(799).stage,'cast');assert.equal(g.advance(800).stage,'bite');assert.equal(g.reel(800).stage,'submitted');assert.equal(calls,1);
 for(const delay of [undefined,0,299,10001,NaN]){o={...base,biteDelayMs:delay};const h=createHarvestActivity({observe:()=>o,submit:()=>{}});assert.equal(h.start(a,0).ok,false);}
});
for(const kind of ['fishing','foraging','excavation']){
 test(kind+' rejects placed and creative sources even if natural flag is true',()=>{
  for(const patch of [{creative:true},{creative:undefined},{placed:true},{placed:undefined}]){
   const attempt={...a,kind};let o={...base,kind,...patch},n=0;const g=createHarvestActivity({observe:()=>o,submit:()=>{n++;}});
   assert.equal(g.start(attempt,0).ok,false);assert.equal(n,0);
  }
  for(const patch of [{creative:true},{placed:true}]){
   const attempt={...a,kind};let o={...base,kind},n=0;const g=createHarvestActivity({observe:()=>o,submit:()=>{n++;}});
   assert.equal(g.start(attempt,0).ok,true);g.advance(800);o={...o,...patch};
   assert.equal((kind==='fishing'?g.reel(800):g.finish(800)).ok,false);assert.equal(n,0);
  }
 });
}
test('owner callbacks cannot reenter mutation or submit twice',()=>{
 let g,n=0,inner=[];g=createHarvestActivity({observe:()=>{inner.push(g.start(a,0).reason,g.cancel().reason);return base;},submit:()=>{n++;inner.push(g.reel(800).reason,g.cancel().reason);return {status:'pending'};}});
 assert.equal(g.start(a,0).ok,true);assert.equal(g.advance(800).ok,true);assert.equal(g.reel(800).stage,'submitted');assert.equal(n,1);assert.equal(inner.length,8);for(const reason of inner)assert.equal(reason,'reentrant-action');
});
test('mismatched owner denial never drops uncertain pending action',()=>{
 for(const patch of [{expectedRevision:8},{version:'other'},{outcome:'harvest-request'}]){
  let n=0;const g=createHarvestActivity({observe:()=>base,submit:r=>{n++;return {...r,status:'denied',committed:false,...patch};}});
  g.start(a,0);g.advance(800);assert.equal(g.reel(800).stage,'submitted');assert.equal(g.cancel().reason,'await-owner-recovery');assert.equal(n,1);
 }
});
