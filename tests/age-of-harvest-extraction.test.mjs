import test from 'node:test';
import assert from 'node:assert/strict';
import {createHarvestActivity} from '../src/age-of-harvest/activity.mjs';
function fixture(kind,patch={},submitOverride) {
 const attempt={world:'world-1',profile:'profile-1',actor:'player-1',attempt:'a-1',source:'source-1',kind,cell:[4,1,8]};
 let o={...attempt,revision:5,resident:true,allowed:true,protected:false,natural:true,creative:false,placed:false,eligible:true,toolEligible:true,available:true,obstructed:false,distance:4,sourceClass:'herb',harvestable:true,buried:true,surveyed:true,extractionAllowed:true,durationMs:1000,...patch};
 const calls=[];
 const g=createHarvestActivity({observe:()=>o,submit:r=>{calls.push(r);return submitOverride?submitOverride(r):{status:'pending'};}});
 return {g,attempt,calls,change:p=>{o={...o,...p};}};
}
for(const kind of ['foraging','excavation']){
 test(kind+' timed progress and one revision-bound request, no award',()=>{
  const {g,attempt,calls}=fixture(kind);
  assert.equal(g.start(attempt,100).stage,'working');
  assert.equal(g.advance(600).progress,.5);
  assert.equal(g.finish(600).reason,'work-incomplete');
  assert.equal(g.reel(700).reason,'wrong-action');
  assert.equal(g.advance(1100).stage,'ready');
  const result=g.finish(1100);assert.equal(result.stage,'submitted');
  assert.equal(result.request.outcome,kind==='foraging'?'harvest-request':'extraction-request');
  assert.equal(result.request.expectedRevision,5);
  assert.equal(result.item,undefined);assert.equal(calls.length,1);
  assert.equal(g.finish(1101).reason,'await-owner-recovery');
  assert.equal(g.cancel().reason,'await-owner-recovery');assert.equal(calls.length,1);
 });
 test(kind+' denies protected, exhausted, placed, wrong tool and unknown source',()=>{
  for(const p of [{protected:true},{natural:false},{available:false},{toolEligible:false},{eligible:false},{resident:false},{distance:7},{source:'wrong'},{obstructed:true},{durationMs:0},{durationMs:30001},{durationMs:undefined}]){
   const {g,attempt,calls}=fixture(kind,p);
   assert.equal(g.start(attempt,0).ok,false);assert.equal(calls.length,0);
  }
 });
 test(kind+' rechecks all eligibility at completion',()=>{
  for(const p of [{revision:6},{available:false},{resident:false},{protected:true},{toolEligible:false},{natural:false},{distance:8}]){
   const {g,attempt,calls,change}=fixture(kind);g.start(attempt,0);g.advance(1000);change(p);
   assert.equal(g.finish(1000).ok,false);assert.equal(g.snapshot(),null);assert.equal(calls.length,0);
  }
 });
 test(kind+' cancellation, expiry, no progress and owner denial',()=>{
  for(const act of [g=>g.cancel(),g=>g.advance(3001),g=>g.finish(1000)]){
   const {g,attempt,calls}=fixture(kind);g.start(attempt,0);
   assert.equal(act(g).ok,false);assert.equal(calls.length,0);
  }
  const {g,attempt,calls}=fixture(kind,{},r=>({...r,status:'denied',committed:false}));
  g.start(attempt,0);g.advance(1000);assert.equal(g.finish(1000).reason,'owner-denied');assert.equal(g.snapshot(),null);assert.equal(calls.length,1);
 });
 test(kind+' uncertain submission cannot be lost on unload',()=>{
  const {g,attempt,calls,change}=fixture(kind,{},()=>{throw Error('unknown');});
  g.start(attempt,0);g.advance(1000);assert.equal(g.finish(1000).reason,'owner-result-unknown');
  change({resident:false,revision:6});assert.equal(g.advance(1001).reason,'await-owner-recovery');
  assert.equal(g.finish(1001).reason,'await-owner-recovery');assert.equal(g.snapshot().stage,'submitted');assert.equal(calls.length,1);
 });
}
test('forage class must be specifically eligible',()=>{
 for(const sourceClass of ['edible','herb','fungal']){const {g,attempt}=fixture('foraging',{sourceClass});assert.equal(g.start(attempt,0).ok,true);}
 for(const p of [{sourceClass:'ordinary-leaf'},{sourceClass:undefined},{harvestable:false}]){const {g,attempt}=fixture('foraging',p);assert.equal(g.start(attempt,0).ok,false);}
});
test('excavation requires surveyed buried source and permission',()=>{
 for(const p of [{buried:false},{surveyed:false},{extractionAllowed:false},{buried:undefined}]){const {g,attempt}=fixture('excavation',p);assert.equal(g.start(attempt,0).ok,false);}
});
