import assert from 'node:assert/strict';
import {restoreShopWholePreview} from './civ-shop-whole-preview-restore.mjs';
import {createHash} from 'node:crypto';
import {visualFrameHandoff} from './civ-prestige-visual-handoff.mjs';
import {sourceOwnerKeys,qualifyVisualViews} from './civ-prestige-visual-views.mjs';
import {visualProgressWindow} from './civ-prestige-visual-progress.mjs';
import {projectSourceEnvelopeBounds,fullSourceEnvelope} from '../../tools/civilization/source-composition-screen.mjs';
import {atomicProof} from './civ-bank-atomic-proof.mjs';
import {beginBankWitness} from './civ-bank-witness-baseline.mjs';
import{beginInstitutionOfflinePreview}from'./civ-institution-offline-manifest.mjs';
import {measureOwnedCanvas,verifyCapturedCanvasRaster,verifyCaptureWitness} from './civ-owned-canvas-raster.mjs';
import {awaitOwnedCanvasLayout} from './civ-shop-owned-canvas-readiness.mjs';
import {shopWarmFrameReady} from '../../tools/civilization/shop-warm-exterior-plan.mjs';
export const sha=b=>createHash('sha256').update(b).digest('hex');
export function shopVisualRows(original,plot){assert(original.id===plot.canonicalId&&plot.turns===0);return original.voxels.map(v=>({at:[v.x+plot.origin[0],v.y+plot.origin[1],v.z+plot.origin[2]],role:v.kind,asset:v.material}));}
export function checkShopWholeVisualPlan(plan,rows,{plot,manifestSha256,pairSha256,nativeSha256}){
 assert.deepEqual([plan.plot,plan.manifestSha256,plan.pairSha256,plan.nativeSha256,plan.rowsSha256,plan.viewport,plan.owners],[plot,manifestSha256,pairSha256,nativeSha256,sha(JSON.stringify(rows)),{width:1252,height:595},sourceOwnerKeys(rows)]);
 assert(plan.ready&&plan.uncovered.length===0&&plan.views.length>=2&&plan.views.length<=6&&plan.views.slice(0,2).every(v=>!v.kind));return plan;
}
export async function captureShopWholeExterior(page,health,plan,rows,{phase,file,writeFile,previewRequest,context,manifestGate,previewPreload}){
 const captures=[],healths=[];const sample=async()=>{const h=await health.evaluate(h=>h.readiness());assert.equal(h.state,'ready');assert.equal(h.measured?.authority,'canonical');assert.equal(h.measured.health,100);assert.equal(h.firstHealth,100);assert.equal(h.lease,true);assert(!h.incident&&!h.readinessFault);healths.push(h);return h;};
 const layout=await awaitOwnedCanvasLayout(page,plan.viewport,{record:doc=>atomicProof(file(phase+'-owned-canvas-layout.json'),doc)});
 let preceding=0;
 for(const [i,v] of plan.views.entries()){
  assert(!v.kind,'Only two exact broad views allowed in whole-source correction');
  await sample();let previewOpened=false,manifestRead,witnessStarted=false;
  try{
   await page.evaluate(({seat,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...seat);t.aimAt(...target.map(n=>n-.5));},v);
   const whole=!v.kind; if(whole){await page.waitForFunction(seat=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return p.onGround&&!p.creative&&t.flightInfo().resident&&Math.hypot(p.x-seat[0]-.5,p.z-seat[2]-.5)<.025&&Math.abs(p.feet-seat[1])<.025;},v.seat,{timeout:15000});await sample();assert.equal(await page.evaluate(()=>navigator.onLine),false);const opened=await beginInstitutionOfflinePreview(page,{...previewRequest,seat:v.seat},previewPreload);previewOpened=true;manifestRead={...previewPreload.network,cacheRead:opened.proof,networkReadOccurredAtPrebootOnly:true};assert.deepEqual(opened.result.sourceOwners,plan.owners);}
   const began=Date.now(),warming=[];let resident=false;
   try{
     while(Date.now()-began<95000){
       const state=await page.evaluate(()=>{const t=window.__mythwroughtTest,b=t.wholeSourcePreviewStatus(),s=t.snapshot();return {b,chunks:s.chunks,pending:s.pending,pose:t.m5ObservedPose(),faults:t.gpuUploadFaults()};});
       const h=await sample(),b=state.b;
       warming.push({ms:Date.now()-began,health:h,...state});
       assert(b.active&&!b.failure&&!state.faults.length&&state.pose.onGround&&!state.pose.creative&&state.pose.seed===plan.scope.seed);
       if(b.budgetVerified&&b.measured&&b.stagedBytes===0&&b.residentOwners===b.allowed.length&&!state.pending.length&&b.allowed.every(k=>state.chunks.includes(k))){resident=true;break;}
       await page.waitForTimeout(180);
     }
   }finally{await atomicProof(file(phase+'-preload-'+i+'.json'),{warming,resident,visualCredit:false});}
   assert(resident,'Full selection never resident before fresh witness');
   const priorFrame=await beginBankWitness(page,preceding);witnessStarted=true;
   const window=visualProgressWindow(Date.now());let sustained=[],budgets=[],last=-1,lastWitness,lastBudget;
   const judge=f=>{const w=visualFrameHandoff(rows,f,{target:v.target,priorFrame}),p=f.pose;
    const centered=Math.hypot(p.x-v.seat[0]-.5,p.z-v.seat[2]-.5)<.025&&Math.abs(p.feet-v.seat[1])<.025;
    const composed=v.kind||fullSourceEnvelope(projectSourceEnvelopeBounds(rows,f.camera));
    return {w,ok:(whole?w.ready&&JSON.stringify(w.expected)===JSON.stringify(plan.owners)&&!w.ineligible.length:shopWarmFrameReady(w,'complete-union'))&&centered&&f.camera.aspect===plan.aspect&&composed&&!w.offscreen.length&&v.countable.every(k=>w.expected.includes(k))&&(v.targetOwners??[]).every(k=>w.expected.includes(k)&&f.drawn.includes(k))};};
   while(Date.now()<window.deadline){const batch=await page.evaluate(async()=>{const out=[];let last=-1;for(let i=0;i<12;i++){await new Promise(requestAnimationFrame);const f=window.__mythwroughtTest.civVisualWitnessFrame();if(f&&f.frame!==last){last=f.frame;out.push({f,budget:window.__mythwroughtTest.wholeSourcePreviewStatus()});}}return {frames:out,budget:window.__mythwroughtTest.wholeSourcePreviewStatus()};});if(whole){lastBudget=batch.budget;assert(lastBudget.active,'Whole preview ended: '+JSON.stringify(lastBudget));}for(const {f,budget} of batch.frames){lastBudget=budget;if(f.frame===last)continue;if(sustained.length&&f.frame!==sustained.at(-1).frame+1){sustained=[];budgets=[];}last=f.frame;const {w,ok}=judge(f);lastWitness=w;if(ok&&(!whole||lastBudget.active&&lastBudget.measured&&lastBudget.budgetVerified&&lastBudget.stagedBytes===0&&lastBudget.residentOwners>=plan.owners.length&&lastBudget.residentBytes<=lastBudget.residentByteLimit&&lastBudget.peakBytes<=lastBudget.residentByteLimit&&JSON.stringify(lastBudget.sourceOwners)===JSON.stringify(plan.owners))){sustained.push(f);budgets.push(lastBudget);if(sustained.length===4)break;}else {sustained=[];budgets=[];}window.observe(w,Date.now());}if(sustained.length===4)break;}
   assert.equal(sustained.length,4,'Strict actual camera frame refused '+v.label+' '+JSON.stringify(lastWitness));const before=await sample();
   const name=phase+'-source-exterior-'+i+'.png',locator=page.locator('#scene'),beforeLocator=await locator.boundingBox(),beforeCanvas=await page.evaluate(measureOwnedCanvas);assert(judge(beforeCanvas.witness).ok,'Pre-image strict source changed');const bytes=await locator.screenshot({scale:'css',path:file(name),timeout:10000});assert(bytes.length>1000&&bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a');const afterCanvas=await page.evaluate(measureOwnedCanvas),afterLocator=await locator.boundingBox(),raster=verifyCapturedCanvasRaster(bytes,beforeCanvas,afterCanvas,beforeLocator,afterLocator,plan.viewport);verifyCaptureWitness({before:beforeCanvas.witness,after:afterCanvas.witness,last:sustained.at(-1),priorFrame,plannedDrawing:plan.viewport,countable:plan.owners,seat:v.seat,frameValid:f=>{const result=judge(f);assert(result.ok);return result.w;}});
   assert.equal(await page.evaluate(()=>navigator.onLine),false);const post=afterCanvas.witness;assert(post.frame>=sustained.at(-1).frame&&judge(post).ok,'Post-image camera or renderer changed');const after=await sample();let preview;if(whole){const afterBudget=await page.evaluate(()=>window.__mythwroughtTest.wholeSourcePreviewStatus());assert(afterBudget.active&&afterBudget.stagedBytes===0&&afterBudget.peakBytes<=afterBudget.residentByteLimit&&afterBudget.measured&&afterBudget.budgetVerified&&afterBudget.residentOwners>=plan.owners.length&&afterBudget.residentBytes<=afterBudget.residentByteLimit);assert.deepEqual(afterBudget.sourceOwners,plan.owners);preview={verifiedWholeSource:true,budget:lastBudget,afterBudget,manifestRead,offlineBeforeImage:true};}preceding=post.frame;captures.push({...v,label:v.label,priorFrame,sustained,budgets,frame:sustained.at(-1),witness:lastWitness,postFrame:post,before,after,raster,beforeCanvas,afterCanvas,beforeLocator,afterLocator,imageName:name,imageSha256:sha(bytes),...(preview&&{preview})});
   const complete={schema:'mythwrought.shop-whole-single-exterior.v1',phase,index:i,planSha256:sha(JSON.stringify(plan)),sourceVersion:plan.plot.sourceVersion,plot:plan.plot,manifestSha256:plan.manifestSha256,pairSha256:plan.pairSha256,nativeSha256:plan.nativeSha256,owners:plan.owners,capture:captures.at(-1),imageReviewPending:true,verified:false,admitted:false};await atomicProof(file(phase+'-source-exterior-'+i+'.json'),complete);
  }finally{try{if(previewOpened){const restored=await restoreShopWholePreview({end:()=>page.evaluate(()=>{const t=window.__mythwroughtTest;const before={status:t.wholeSourcePreviewStatus(),frame:t.civVisualWitnessFrame(),faults:t.gpuUploadFaults()};t.endWholeSourcePreview();return before;}),sample:()=>page.evaluate(()=>{const t=window.__mythwroughtTest;return {status:t.wholeSourcePreviewStatus(),frame:t.civVisualWitnessFrame(),faults:t.gpuUploadFaults()};}),record:doc=>atomicProof(file(phase+'-source-exterior-'+i+'-restore.json'),doc)});if(captures.at(-1)?.label===v.label)captures.at(-1).restored=restored;}}finally{if(witnessStarted)await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}}
 }
 const union=qualifyVisualViews(rows,captures.map(v=>({...v,review:{accepted:true}})),{coverageMode:'complete-union'});assert(union.ok&&union.uncovered.length===0);const receipt={schema:'mythwrought.shop-whole-exterior-supplement.v1',phase,planSha256:sha(JSON.stringify(plan)),owners:union.owners,covered:union.covered,uncovered:[],captured:captures,optionalTargetedSkipped:plan.views.length-captures.length,healths,imageReviewPending:true,verified:false,admitted:false};
 await atomicProof(file(phase+'-source-visual-report.json'),receipt);return receipt;
}
