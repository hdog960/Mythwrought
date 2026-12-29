// Installed developer tools only. Warm frames are discarded. No capture or job credit.
import assert from 'node:assert/strict';
import {sourceOwnerKeys} from './civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from './civ-prestige-visual-handoff.mjs';
import {awaitOwnedCanvasLayout} from './civ-shop-owned-canvas-readiness.mjs';
import {beginBankWitness} from './civ-bank-witness-baseline.mjs';
import {bufferDimensions} from '../../src/render-budget.mjs';

const wide={width:1600,height:656}, compact={width:1032,height:380};
const equalSize=(a,b)=>a?.width===b.width&&a?.height===b.height;
const atSeat=(p,seat,seed)=>p?.onGround===true&&p.creative===false&&p.seed===seed&&
  Math.hypot(p.x-seat[0]-.5,p.z-seat[2]-.5)<.025&&Math.abs(p.feet-seat[1])<.025;

function liveSample(){
 const t=window.__mythwroughtTest,c=document.querySelector('#scene'),s=t.snapshot(),m=t.mobStatus(),a=t.flightInfo();
 return {f:t.civVisualWitnessFrame(),ms:performance.now(),frame:Number(c.dataset.renderedFrames),
  drawing:{width:c.width,height:c.height},client:[c.clientWidth,c.clientHeight],dpr:devicePixelRatio,
  mode:c.dataset.renderPreset,quality:c.dataset.storybookQuality,hidden:document.hidden,
  health:m?.health,elapsed:m?.elapsed,damaged:m?.damaged,lease:t.ordinarySettlementStatus().saveLease,
  pose:t.m5ObservedPose(),body:a.resident,clear:a.bodyClear,faults:t.gpuUploadFaults(),
  cadence:s.meshCadence,pending:s.pending,graphics:s.graphics};
}

// Only the original owner set may finish streaming. Draw credit requires a
// new epoch in the restored camera, even when all meshes were already present.
export function inspectPrewarm(s,view,owners,seed){
 assert(s.hidden===false&&s.lease===true&&s.health===100&&!s.damaged&&s.clear===true&&
   s.graphics?.lost===false&&s.graphics.shaderReady===true,'Unhealthy or hidden observer');
 assert.deepEqual(s.faults,[]);
 const {f}=s;
 if(!f||s.frame!==f.frame||s.mode!=='economy'||s.quality!=='base-colors')return null;
 assert(atSeat(f.pose,view.seat,seed)&&atSeat(s.pose,view.seat,seed),'Warm observer moved');
 const expected=bufferDimensions(...s.client,'economy',s.dpr);
 assert(equalSize(s.drawing,expected)&&f.camera.aspect===expected.width/expected.height,'Stale warm raster');
 assert(f.graphics?.lost===false&&f.graphics.shaderReady===true&&!f.transparentDrawFaults?.length);
 assert.deepEqual(f.graphics.faults,[]);
 const missing=owners.filter(k=>!f.wanted.includes(k)||!f.resident.includes(k)||f.pending.includes(k)||s.pending.includes(k));
 return {frame:f.frame,ms:s.ms,elapsed:s.elapsed,hp:s.health,pose:f.pose,body:s.body,drawing:s.drawing,
  pending:f.pending.length,missing,upperMissing:missing.filter(k=>k.startsWith('sky:')),cadence:s.cadence};
}

