import assert from 'node:assert/strict';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {qualifyVisualViews,sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {projectSourceEnvelopeBounds,requireFullSourceEnvelope} from './source-composition-screen.mjs';
import {checkWorkerDay,sha} from './shop-cohort-roles.mjs';
const same=assert.deepStrictEqual;
export const exactForestAspectReceipt='40e60173a62998ae16ea7c072f0f1a72a209bc5470ba721c730712bea0b55b67';
export const exactOriginalForestVerifier='d36a4b846efd1431d49d66eb20239c97d2083a44baf27831c28a0fe882838134';
export function checkObservedAspect(image,frame,planAspect){
 const w=image.readUInt32BE(16),h=image.readUInt32BE(20),a=frame.camera.aspect;
 assert(Number.isFinite(a)&&a>0&&Number.isFinite(planAspect)&&planAspect>0);
 assert(Math.abs(w/h-a)<=1/w+1/h&&Math.abs(w/h-planAspect)<=1/w+1/h,'Camera/PNG projection mismatch');
 return a;
}
export function checkOriginalForestForgeCapture(scene,c,image){
 const {checked:{rows,plan,owners}}=scene;
 assert.equal(c.sustained?.length,4);let last=c.priorFrame;
 for(const frame of c.sustained){
   const w=visualFrameHandoff(rows,frame,{target:c.target,priorFrame:c.priorFrame});
   assert(frame.frame>last&&w.ready);same(w.expected,owners);same(w.offscreen,[]);
   checkObservedAspect(image,frame,plan.aspect);
   requireFullSourceEnvelope({compositionEnvelope:projectSourceEnvelopeBounds(rows,frame.camera)});
   last=frame.frame;
 }
 same(c.sustained.at(-1),c.frame);
}
export async function verifyForestSharedSupplement({n,p,r,roles,open}){
 assert.equal(p.reportSha256,exactForestAspectReceipt,'Historical projection correction outside exact report');
 const raw=JSON.parse(await open(p.supplementalVisualSha256));
 same([raw.schema,raw.ok,raw.visualOnly,raw.workdayReplayed,raw.tradeInvoked,raw.saveInvoked,raw.sourceReportSha256,raw.origin,raw.scope,raw.expected],
 ['mythwrought.forest-shared-b-supplemental-visual.v1',true,true,false,false,false,p.reportSha256,r.custody.origin,n.scope,n.expected]);
 same(raw.before,raw.after);same(raw.before.owners,r.coldOwners);assert.equal(sha(raw.before.ledger),r.ledgerSha256);
 const strict=JSON.parse(await open(p.supplementalStrictComplementSha256));
 same([strict.schema,strict.ok,strict.visualOnly,strict.workdayReplayed,strict.tradeInvoked,strict.saveInvoked,strict.sourceReportSha256,strict.origin,strict.scope,strict.expected],['mythwrought.forest-shared-b-strict-complement.v1',true,true,false,false,false,p.reportSha256,r.custody.origin,n.scope,n.expected]);
 same(strict.before,strict.after);same(strict.before,raw.before);same(strict.retainedColdMovement,raw.retainedColdMovement);assert.equal(strict.roles.length,1);same(strict.roles[0].plot,n.plots[1]);
 assert.equal(raw.roles.length,2);assert.equal(raw.retainedColdMovement.length,2);
 const perRole=[],all=new Set();
 const direct=JSON.parse(await open(p.supplementalDirectReviewSha256));
 same([direct.sourceReportSha256,direct.supplementalVisualSha256,direct.supplementalStrictComplementSha256,direct.accepted],[p.reportSha256,p.supplementalVisualSha256,p.supplementalStrictComplementSha256,true]);assert.equal(direct.members.length,2);
 for(let i=0;i<2;i++){
   const role=roles[i],prior=r.roles[i],row=raw.roles[i],v=JSON.parse(await open(row.visualReportSha256));
   same(row.plot,n.plots[i]);same(v.plot,row.plot);same([v.scope,v.manifestSha256,v.pairSha256,v.nativeReportSha256],[n.scope,p.manifestSha256,n.pairSha256,p.nativeSha256]);
   same([v.installed,v.candidateOnly,v.verified,v.jobReady,v.admitted,v.visualOnly,v.workdayReplayed,v.tradeInvoked,v.saveInvoked],[true,true,false,false,false,true,false,false,false]);
   const retained=raw.retainedColdMovement[i],key=Object.keys(raw.before.days).find(k=>k.endsWith(role.identity.workdayKey)),day=raw.before.days[key],saved=await open(prior.workdaySha256);
   same([retained.id,retained.previousSavedSha256,retained.retainedSha256,retained.coldActorId,retained.completedCycles],
     [role.identity.workerId,prior.workdaySha256,sha(day),prior.cold.worker.actor.id,prior.cold.worker.completedCycles]);
   assert.equal(checkWorkerDay(day,role,n.placement),retained.completedCycles);assert.equal(checkWorkerDay(saved,role,n.placement),retained.completedCycles);
   same(JSON.parse(JSON.parse(day).payload).movement.position,prior.cold.worker.actor.position);
   const rows=role.rows??role.blueprint.voxels.map(x=>({at:role.at([x.x,x.y,x.z])})),owners=sourceOwnerKeys(rows),views=v.visualUnion.captured,images=[];
   same(row.plan.owners,owners);assert.equal(row.plan.views.length,2);assert.equal(views.length,2);assert.equal(row.envelopes.length,2);
   for(const [j,c] of views.entries()){
     const image=await open(c.imageSha256),expected=row.plan.views[j];assert(image.subarray(0,8).toString('hex')==='89504e470d0a1a0a');
     same([c.seat,c.target,c.label,c.faults],[expected.seat,expected.target,expected.label,[]]);assert(c.ready);
     assert.equal(checkObservedAspect(image,c.frame,row.plan.aspect),row.plan.aspect);
     const witness=visualFrameHandoff(rows,c.frame,{target:c.target,priorFrame:c.priorFrame});same(c.witness,witness);
     assert(witness.legal&&witness.aimed&&witness.fresh&&witness.healthy&&witness.expected.length&&!witness.missing.length&&!witness.pending.length&&!witness.notDrawn.length);
     const compositionEnvelope=projectSourceEnvelopeBounds(rows,c.frame.camera);requireFullSourceEnvelope({compositionEnvelope});
     same(row.envelopes[j],{imageSha256:c.imageSha256,compositionEnvelope});
     assert(!all.has(c.imageSha256));all.add(c.imageSha256);
     if(i===0||j===0){assert(witness.ready&&!witness.ineligible.length,'Approved broad requires every source render owner');same(witness.expected,owners);images.push(c.imageSha256);}
     else assert(!witness.ready&&witness.ineligible.length>0,'Original rejected complement must stay unapproved');
   }
   const recomputed=qualifyVisualViews(rows,views.map(c=>({...c,review:{accepted:true}})),{coverageMode:'complete-union'});
   const {captured,...union}=v.visualUnion;same(recomputed,union);assert(recomputed.ok&&!recomputed.uncovered.length);
   if(i===1){
     const extra=strict.roles[0],receipt=JSON.parse(await open(extra.visualReportSha256));
     same([receipt.scope,receipt.plot,receipt.manifestSha256,receipt.pairSha256,receipt.nativeReportSha256],[n.scope,row.plot,p.manifestSha256,n.pairSha256,p.nativeSha256]);
     same([receipt.installed,receipt.candidateOnly,receipt.verified,receipt.jobReady,receipt.admitted,receipt.visualOnly,receipt.workdayReplayed,receipt.tradeInvoked,receipt.saveInvoked],[true,true,false,false,false,true,false,false,false]);
     assert.equal(extra.plan.views.length,1);assert.equal(receipt.visualUnion.captured.length,1);const [c]=receipt.visualUnion.captured,[view]=extra.plan.views,img=await open(c.imageSha256);
     same([c.seat,c.target,c.label,c.faults],[view.seat,view.target,view.label,[]]);assert(c.ready);assert.equal(checkObservedAspect(img,c.frame,extra.plan.aspect),extra.plan.aspect);
     const witness=visualFrameHandoff(rows,c.frame,{target:c.target,priorFrame:c.priorFrame});same(c.witness,witness);assert(witness.ready&&!witness.ineligible.length);same(witness.expected,owners);same(receipt.visualUnion.uncovered,[]);
     const compositionEnvelope=projectSourceEnvelopeBounds(rows,c.frame.camera);requireFullSourceEnvelope({compositionEnvelope});same(extra.envelopes,[{imageSha256:c.imageSha256,compositionEnvelope}]);assert(!all.has(c.imageSha256));all.add(c.imageSha256);images.push(c.imageSha256);
   }
   same([direct.members[i].canonicalId,direct.members[i].sourceVersion,direct.members[i].images,direct.members[i].accepted],[role.identity.canonicalId,role.identity.sourceVersion,images,true]);
   perRole.push([row.visualReportSha256,...(i===1?[strict.roles[0].visualReportSha256]:[]),...images]);
 }
 return perRole;
}