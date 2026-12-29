// Synthetic page, monotonic counter and draw samples. No live or image credit.
// Run the real serialized page callbacks and stock camera, raster and witness checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {calculateGripWidth} from '../src/layout.mjs';
import {bufferDimensions} from '../src/render-budget.mjs';
import {sourceOwnerKeys,stockCamera} from './helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from './helpers/civ-prestige-visual-handoff.mjs';
import {prepareExteriorWitness} from './helpers/civ-exterior-prewarm.mjs';

function fixture({wide=true,initial='balanced',fault}={}){
 const viewport=wide?{width:1600,height:656}:{width:932,height:520},dpr=wide?1:1.3;
 const drawing=wide?{width:1252,height:595}:{width:774,height:596};
 const rows=[];
 for(const x of [15,16])for(const z of [15,16,32]){
  rows.push({at:[x,19,z]});
  if(z===32||(!wide&&z===16))rows.push({at:[x,20,z]});
 }
 const owners=sourceOwnerKeys(rows),upper=owners.filter(k=>k.startsWith('sky:'));
 const view={seat:[15,12,0],target:[16,16,31],countable:[...owners],ineligible:[]};
 const pose={x:15.5,feet:12.01,z:.5,seed:17,onGround:true,creative:false};
 const graphics={lost:false,shaderReady:true,faults:[]};
 const state={viewport,mode:initial,events:[],clock:0,n:100,armed:false,warm:0};
 const frame=(n,aspect)=>({frame:n,...stockCamera(view.seat,view.target,aspect),graphics,pose,
  resident:[...owners],wanted:[...owners],drawn:[...owners],pending:[]});
 class Canvas {}
 const c=Object.assign(new Canvas(),{id:'scene',tagName:'CANVAS',isConnected:true,dataset:{},
  getBoundingClientRect:()=>state.rect});
 const after=key=>state.mode==='balanced'&&fault===key;
 const api={
  startCivVisualWitness(){state.events.push('arm');state.armed=true;state.f=null;},
  stopCivVisualWitness(){state.events.push('stop');state.armed=false;state.f=null;},
  teleportCave(...seat){assert(state.armed);assert.deepEqual(seat,view.seat);state.events.push('move');},
  aimAtStagedPoint(...aim){assert(!wide);assert.deepEqual(aim,view.target);state.events.push('aim');},
  aimAt(...aim){assert(wide);assert.deepEqual(aim,view.target.map(n=>n-.5));state.events.push('aim');},
  civVisualWitnessFrame:()=>state.f,
  snapshot:()=>({meshCadence:{meshes:state.n,skipped:1},pending:fault==='snapshot-pending'||after('late-pending')?upper:state.f?.pending??[],graphics}),
  mobStatus:()=>({health:fault==='injury'||after('late-injury')?99:100,damaged:false,enabled:true,gpuSafe:true}),
  flightInfo:()=>({resident:!after('lost-body'),bodyClear:true}),gpuUploadFaults:()=>[],
  m5ObservedPose:()=>pose,ordinarySettlementStatus:()=>({saveLease:fault!=='lease'&&!after('late-lease')})
 };
 function draw(){
  const {width:w,height:h}=state.viewport,grip=calculateGripWidth(w,h,'regular'),low=state.mode==='economy';
  c.clientWidth=w-2*grip;c.clientHeight=h-(h<=410?55:61);
  state.rect={x:grip,y:30,width:c.clientWidth,height:c.clientHeight};
  const b=bufferDimensions(c.clientWidth,c.clientHeight,state.mode,dpr);
  c.width=b.width;c.height=b.height;
  const n=++state.n-(fault==='regress'&&!low?40:0);
  c.dataset={renderedFrames:String(n),renderPreset:state.mode,renderScale:String(b.scale),
    storybookQuality:(low&&fault!=='wrong-material')||after('late-material')?'base-colors':'painted-materials'};
  if(!state.armed)return;
  const f=state.f=frame(n,b.width/b.height);
  if(low&&++state.warm===1){f.resident=owners.filter(k=>!upper.includes(k));f.pending=upper;}
  if(fault==='creative')f.pose={...pose,creative:true};
  if(fault==='render'&&low)throw Error('renderer unavailable');
  if(!low&&fault==='missing')f.resident.pop();
  if(!low&&fault==='pending')f.pending=upper;
  if(!low&&fault==='aim')f.yaw+=.2;
 }
 const page={
  locator:sel=>sel==='#scene'?{boundingBox:async()=>state.rect}:{
   inputValue:async()=>state.mode,selectOption:async mode=>{state.mode=mode;state.events.push(mode);}},
  viewportSize:()=>state.viewport,
  setViewportSize:async v=>{state.viewport=v;state.events.push(v.width);},
  waitForTimeout:async()=>{state.clock+=5000;assert(state.clock<=100000,'Unbounded test wait');},
  async evaluate(fn,arg){
   draw();
   const context={window:{__mythwroughtTest:api},document:{hidden:false,querySelector:()=>c,querySelectorAll:()=>[c]},
    HTMLCanvasElement:Canvas,scrollX:0,scrollY:0,innerWidth:state.viewport.width,innerHeight:state.viewport.height,
    visualViewport:{scale:1,offsetLeft:0,offsetTop:0},devicePixelRatio:dpr,getComputedStyle:()=>new Proxy({transform:'none'},{get:(o,k)=>o[k]??'0px'}),
    performance:{now:()=>state.clock},requestAnimationFrame:cb=>{draw();cb(state.clock);}};
   return structuredClone(await runInNewContext('('+fn.toString()+')',context)(arg));
  }
 };
 const input={scope:{seed:17},view,rows,owners,viewport,drawing,preceding:99,
  guard:async tag=>{if(fault===tag)throw Error('guard refused');state.events.push(tag);},
  record:async trace=>{state.trace=structuredClone(trace);}};
 return {state,input,run:()=>prepareExteriorWitness(page,input),frame};
}

