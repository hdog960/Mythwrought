import test from 'node:test';
import assert from 'node:assert/strict';
import {createVeilreachFramePacer,createVeilreachMountedRenderer} from '../src/veilreach/native-volume-mounted.mjs';
import {VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
test('frame pacing retains one outstanding fence, polls without blocking, and drops lost handles',()=>{
 const entries=[],deleted=[];
 let lost=false,status=1,flushed=0,polls=0,validations=0;
 const gl={
  SYNC_GPU_COMMANDS_COMPLETE:0,TIMEOUT_EXPIRED:1,CONDITION_SATISFIED:2,
  isContextLost:()=>lost,
  fenceSync(type,flags){assert.equal(type,0);assert.equal(flags,0);const fence={};entries.push(fence);return fence;},
  flush(){flushed++;},
  clientWaitSync(fence,flags,timeout){
   assert.equal(fence,entries.at(-1));assert.equal(flags,0);assert.equal(timeout,0);polls++;return status;
  },
  deleteSync(fence){deleted.push(fence);}
 };
 const pacer=createVeilreachFramePacer(gl,()=>validations++);
 assert.equal(pacer.ready(),true);
 pacer.submit();pacer.submit();
 assert.equal(entries.length,1);assert.equal(flushed,1);
 assert.equal(pacer.ready(),false);assert.equal(polls,1);assert.equal(validations,0);
 status=gl.CONDITION_SATISFIED;assert.equal(pacer.ready(),true);
 assert.deepEqual(deleted,[entries[0]]);assert.equal(validations,1);
 pacer.submit();
 lost=true;assert.equal(pacer.ready(),false);pacer.submit();
 assert.equal(entries.length,2);assert.deepEqual(deleted,[entries[0]]);
 lost=false;assert.equal(pacer.ready(),true);assert.equal(validations,1);pacer.submit();
 pacer.reset();assert.deepEqual(deleted,[entries[0],entries[2]]);
});
function fixture(){
 let lost=false,time=0,active=0,peak=0,builds=0,fail=false,revision=1,disposed=0,canceled=0,offers=[];
 const gl={canvas:{dataset:{}},isContextLost:()=>lost};
 const world={upperSourceProfile:{sourceVersion:VEILREACH_SOURCE_V2,seed:180},edits:new Map(),upperNaturalOccupied:()=>false};
 const legacyWorld={edits:new Map()};
 const args={world,player:{x:8,z:8,feet:120},chunks:new Map(),caveShade:0,camera:{eye:[8,121.55,8],forward:[0,0,1],right:[-1,0,0],up:[0,1,0],aspect:2,tan:.7}};
 const key='sky:0,0,6',rows=[{key,cx:0,cz:0,section:7,values:[0]}];
 function allocate(){active++;peak=Math.max(peak,active);}
 function release(){active--;disposed++;}
 const renderer=createVeilreachMountedRenderer(gl,{clock:()=>time,makeTerrain:()=>({}),makeRevision:()=>()=>revision,
  makeLegacy:()=>{allocate();return {prepare(){},draw:()=>7,invalidate:release,pendingVisuals:()=>false,hasVisual:()=>false}},
  makeBridge:()=>{allocate();let current=null,ready=false;return {
   offer(r){offers.push(r);current=r;ready=false;return {accepted:true}},
   prepare(){ready=true;return {accepted:true}},pendingVisuals:()=>Boolean(current&&!ready),
   hasVisual:k=>ready&&current.revision===revision&&k===key,
   stats:()=>({owners:ready?1:0,runtime:{last:{owners:ready?1:0}},gpu:{allocatedBytes:ready?883440:0}}),
   finishFrame(){},dispose:release}},
  makeDraw:(g,b)=>()=>({drawn:b.hasVisual(key),meshIndexCount:6,volume:{drawn:1}}),
  makeBaseline:function*({focus,revision:r}){builds++;try{if(fail)throw Error('injected baseline failure');yield;return {accepted:true,rows,anchor:{...focus},revision:r}}finally{canceled++}}
 });
 return {renderer,args,gl,key,legacyWorld,offers,stats:()=>({active,peak,builds,disposed,canceled}),setLost:v=>lost=v,setTime:v=>time=v,setFail:v=>fail=v,setRevision:v=>revision=v};
}
test('mounted world switch and context recovery release the prior owner and telemetry before creating another atlas owner',()=>{
 const f=fixture(),r=f.renderer;
 r.prepare(f.args);assert.ok(r.hasVisual(f.key));assert.equal(r.draw(f.args),42);
 assert.equal(JSON.parse(f.gl.canvas.dataset.veilreachMounted).allocatedBytes,883440);
 f.setLost(true);r.invalidate(true);assert.equal(f.stats().active,0);assert.equal(f.gl.canvas.dataset.veilreachMounted,undefined);
 r.prepare(f.args);assert.equal(f.stats().active,0);assert.equal(r.hasVisual(f.key),false);
 f.setLost(false);r.prepare(f.args);assert.ok(r.hasVisual(f.key));assert.equal(r.draw(f.args),42);
 r.prepare({...f.args,world:f.legacyWorld});assert.equal(r.draw(f.args),7);
 assert.equal(f.gl.canvas.dataset.veilreachMounted,undefined);r.prepare(f.args);assert.ok(r.hasVisual(f.key));
 r.invalidate();assert.equal(f.stats().active,0);assert.equal(f.stats().peak,1);
});
test('baseline failure cannot escape frame, retries are bounded, previous revision is refused, and recovery clears active error',()=>{
 const f=fixture(),r=f.renderer;r.prepare(f.args);r.draw(f.args);
 f.setRevision(2);f.setFail(true);r.prepare(f.args);
 assert.equal(r.hasVisual(f.key),false);r.draw(f.args);
 let d=JSON.parse(f.gl.canvas.dataset.veilreachMounted);assert.equal(d.lastFailure,'injected baseline failure');assert.equal(d.baselineFailures,1);
 const n=f.stats().builds;for(let i=0;i<20;i++)r.prepare(f.args);assert.equal(f.stats().builds,n);
 f.setTime(250);f.setFail(false);r.prepare(f.args);assert.ok(r.hasVisual(f.key));r.draw(f.args);
 d=JSON.parse(f.gl.canvas.dataset.veilreachMounted);assert.equal(d.lastError,null);assert.equal(d.lastFailure,'injected baseline failure');assert.equal(d.baselineFailures,1);assert.equal(f.stats().peak,1);
 assert.equal(f.offers.at(-1).revision,2);r.invalidate();
});
