import {verifyReviewedSegments} from './st1269-verify.mjs';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [site,out,...acceptedImageDigests]=process.argv.slice(2),eq=assert.deepEqual;
const sha=b=>createHash('sha256').update(b).digest('hex'),pin=p=>sha(read(p)),json=p=>JSON.parse(read(p)),hash=x=>sha(JSON.stringify(x));
assert(['A','B'].includes(site));
const plan=json('st1269-'+site+'-plan.json'),bind=json('st1269-'+site+'-bind.json'),owner=json('st1269-owner-'+site+'.json'),v=json(join(out,'visual-only.json')),r=json(join(out,'retained.json'));
eq([owner.exactSelfOnly,owner.distinctColumns,owner.queueRevision,owner.pavers.length],[true,site==='A'?15:60,1269,site==='A'?3:2]);
eq([hash(plan),v.planHash,pin('st1269-owner-'+site+'.json'),pin('st1269-shell/nonblock-stage-assets.json')],[bind.privatePlanSha256,bind.originalPlanSha256,bind.ownerReviewSha256,bind.manifestSha256]);
eq([v.runnerSha256,v.pairSha256,v.nativeSha256,v.rowsSha256,v.owners],[pin('st1269-visual.mjs'),owner.pairSha256,owner.nativeSha256,plan.rowsSha256,plan.owners]);
eq(v.captured.map(s=>s.imageSha256),acceptedImageDigests);
eq(v.occupancy,v.finalOccupancy);eq([v.occupancy.count,v.occupancy.roof,v.occupancy.ok],[14508,3856,true]);
assert(!r.failure&&!v.failure);eq(v.loads.length,4);assert(v.loads.every(l=>l.throughFrameMs<=l.budgetMs&&l.budgetMs<=30000));
eq(r.before,r.after);eq(r.workdayWrites,[]);eq(r.errors,[]);
for(const part of ['ledger','workday','banks'])eq(pin(join(out,'before-'+part+'.json')),pin(join(out,'after-'+part+'.json')));
const proof=verifyReviewedSegments({site,out,plan,acceptedImageDigests});eq([proof.ok,proof.covered.length,proof.uncovered,proof.wholeShellCredit],[true,56,[],false]);
const result={schema:'mythwrought.lane08.stoneharrow.segment-review.v1',site,head:bind.head,queue:1269,scope:bind.scope,...bind.identity,
 sourceCells:v.occupancy.count,privatePlanSha256:hash(plan),currentOwnerSha256:bind.ownerReviewSha256,rawCaptureSha256:pin(join(out,'visual-only.json')),retainedSha256:pin(join(out,'retained.json')),
 checks:'Individual raw PNG inspection and stock verifyHugeShellActual on the private manifest plan',segments:v.captured.map(s=>({label:s.label,seat:s.seat,target:s.target,stableFrames:s.sustained.map(f=>f.frame),post:s.postFrame.frame,health:s.samples.map(d=>d.mob.health),counted:s.witness.expected.length,file:s.imageName,sha256:s.imageSha256})),proof,visualOnly:true,priorRoleReplayed:false,saveInvoked:false,bankLedgerScheduleUnchanged:true,publication:false,rootReviewRequired:true};
write(join(out,'review.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(result.site,proof.ok,proof.covered.length,result.segments.map(v=>v.stableFrames),pin(join(out,'review.json')));