async function readUntil(page,end){
 let timer;
 try{
  const ms=end-performance.now();assert(ms>0,'Exterior stream deadline');
  return await Promise.race([page.evaluate(liveSample),
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Exterior stream read stalled')),ms);})]);
 }finally{clearTimeout(timer);}
}

// Enter before the first wide layout, again before every subsequent broad seat.
// The caller retains physical source, scene, monitor, lease, ledger and image guards.
export async function prepareExteriorWitness(page,{scope,view,owners,rows,viewport,drawing,guard,record,preceding=0}){
 assert.equal(typeof guard,'function');assert.equal(typeof record,'function');
 assert(!view.kind&&Number.isSafeInteger(scope.seed)&&view.seat.length===3&&view.seat.every(Number.isSafeInteger));
 assert(view.target.length===3&&view.target.every(Number.isFinite));
 assert.deepEqual(owners,sourceOwnerKeys(rows));assert.deepEqual(view.countable,owners);assert.deepEqual(view.ineligible,[]);
 assert.deepEqual(page.viewportSize(),viewport);
 const isWide=equalSize(viewport,wide)&&equalSize(drawing,{width:1252,height:595});
 assert(isWide||equalSize(viewport,{width:932,height:520})&&equalSize(drawing,{width:774,height:596}),'Unsupported camera mode');
 const select=page.locator('#renderPreset'),initial=await select.inputValue();
 assert(['balanced','economy'].includes(initial));
 const start=performance.now(),elapsed=()=>Math.round(performance.now()-start);
 const trace={schema:'mythwrought.exterior-prewarm.v1',captureCredit:false,scope,owners,seat:view.seat,
  target:view.target,viewport,drawing,initial,presets:[],timeline:[],ready:false};
 const set=async mode=>{
  const current=await select.inputValue();
  if(current!==mode)await select.selectOption(mode,{force:true,timeout:10000});
  const chosen=await select.inputValue();assert.equal(chosen,mode);
  trace.presets.push({current,chosen});
 };
 let started=false;
 try{
  await guard('prewarm-start');
  try{
   await set('economy');
   if(isWide)await page.setViewportSize(compact);
   // Arm selection evidence BEFORE moving. The first stream update sees the
   // authorized aim, never the direction left by the preceding seat.
   started=true;
   let last=await page.evaluate(({seat,target,staged})=>{
    const t=window.__mythwroughtTest,c=document.querySelector('#scene');
    t.startCivVisualWitness();t.teleportCave(...seat);
    if(staged)t.aimAtStagedPoint(...target);
    else t.aimAt(...target.map(n=>n-.5));
    return Number(c.dataset.renderedFrames);
   },{seat:view.seat,target:view.target,staged:!isWide});
   assert(Number.isSafeInteger(last)&&last>=preceding,'Regressed frame before warm stream');
   const began=performance.now(),end=began+(isWide?30000:84000);
   let best=Infinity,progress=began,lastFrame=began,bodySeen=false;
   for(;;){
    const deadline=Math.min(end,lastFrame+29000,progress+34000,bodySeen?Infinity:began+(isWide?15000:30000));
    const sample=await readUntil(page,deadline),now=performance.now();
    assert(now<deadline,'Exterior stream stalled');
    const s=inspectPrewarm(sample,view,owners,scope.seed);
    if(s&&s.frame>last){
     last=s.frame;lastFrame=now;bodySeen||=s.body;
     if(trace.timeline.length===128)trace.timeline.shift();
     trace.timeline.push(s);
     const cost=s.missing.length*1000+s.pending;
     if(cost<best){progress=now;best=cost;}
     if(s.body===true&&!s.missing.length)break;
    }
    await page.waitForTimeout(70);
   }
   trace.streamMs=elapsed();trace.lastWarmFrame=last;
   await guard('prewarm-resident');
  }finally{
   try{if(started)await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
   finally{
    // Start the painted-material shader in the small buffer. It cannot
    // contribute to layout or the witness epoch at the authorized size.
    try{await set('balanced');}
    finally{if(isWide)await page.setViewportSize(viewport);}
   }
  }
  assert.deepEqual(page.viewportSize(),viewport);
  trace.restoreMs=elapsed();
  const layout=await awaitOwnedCanvasLayout(page,drawing,{layoutBatch:true,record:async r=>{trace.layout=r;}});
  const {measured:m}=layout,f=m.witness;
  assert.equal(m.renderPreset,'balanced');assert(m.renderedFrame>trace.lastWarmFrame);
  assert(atSeat(f.pose,view.seat,scope.seed),'Moved after restoration');
  const w=visualFrameHandoff(rows,f,{target:view.target});
  assert(w.healthy&&w.legal&&w.aimed&&!w.offscreen.length&&!w.ineligible.length,'Changed camera after restoration');
  assert.deepEqual(w.expected,owners);
  assert(!w.missing.length&&!w.pending.length&&owners.every(k=>f.wanted.includes(k)),'Restored stream incomplete');
  const [post]=await Promise.all([page.evaluate(liveSample),guard('prewarm-restored')]);
  assert(post.frame>=m.renderedFrame&&post.mode==='balanced'&&post.quality==='painted-materials'&&
   equalSize(post.drawing,drawing)&&!post.hidden&&post.body===true&&post.clear===true&&
   atSeat(post.pose,view.seat,scope.seed)&&post.health===100&&!post.damaged&&post.lease===true&&
   post.graphics?.lost===false&&post.graphics.shaderReady===true&&post.faults.length===0&&
   owners.every(k=>!post.pending.includes(k)),'Stale restored observer or scene');
  trace.layoutMs=elapsed();
  const priorFrame=await beginBankWitness(page,post.frame);
  trace.ready=true;trace.priorFrame=priorFrame;
  await record(trace);
  return {priorFrame,layout};
 }catch(e){
  trace.failure=String(e);trace.ready=false;
  try{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
  finally{try{await set(initial);}finally{await record(trace);}}
  throw e;
 }
}

// Read the actual renderer once per animation tick. No cache, no frame
// generation, and no verdict here. Callers check every frame independently.
export async function readExteriorFrames({last,priorFrame,limit=12}){
 const t=window.__mythwroughtTest,c=document.querySelector('#scene'),frames=[];
 for(let i=0;i<12;i++){
  await new Promise(requestAnimationFrame);
  const f=t.civVisualWitnessFrame();
  if(!f||f.frame<=last)continue;
  if(document.hidden||c.dataset.renderPreset!=='balanced'||c.dataset.storybookQuality!=='painted-materials'||
    Number(c.dataset.renderedFrames)!==f.frame)throw Error('Stale or wrong capture mode');
  const m=t.mobStatus();
  if(m.health!==100||m.damaged||!t.ordinarySettlementStatus().saveLease)throw Error('Unhealthy observer');
  frames.push({...f,observed:t.m5ObservedPose(),seed:t.fourBiomeProfile().seed,elapsed:m.elapsed,health:m.health,
   browserMs:performance.now()});
  last=f.frame;
  if(last>=priorFrame+12||frames.length>=limit)break;
 }
 return frames;
}

// Host clock bounds remain authoritative if the renderer stops dispatching RAF.
export async function readExteriorUntil(page,options,end){
 const ms=end-Date.now();
 assert(ms>0,'Exterior observation expired');
 let timer;
 try{
  const frames=await Promise.race([page.evaluate(readExteriorFrames,options),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Exterior animation stalled')),ms);})]);
  assert(Date.now()<end,'Exterior observation expired');
  return frames;
 }finally{clearTimeout(timer);}
}
