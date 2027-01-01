import {createAdaptiveConvergence} from './grandoak-b1-adaptive-convergence.mjs';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex'),set=a=>[...new Set(a)].sort(),same=assert.deepEqual,vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function inspectActualSubset({rows,frame,view,plan,priorFrame,visualFrameHandoff,fullSourceEnvelope,projectSourceEnvelopeBounds}){
 assert(vec(view.seat)&&vec(view.target)&&Number.isSafeInteger(priorFrame));assert(Array.isArray(plan.owners)&&new Set(plan.owners).size===plan.owners.length);
 const w=visualFrameHandoff(rows,frame,{target:view.target,priorFrame});
 assert(w.legal&&w.aimed&&w.fresh&&w.healthy&&w.expected.length>0);assert(!frame.admittedInstitutionOverlay?.drawFaults?.length&&!frame.transparentDrawFaults?.length);
 assert(['capture-for-review','camera-selection','residency','pending','not-drawn'].includes(w.reason));
 const p=frame.pose;assert.equal(p.seed,plan.scope.seed);assert(p.onGround&&!p.creative&&Math.abs(p.x-view.seat[0]-.5)<.025&&Math.abs(p.z-view.seat[2]-.5)<.025&&Math.abs(p.feet-view.seat[1])<=.025);assert.equal(frame.camera.aspect,plan.aspect);
 assert(fullSourceEnvelope(projectSourceEnvelopeBounds(rows,frame.camera)),'Whole-source frame clipped');
 assert(w.expected.every(k=>plan.owners.includes(k))&&w.ineligible.every(k=>plan.owners.includes(k))&&w.offscreen.every(k=>plan.owners.includes(k)));
 const blocked=set([...w.missing,...w.pending,...w.notDrawn]);assert(blocked.every(k=>w.expected.includes(k)));
 const covered=set(w.expected.filter(k=>!blocked.includes(k)));assert(covered.length,'No authenticated actual drawn source owner');
 // Stock visualFrameHandoff already validates transparent draw witnesses. Resident and nonpending required.
 assert(covered.every(k=>frame.resident.includes(k)&&!frame.pending.includes(k)));
 return {frame:frame.frame,covered,uncovered:plan.owners.filter(k=>!covered.includes(k)),blocked,offscreen:w.offscreen,ineligible:w.ineligible,witness:w};
}
export function verifyAdaptiveActualPhase({rows,plan,captures,readImage,requireRootReview=true,visualFrameHandoff,fullSourceEnvelope,projectSourceEnvelopeBounds,verifyPhysical,sourceOwnerKeys,ownerColumns}){
 assert(plan.coverageMode==='complete-union'&&plan.views.length>=2&&plan.views.length<=6&&new Set(plan.views.map(v=>v.label)).size===plan.views.length);
 assert(typeof sourceOwnerKeys==='function');same(sourceOwnerKeys(rows),plan.owners);assert(Array.isArray(ownerColumns)&&new Set(ownerColumns).size===ownerColumns.length&&plan.views.every(v=>ownerColumns.includes(v.seat[0]+','+v.seat[2])),'Exact signed camera columns required');assert(plan.compositionPolicy==='whole-shell-margin-v1');assert(typeof verifyPhysical==='function'&&verifyPhysical()===true,'Independent exact before/after physical/roof/fixture readback required');
 assert(captures.length===plan.views.length);const covered=new Set(),judged=[];
 for(const [i,v] of plan.views.entries()){
  const c=captures[i];same([c.label,c.seat,c.target],[v.label,v.seat,v.target]);assert(c.actualUnionFrames?.length>=4&&c.faults?.length===0);
  const frames=c.actualUnionFrames.slice(-4);assert(frames.every((f,k)=>!k||f.frame>frames[k-1].frame));same(c.frame,frames.at(-1));
  const witnesses=frames.map(frame=>inspectActualSubset({rows,frame,view:v,plan,priorFrame:c.priorFrame,visualFrameHandoff,fullSourceEnvelope,projectSourceEnvelopeBounds}));assert(c.convergence&&Array.isArray(c.convergence.trace)&&c.convergence.trace.length>=4&&c.convergence.trace.length<=500);const scheduler=createAdaptiveConvergence(c.convergence.start);let converged=null;for(const [ti,t] of c.convergence.trace.entries()){let state=null;try{const f=inspectActualSubset({rows,frame:t.frame,view:v,plan,priorFrame:c.priorFrame,visualFrameHandoff,fullSourceEnvelope,projectSourceEnvelopeBounds});state=scheduler.observe({frame:t.frame,fact:f,planned:v.countable},t.now);}catch(error){scheduler.invalidate(t.now);}if(state?.ready){assert.equal(ti,c.convergence.trace.length-1);converged=state;}}assert(converged);same(converged.frames,frames);same([converged.reason,converged.steadyMs,converged.sourceReady,converged.globalResident,converged.globalPending],[c.convergence.reason,c.convergence.steadyMs,c.convergence.sourceReady,c.convergence.globalResident,c.convergence.globalPending]);
  // Only stable actually resident, validated drawn, nonpending groups in every one of four frames count.
  assert(c.postFrame?.frame>c.frame.frame);const post=inspectActualSubset({rows,frame:c.postFrame,view:v,plan,priorFrame:c.priorFrame,visualFrameHandoff,fullSourceEnvelope,projectSourceEnvelopeBounds});const stable=witnesses[0].covered.filter(k=>witnesses.every(q=>q.covered.includes(k))&&post.covered.includes(k));assert(stable.length);same(c.stableCovered,stable);same(c.missingFromCapture,plan.owners.filter(k=>!stable.includes(k)));
  const image=readImage(c.imageName);assert(Buffer.isBuffer(image)&&image.length>1000&&image.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&sha(image)===c.imageSha256);assert.equal(image.readUInt32BE(16),plan.canvas.width);assert.equal(image.readUInt32BE(20),plan.canvas.height);
  if(requireRootReview){assert(c.review?.accepted===true&&c.review?.sha256===c.imageSha256&&c.review?.reviewer==='Root');}
  for(const k of stable)covered.add(k);judged.push({label:v.label,pose:v.seat,stableCovered:stable,uncovered:plan.owners.filter(k=>!stable.includes(k)),witnesses,imageSha256:c.imageSha256});
 }
 const angles=plan.views.map(v=>Math.atan2(v.seat[2]+.5-plan.plot.origin[2],v.seat[0]+.5-plan.plot.origin[0]));assert(angles.some((a,i)=>angles.slice(i+1).some(b=>Math.acos(Math.cos(a-b))>=Math.PI/3)),'Missing genuine complementary camera angles');
 const missing=plan.owners.filter(k=>!covered.has(k));assert(!missing.length,'Actual stable union incomplete: '+missing.join(' '));same(set([...covered]),set(plan.owners));
 return {authority:false,actualAdaptiveUnion:true,rootReviewed:requireRootReview,covered:set([...covered]),missing,judged};
}