for(const wide of [true,false])test((wide?'B05':'B06')+' synthetic stream restores the exact Balanced canvas before arming a new witness',async()=>{
 const {state,input,run,frame}=fixture({wide}),{priorFrame,layout}=await run();
 const {trace,events}=state;
 assert(trace.ready&&state.armed);assert.equal(trace.captureCredit,false);
 assert.equal(input.owners.length,wide?8:10);
 assert.deepEqual(trace.timeline[0].drawing,wide?{width:444,height:211}:{width:387,height:298});
 assert.equal(trace.timeline[0].upperMissing.length,wide?2:4);
 assert.deepEqual(trace.timeline.at(-1).missing,[]);
 assert.deepEqual(events.slice(events.indexOf('move')-1,events.indexOf('move')+2),['arm','move','aim']);
 assert.deepEqual(state.viewport,input.viewport);assert.equal(state.mode,'balanced');
 assert.deepEqual(layout.measured.drawing,input.drawing);assert.equal(trace.layout.stableFrames,3);
 assert(priorFrame>=layout.measured.renderedFrame&&layout.measured.renderedFrame>trace.lastWarmFrame);
 assert.equal(state.f,null);
 const check=n=>visualFrameHandoff(input.rows,frame(n,input.drawing.width/input.drawing.height),{target:input.view.target,priorFrame});
 assert(!check(trace.lastWarmFrame).ready&&!check(priorFrame+8).ready&&check(priorFrame+9).ready);
});

