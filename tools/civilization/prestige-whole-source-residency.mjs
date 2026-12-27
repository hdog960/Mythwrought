/** Static qualification-only diagnostic. This module issues no renderer capability,
 * changes no stock budgets, and does not certify an installed image. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {physicalRegionAt,physicalBodyRegions} from '../../src/world-height.mjs';
import {UPPER_GPU_OWNERS,SURFACE_CONSTRUCTION_GPU_OWNERS,UPPER_SECTION_BYTES} from '../../src/world-height-budget.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {assertShopTypedForegroundFrame} from './shop-warm-exterior-plan.mjs';
const digest=/^[0-9a-f]{64}$/,hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const sorted=v=>[...new Set(v)].sort();
const eq=assert.deepEqual;
export function planWholeSourceResidency({rows,plan,view,frame,scope,plot,qualification,manifestSha256,pairSha256,nativeSha256,sourceVersion,priorFrame}){
 assert(rows.length&&rows.every(r=>r.at.length===3&&r.at.every(Number.isSafeInteger))&&new Set(rows.map(r=>r.at.join())).size===rows.length);
 assert([manifestSha256,pairSha256,nativeSha256,sourceVersion].every(x=>digest.test(x)));eq([plan.scope,plan.plot,plan.manifestSha256,plan.pairSha256,plan.nativeReportSha256],[scope,plot,manifestSha256,pairSha256,nativeSha256]);eq(plot.sourceVersion,sourceVersion);
 eq(plan.foregroundProof.rowsSha256,hash(rows.map(r=>({at:r.at}))));
 assert(!view.kind&&plan.views.some(v=>JSON.stringify(v)===JSON.stringify(view)));
 assert(qualification.active===true&&qualification.naturalBirthAllowed===false&&qualification.site===scope.site&&qualification.seed===scope.seed&&digest.test(qualification.placementSha256)&&digest.test(qualification.pavedStageSha256));
 const regions=new Map(rows.map(r=>{const k=physicalRegionAt(...r.at);assert(k);return[k.key,k];})),owners=sorted(regions.keys());eq(owners,plan.owners);
 const w=visualFrameHandoff(rows,frame,{target:view.target,priorFrame});
 assert(w.legal&&w.aimed&&w.fresh&&w.healthy&&w.expected.length&&frame.pose.onGround&&!frame.pose.creative);
 const envelope=assertShopTypedForegroundFrame(plan,rows,view,frame,plan.viewport);
 assert(envelope.corners===8*rows.length&&envelope.behind===0);
 eq(sorted([...w.expected,...w.ineligible,...w.offscreen]),owners);
 // A whole photograph demands *every* source owner in frame. A segmented/targeted
 // composition is never promoted or relabeled by this planner.
 assert(w.offscreen.length===0,'Whole source not projected');
 const body=physicalBodyRegions({x:frame.pose.x,feet:frame.pose.feet,z:frame.pose.z});assert(body&&body.length);
 const exactUnion=sorted([...frame.wanted,...owners,...body.map(r=>r.key)]);
 const upper=exactUnion.filter(k=>k.startsWith('sky:')),sourceUpper=[...regions.values()].filter(r=>r.kind==='upper');
 const selectedSource=owners.filter(k=>frame.wanted.includes(k)),missingSelection=owners.filter(k=>!frame.wanted.includes(k));
 const radius=Math.max(...[...regions.values()].map(r=>Math.max(Math.abs(r.cx-Math.floor(frame.pose.x/16)),Math.abs(r.cz-Math.floor(frame.pose.z/16)))));
 const hardLimit=owners.length>25||sourceUpper.length>SURFACE_CONSTRUCTION_GPU_OWNERS||radius>2;
 const reason=hardLimit?'stock-owner-cap-or-radius-impossible':missingSelection.length?'stock-selection-incomplete':'stock-selection-complete';
 return {schema:'mythwrought.whole-source-residency-preflight.v1',candidateOnly:true,grantsRendererAuthority:false,installed:false,visualAccepted:false,reason,scope,plot,manifestSha256,pairSha256,nativeSha256,sourceVersion,qualification,exactSeat:view.seat,target:view.target,viewport:plan.viewport,sourceOwnerCount:owners.length,sourceUpperCount:sourceUpper.length,sourceRowsSha256:hash(rows.map(r=>({at:r.at}))),owners,stock:{maxTotalOwners:25,maxNormalUpper:UPPER_GPU_OWNERS,maxSurfaceUpper:SURFACE_CONSTRUCTION_GPU_OWNERS,maxHorizontalRadius:2,wanted:sorted(frame.wanted),selectedSource,missingSelection,ineligible:w.ineligible,notDrawn:w.notDrawn,missing:w.missing,pending:w.pending},requiredPreview:{exactUnion,body:body.map(r=>r.key),newOwners:exactUnion.filter(k=>!frame.wanted.includes(k)),minimumTotalOwners:exactUnion.length,minimumUpperOwners:upper.length,minimumSourceRadius:radius,stockPerUpperSectionBytes:UPPER_SECTION_BYTES,upperBaseByteCeilingIfExplicitlyAuthorized:upper.length*UPPER_SECTION_BYTES,requiresSeparateMeasuredBudgetApproval:hardLimit},envelope};
}
/** Independent post-capture predicate: actual runtime scope, measured budget/readbacks
 * and all exact source sections must survive four consecutive renderer frames.
 * No fabricated frame or allowance is created here. */
export function checkWholeSourceFrames({rows,plan,view,frames,priorFrame,qualification,evidence}){
 if(!Array.isArray(frames)||frames.length<4||frames.length>12)return {ok:false,reason:'four-consecutive-frames-required'};
 const expected=sorted(rows.map(r=>physicalRegionAt(...r.at)?.key));if(expected.some(x=>!x))return {ok:false,reason:'source-owner-invalid'};
 if(evidence?.active!==true||evidence?.sourceVersion!==plan.plot.sourceVersion||JSON.stringify(evidence.sourceOwners)!==JSON.stringify(expected)||!Number.isSafeInteger(evidence.residentOwners)||evidence.residentOwners<expected.length||evidence?.measured!==true||evidence?.budgetVerified!==true||!Number.isSafeInteger(evidence.residentBytes)||evidence.residentBytes<0||!Number.isSafeInteger(evidence.residentByteLimit)||evidence.residentBytes>evidence.residentByteLimit||evidence.scope?.site!==plan.scope.site||evidence.pairSha256!==plan.pairSha256||evidence.manifestSha256!==plan.manifestSha256||qualification?.active!==true||qualification.site!==plan.scope.site||qualification.seed!==plan.scope.seed)return {ok:false,reason:'actual-scoped-budget-witness-required'};
 let prev=priorFrame,index=0;for(const f of frames){if(f.frame<=prev||index++>0&&f.frame!==prev+1)return {ok:false,reason:'nonconsecutive-frame-order'};prev=f.frame;
  const witness=visualFrameHandoff(rows,f,{target:view.target,priorFrame});if(!witness.ready||JSON.stringify(witness.expected)!==JSON.stringify(expected)||witness.ineligible.length||witness.offscreen.length)return {ok:false,reason:'whole-source-not-drawn',frame:f.frame,witness};
  try{assertShopTypedForegroundFrame(plan,rows,view,f,plan.viewport);}catch{return {ok:false,reason:'whole-source-composition-refused',frame:f.frame};}
 }
 return {ok:true,reason:'actual-full-owner-frames-ready-for-direct-review',owners:expected,frames:frames.map(f=>f.frame),visualAccepted:false};
}
