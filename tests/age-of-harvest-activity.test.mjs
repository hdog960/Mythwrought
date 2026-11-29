import test from 'node:test';
import assert from 'node:assert/strict';
import {createHarvestActivity,HARVEST_VERSION} from '../src/age-of-harvest/activity.mjs';
const a={world:'world-1',profile:'profile-1',actor:'player-1',attempt:'attempt-1',source:'water-1',kind:'fishing',cell:[1,2,3],biteDelayMs:500};
function fixture(overrides={}) {
 let observation={...a,revision:1,resident:true,allowed:true,protected:false,natural:true,creative:false,placed:false,eligible:true,toolEligible:true,available:true,obstructed:false,distance:5,water:true,baitEligible:true,...overrides},calls=[];
 const activity=createHarvestActivity({observe:()=>observation,submit:r=>{calls.push(r);return {status:'pending'};}});
 return {activity,calls,change:p=>{observation={...observation,...p};}};
}
test('cast bite reel creates exactly one pending request, not a catch',()=>{
 const {activity:g,calls}=fixture();
 assert.equal(g.start(a,0).stage,'cast');assert.equal(g.advance(499).stage,'cast');assert.equal(g.advance(500).stage,'bite');
 const result=g.reel(500);assert.equal(result.stage,'submitted');assert.equal(calls.length,1);assert.equal(calls[0].version,HARVEST_VERSION);assert.equal(calls[0].expectedRevision,1);assert.equal(calls[0].outcome,'catch-request');assert.equal(result.item,undefined);
 assert.equal(g.reel(501).reason,'await-owner-recovery');assert.equal(g.cancel().reason,'await-owner-recovery');assert.equal(calls.length,1);
});
test('source denial, dry water, stale identity, reach and unloaded are fail closed',()=>{
 for(const patch of [{resident:false},{natural:false},{protected:true},{allowed:false},{eligible:false},{toolEligible:false},{baitEligible:false},{water:false},{obstructed:true},{distance:7},{available:false},{source:'other'},{revision:-1},{resident:undefined}]){
 const {activity:g,calls}=fixture(patch);assert.equal(g.start(a,0).ok,false);assert.equal(calls.length,0);}
});
test('recheck revision and residency after cast',()=>{
 for(const patch of [{revision:2},{resident:false},{distance:7},{allowed:false}]){
 const {activity:g,calls,change}=fixture();assert.equal(g.start(a,0).ok,true);change(patch);assert.equal(g.advance(500).ok,false);assert.equal(g.snapshot(),null);assert.equal(calls.length,0);}
});
test('early, expired, unobserved and cancelled attempts cannot submit',()=>{
 for(const action of [g=>g.reel(499),g=>g.reel(2501),g=>g.reel(500),g=>g.cancel()]){
 const {activity:g,calls}=fixture();g.start(a,0);assert.equal(action(g).ok,false);assert.equal(calls.length,0);}
});
test('invalid identity, clock, height and bounded timing',()=>{
 for(const patch of [{cell:[1,257,3]},{cell:[1,-211,3]},{attempt:''},{kind:'foraging'}]){
 const {activity:g}=fixture();assert.equal(g.start({...a,...patch},0).ok,false);}
 const {activity:g,calls}=fixture();g.start(a,100);assert.equal(g.advance(99).reason,'invalid-clock');assert.equal(calls.length,0);
});
test('submission uncertainty cannot be retried or silently cancelled',()=>{
 let n=0;const observation={...a,revision:1,resident:true,allowed:true,protected:false,natural:true,creative:false,placed:false,eligible:true,toolEligible:true,available:true,obstructed:false,distance:1,water:true,baitEligible:true};
 const g=createHarvestActivity({observe:()=>observation,submit:()=>{n++;throw Error('ambiguous host result');}});
 g.start(a,0);g.advance(500);assert.equal(g.reel(500).reason,'owner-result-unknown');assert.equal(g.reel(501).reason,'await-owner-recovery');assert.equal(g.cancel().reason,'await-owner-recovery');assert.equal(n,1);
});

test('pending transaction survives source unload, revision change and bad clock',()=>{
 const {activity:g,calls,change}=fixture();g.start(a,0);g.advance(500);g.reel(500);
 change({resident:false,revision:2});assert.equal(g.advance(499).reason,'await-owner-recovery');assert.equal(g.advance(501).reason,'await-owner-recovery');assert.equal(g.snapshot().stage,'submitted');assert.equal(g.cancel().reason,'await-owner-recovery');assert.equal(calls.length,1);
});
test('explicit matching owner denial clears pending without award',()=>{
 const observation={...a,revision:1,resident:true,allowed:true,protected:false,natural:true,creative:false,placed:false,eligible:true,toolEligible:true,available:true,obstructed:false,distance:1,water:true,baitEligible:true};
 const g=createHarvestActivity({observe:()=>observation,submit:r=>({...r,status:'denied',committed:false})});
 g.start(a,0);g.advance(500);assert.equal(g.reel(500).reason,'owner-denied');assert.equal(g.snapshot(),null);
});