test('wrong source rows, countable list, owner set, eligibility or dimensions fail before movement',async()=>{
 for(const change of [p=>p.rows.pop(),p=>p.view.countable.pop(),p=>p.owners.pop(),p=>p.view.ineligible.push(p.owners[0]),p=>p.drawing.width++]){
  const {input,state,run}=fixture();change(input);await assert.rejects(run());assert.deepEqual(state.events,[]);
 }
});
test('guard or renderer failure restores the original viewport and preset and closes the witness',async()=>{
 for(const initial of ['balanced','economy'])for(const fault of ['prewarm-resident','render','prewarm-restored']){
  const {input,state,run}=fixture({initial,fault});
  await assert.rejects(run(),/guard refused|renderer unavailable/);
  assert.equal(state.mode,initial);assert.deepEqual(state.viewport,input.viewport);
  assert(!state.armed&&!state.trace.ready&&!state.trace.captureCredit);
 }
});
test('injury, lost lease and creative mode refuse during warm-up',async()=>{
 for(const fault of ['injury','lease','creative']){
  const {run,state}=fixture({fault});
  await assert.rejects(run(),/Unhealthy|observer moved/);
  assert(!state.armed&&!state.trace.ready);
 }
});
test('restoration refuses regressed layout frames, changed aim and missing or pending upper owners',async()=>{
 for(const fault of ['regress','aim','missing','pending']){
  const {run,state}=fixture({fault});await assert.rejects(run());
  assert(!state.armed&&!state.trace.ready&&!state.events.includes('prewarm-restored'));
 }
});
test('restored live sample independently rejects stale material, injury, body, lease and pending changes',async()=>{
 for(const fault of ['late-material','late-injury','lost-body','late-lease','late-pending']){
  const {run,state}=fixture({fault});
  await assert.rejects(run(),/Stale restored/);
  assert(!state.armed&&!state.trace.ready&&state.trace.layout.stableFrames===3);
 }
});
test('wrong warm material and independently pending snapshot expire without creating a witness',async t=>{
 let current;t.mock.method(performance,'now',()=>current?.clock??0);
 for(const fault of ['wrong-material','snapshot-pending']){
  const {run,state}=fixture({fault});current=state;
  await assert.rejects(run(),/deadline|stalled/);
  assert(state.clock<=30000);assert(!state.armed&&!state.trace.ready&&state.mode==='balanced');
 }
});

import {readExteriorFrames,readExteriorUntil} from './helpers/civ-exterior-prewarm.mjs';
import {awaitOwnedCanvasLayout} from './helpers/civ-shop-owned-canvas-readiness.mjs';

function frameBatch(fault){
 let n=100;
 const c={dataset:{renderedFrames:'100',renderPreset:'balanced',storybookQuality:'painted-materials'}};
 const t={
  civVisualWitnessFrame:()=>({frame:fault==='stale'&&n===110?107:n}),
  mobStatus:()=>({health:fault==='injury'&&n===107?98:100,elapsed:n/10}),
  ordinarySettlementStatus:()=>({saveLease:fault!=='lease'}),
  m5ObservedPose:()=>({seed:17}),fourBiomeProfile:()=>({seed:17})
 };
 const run=runInNewContext('('+readExteriorFrames.toString()+')',{
  window:{__mythwroughtTest:t},document:{hidden:fault==='background',querySelector:()=>c},
  performance:{now:()=>10*n},requestAnimationFrame:cb=>{
   n++;c.dataset.renderedFrames=String(n);
   if(n===109&&fault==='economy')c.dataset.renderPreset='economy';
   if(n===110&&fault==='material')c.dataset.storybookQuality='base-colors';
   if(n===111&&fault==='desync')c.dataset.renderedFrames='110';
   cb(n);
  }
 });
 return run({last:100,priorFrame:100});
}
test('in-page sampling preserves each real frame ID and never fills a gap',async()=>{
 const group=structuredClone(await frameBatch());
 assert.deepEqual(group.map(s=>s.frame),Array.from({length:12},(_,i)=>101+i));
 assert.deepEqual(group.filter(s=>s.frame>108).map(s=>s.frame),[109,110,111,112]);
 const stale=await frameBatch('stale');
 assert(!stale.some(s=>s.frame===110));assert.equal(stale.length,11);
 for(const fault of ['background','economy','material','desync','injury','lease'])await assert.rejects(frameBatch(fault));
});
test('stalled RAF cannot extend either the exact layout or renderer cutoff',async()=>{
 const page={evaluate:async fn=>fn.name==='measureOwnedCanvas'||fn.name==='readExteriorFrames'?new Promise(()=>{}):null,
  locator:()=>({boundingBox:async()=>({})})};
 let detail;
 await assert.rejects(awaitOwnedCanvasLayout(page,{width:1252,height:595},{layoutBatch:true,timeoutMs:25,record:async d=>{detail=d;}}),/layout/);
 assert(!detail.ready&&detail.stableFrames===0);
 await assert.rejects(readExteriorUntil(page,{last:1,priorFrame:1},Date.now()+25),/stalled/);
});
