import assert from 'node:assert/strict';
import {walkStockStopBatch} from './aetherwilds-stock-walk.mjs';
export async function walkRepresentativeSegments(page,{segments,route,owners,atOwners,view}){
 const groundAt=async at=>{
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),Math.ceil(y),Math.floor(z)),at);
  await page.waitForFunction(([x,y,z])=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.hypot(p.x-x,p.z-z)<=.18&&Math.abs(p.feet-y)<=.025;},at,{timeout:20000});
 };
 const hits=new Map(),targetedCoverage=[],reports=[];
 await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness?.());
 const observe=async at=>{
  const keys=owners.filter(k=>!hits.has(k)&&atOwners(at).has(k));if(!keys.length)return;
  const result=await page.evaluate(async ({keys,at,owners})=>{
   const t=window.__mythwroughtTest,d=document.querySelector('#scene').dataset,start=performance.now(),streak=new Map(),hits=new Map();let last=-1;
   while(performance.now()-start<16000&&hits.size<keys.length){
    await new Promise(requestAnimationFrame);const frame=Number(d.renderedFrames);if(frame===last)continue;last=frame;
    const s=t.snapshot(),p=t.m5ObservedPose(),faults=t.gpuUploadFaults();
    if(s.graphics.lost||faults.length){
     const witness=t.civVisualWitnessFrame?.();
     return {hits:[...hits.values()],fault:{kind:s.graphics.lost?'context-lost':'gpu-upload-retry',frame,elapsedMs:performance.now()-start,
      at,pose:{x:p.x,feet:p.feet,z:p.z,onGround:p.onGround,creative:p.creative},graphics:s.graphics,gpuRetry:s.gpuRetry,
      faults:faults.map(({key,reason,attempt,until,renderBudget})=>({key,reason,attempt,until,renderBudget:renderBudget??null,required:owners.includes(key),targetRequired:keys.includes(key),
       pending:s.pending.includes(key),resident:s.chunks.includes(key),wanted:witness?.wanted?.includes(key)??null,drawn:witness?.drawn?.includes(key)??null})),
      requiredMissing:keys.filter(k=>!s.chunks.includes(k)),requiredPending:keys.filter(k=>s.pending.includes(k)),camera:witness?.camera??null,stream:witness?.stream??null}};
    }
    for(const k of keys){if(hits.has(k))continue;const ready=s.graphics.shaderReady&&s.chunks.includes(k)&&!s.pending.includes(k)&&p.onGround&&!p.creative&&Math.hypot(p.x-at[0],p.z-at[2])<=.18&&Math.abs(p.feet-at[1])<=.025;
     const count=ready?(streak.get(k)??0)+1:0;streak.set(k,count);if(count>=4)hits.set(k,{key:k,frame,count,x:p.x,feet:p.feet,z:p.z});}
   }return {hits:[...hits.values()]};
  },{keys,at,owners});for(const h of result.hits)hits.set(h.key,h);
  if(result.fault){const e=new Error('Invalid rendering during target coverage');e.coverageFault={...result.fault,owners,observed:[...hits.values()],completedSegments:reports.map(r=>r.kind),targetedCoverage};throw e;}
 };
 await observe(route[0]);
 for(const segment of segments){
  const points=segment.points;await groundAt(points[0]);await observe(points[0]);
  const inward=await walkStockStopBatch(page,points,0,90000,true);assert.equal(inward.completed.length,points.length,JSON.stringify(inward.blocked));
  await observe(points.at(-1));await view?.(segment);
  const outward=await walkStockStopBatch(page,points.toReversed(),0,90000,true);assert.equal(outward.completed.length,points.length,JSON.stringify(outward.blocked));
  reports.push({kind:segment.kind,start:points[0],initialization:'test-only-separate-grounded-start',inward,outward});
 }
 const unused=[...route];
 while(hits.size<owners.length){
  const score=at=>[...atOwners(at)].filter(k=>owners.includes(k)&&!hits.has(k)).length;
  unused.sort((a,b)=>score(b)-score(a));const at=unused.shift();assert(at&&score(at)>0,'Missing actual authored owner coverage');
  await groundAt(at);await observe(at);targetedCoverage.push(at);
 }
 await groundAt(route[0]);
 await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness?.());
 return {segments:reports,targetedCoverage,ownerCoverage:{keys:owners,hits:[...hits.values()]}};
}
