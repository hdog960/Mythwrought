import test from 'node:test';
import assert from 'node:assert/strict';
import {createHarvestActivity} from '../src/age-of-harvest/activity.mjs';
import {projectCropGrowth} from '../src/age-of-harvest/growth.mjs';
function extraction(kind,patch={}){
 const a={world:'w',profile:'p',actor:'a',attempt:'t',source:'s',kind,cell:[0,1,0]};
 let o={...a,revision:3,resident:true,allowed:true,protected:false,natural:true,placed:false,eligible:true,toolEligible:true,available:true,obstructed:false,distance:4,durationMs:500,sourceClass:kind==='woodcutting'?'timber':'ore',extractionAllowed:true,creative:false,...patch};
 const calls=[];return {a,calls,change:p=>o={...o,...p},g:createHarvestActivity({observe:()=>o,submit:r=>{calls.push(r);return {status:'pending'};}})};
}
for(const kind of ['woodcutting','mining']){
 test(kind+' bounded progress, pending-only outcome and final recheck',()=>{
  const {a,g,calls}=extraction(kind);
  assert.equal(g.start(a,0).stage,'working');assert.equal(g.advance(250).progress,.5);
  assert.equal(g.finish(250).reason,'work-incomplete');assert.equal(g.advance(500).stage,'ready');
  const result=g.finish(500);assert.equal(result.request.outcome,kind==='woodcutting'?'timber-request':'mining-request');
  assert.equal(result.request.expectedRevision,3);assert.equal(result.item,undefined);assert.equal(calls.length,1);
  assert.equal(g.finish(501).reason,'await-owner-recovery');assert.equal(calls.length,1);
 });
 test(kind+' rejects creative, placed, protected and stale sources',()=>{
  for(const patch of [{creative:true},{creative:undefined},{natural:false},{sourceClass:'unknown'},{extractionAllowed:false},{protected:true},{toolEligible:false},{available:false}]){
   const {a,g,calls}=extraction(kind,patch);assert.equal(g.start(a,0).ok,false);assert.equal(calls.length,0);
  }
  for(const patch of [{revision:4},{creative:true},{resident:false},{sourceClass:'unknown'}]){
   const {a,g,calls,change}=extraction(kind);g.start(a,0);g.advance(500);change(patch);assert.equal(g.finish(500).ok,false);assert.equal(calls.length,0);
  }
 });
}
const state={world:'w',profile:'p',plot:'plot-fixture',crop:'crop-fixture',revision:2,sequence:0,lastTick:0,grownMs:0,requiredMs:2000,stage:'growing'};
const interval={world:'w',profile:'p',plot:'plot-fixture',crop:'crop-fixture',revision:2,sequence:1,start:0,end:1000,authorized:true,resident:true,active:true,environmentKnown:true,soilEligible:true,moistureEligible:true,lightEligible:true};
test('crop advances only on eligible bounded intervals; no state mutation',()=>{
 const p=projectCropGrowth(state,interval);assert.equal(p.ok,true);assert.equal(p.grownMs,1000);assert.equal(p.stage,'growing');assert.equal(p.durable,false);assert.equal(p.reviewOnly,true);assert.equal(state.grownMs,0);
 const next={...state,sequence:p.sequence,lastTick:p.lastTick,grownMs:p.grownMs,stage:p.stage};
 const q=projectCropGrowth(next,{...interval,sequence:2,start:1000,end:2000});
 assert.equal(q.grownMs,2000);assert.equal(q.stage,'mature');
 const done={...next,sequence:q.sequence,lastTick:q.lastTick,grownMs:q.grownMs,stage:q.stage};
 assert.equal(projectCropGrowth(done,{...interval,sequence:3,start:2000,end:3000}).grownMs,2000);
});
test('crop stalls under known unsuitable conditions; unknown denies',()=>{
 for(const k of ['soilEligible','moistureEligible','lightEligible']){
  assert.equal(projectCropGrowth(state,{...interval,[k]:false}).grownMs,0);
  assert.equal(projectCropGrowth(state,{...interval,[k]:undefined}).ok,false);
 }
 for(const k of ['authorized','resident','active','environmentKnown'])assert.equal(projectCropGrowth(state,{...interval,[k]:false}).ok,false);
});
test('crop denies wrong scope, replay, gap and unbounded time',()=>{
 for(const patch of [{world:'other'},{plot:'other'},{crop:'other'},{profile:'other'},{revision:3},{sequence:0},{sequence:2},{start:1},{end:1001},{end:0},{end:Infinity}]){
  assert.equal(projectCropGrowth(state,{...interval,...patch}).ok,false);
 }
 for(const patch of [{grownMs:2001},{stage:'mature'},{requiredMs:0},{sequence:Number.MAX_SAFE_INTEGER}]){
  assert.equal(projectCropGrowth({...state,...patch},interval).ok,false);
 }
 const first=projectCropGrowth(state,interval);assert.equal(projectCropGrowth({...state,sequence:first.sequence,lastTick:first.lastTick,grownMs:first.grownMs},interval).ok,false);
});
