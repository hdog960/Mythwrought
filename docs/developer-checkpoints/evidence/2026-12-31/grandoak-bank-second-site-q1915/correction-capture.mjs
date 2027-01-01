import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {aimPrestigeWorldPoint} from '../../tests/helpers/civ-prestige-camera-readiness-DOT.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {fullSourceEnvelope,projectSourceEnvelopeBounds} from './source-composition-screen.mjs';
import {inspectActualSubset} from './b1-adaptive-actual-union.mjs';
import {createAdaptiveConvergence} from './b1-adaptive-convergence.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function captureB1AdaptiveActual(page,{plan,rows},identity,{file,writeFile,auditSeat,clock=()=>Date.now()}){
 assert(plan.adaptivePolicy==='b1-source-bound-adaptive-union-v1');
 const engine=await page.evaluate(()=>{const t=window.__mythwroughtTest,p=t.fourBiomeProfile();return{seed:p.seed,generator:p.generator,saveLease:Boolean(t.ordinarySettlementStatus().saveLease),online:navigator.onLine};});
 assert.deepEqual([engine.seed,engine.generator,engine.saveLease],[identity.scope.seed,identity.scope.generator,true]);
 const started=clock(),captured=[];
 for(const [i,v]of plan.views.entries()){
  await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
  try{
   const priorFrame=(await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame()))?.frame??0;
   await page.evaluate(seat=>window.__mythwroughtTest.teleportCave(...seat),v.seat);
   await page.waitForFunction(s=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.abs(p.x-s[0]-.5)<.025&&Math.abs(p.z-s[2]-.5)<.025&&Math.abs(p.feet-s[1])<.025;},v.seat,{timeout:15000});
   await aimPrestigeWorldPoint(page,v.target);await auditSeat(v,'before');
   const convergenceStart=clock(),limit=createAdaptiveConvergence(convergenceStart),check=frame=>inspectActualSubset({rows,frame,view:v,plan,priorFrame,visualFrameHandoff,fullSourceEnvelope,projectSourceEnvelopeBounds});
   let frames=[],facts=[],lastRaw=null,lastRefusal=null,qualification=null;const convergenceTrace=[];
   while(clock()<limit.deadline){
    const f=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());lastRaw=f;const now=clock();convergenceTrace.push({now,frame:f});
    try{const fact=check(f),state=limit.observe({frame:f,fact,planned:v.countable},now);if(state.ready){qualification=state;frames=state.frames;facts=state.facts;break;}}
    catch(e){limit.invalidate(now);lastRefusal=String(e.message);}
    await page.waitForTimeout(150);
   }
   if(!qualification){await writeFile(file('source-exterior-adaptive-failure-'+i+'.json'),JSON.stringify({label:v.label,lastRaw,lastRefusal,convergenceStart,convergenceTrace},null,2)+'\n',{flag:'wx'});throw Error('No converged stable actual owner subset '+v.label);}
   const before=frames.at(-1),imageName='source-exterior-'+i+'.png',canvas=await page.evaluate(()=>{const c=document.querySelector('#scene');return{width:c.width,height:c.height,preset:document.querySelector('#renderPreset').value};});assert.deepEqual(canvas,{width:plan.canvas.width,height:plan.canvas.height,preset:'balanced'});
   const image=await page.locator('#scene').screenshot({path:file(imageName)});assert(image.length>1000&&Buffer.from(image).subarray(0,8).toString('hex')==='89504e470d0a1a0a');await auditSeat(v,'after');
   let after;for(const until=clock()+5000;clock()<until;await page.waitForTimeout(100)){after=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());if(after?.frame>before.frame)break;}assert(after?.frame>before.frame);
   const post=check(after),stable=facts[0].covered.filter(k=>facts.every(q=>q.covered.includes(k))&&post.covered.includes(k));assert(stable.length);
   const faults=await page.evaluate(()=>window.__mythwroughtTest.gpuUploadFaults());assert.deepEqual(faults,[]);
   captured.push({label:v.label,seat:v.seat,target:v.target,priorFrame,frame:before,actualUnionFrames:frames,broadFrames:frames,convergence:{start:convergenceStart,trace:convergenceTrace,reason:qualification.reason,steadyMs:qualification.steadyMs,sourceReady:qualification.sourceReady,globalResident:qualification.globalResident,globalPending:qualification.globalPending},postFrame:after,stableCovered:stable,missingFromCapture:plan.owners.filter(k=>!stable.includes(k)),faults,imageName,imageSha256:sha(image),ready:true,canvas:{width:canvas.width,height:canvas.height}});
  }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
 }
 const covered=[...new Set(captured.flatMap(c=>c.stableCovered))].sort(),uncovered=plan.owners.filter(k=>!covered.includes(k));const visualUnion={ok:uncovered.length===0,owners:plan.owners,covered,uncovered,captured};
 const receipt={schema:'mythwrought.b1-adaptive-actual-union-candidate.v1',...identity,adaptivePolicy:plan.adaptivePolicy,installed:true,verified:false,jobReady:false,admitted:false,candidateOnly:true,visualOnly:true,engine,offlineRecoveryVerified:false,workdayReplayed:false,saveInvoked:false,tradeInvoked:false,visualUnion,imageReviewPending:true,wallSeconds:(clock()-started)/1000};
 const raw=JSON.stringify(receipt,null,2)+'\n';await writeFile(file('source-visual-report.json'),raw,{flag:'wx'});assert(visualUnion.ok&&!uncovered.length,'Actual adaptive union incomplete: '+uncovered.join(' '));return{receipt,sha256:sha(raw)};
}


