import assert from 'node:assert/strict'; import {createHash} from 'node:crypto';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {verifyInstitutionCaptureFrame} from './prestige-strict-institution-visual.mjs';
import {projectSourceEnvelopeBounds,fullSourceEnvelope} from './source-composition-screen.mjs';
import {verifyCapturedCanvasRaster,verifyCaptureWitness} from '../../tests/helpers/civ-owned-canvas-raster.mjs';
import {inspectShopRestoreSample} from '../../tests/helpers/civ-shop-whole-preview-restore.mjs';
import {observedQualificationHealth} from '../../tests/helpers/civ-institution-health-readiness.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function verifyRetainedInstitutionBroad({read,pins,rows,plan,manifest,priorRole}){
 const get=name=>{const bytes=read(name);assert.equal(sha(bytes),pins[name],'changed retained raw '+name);return bytes;},j=name=>JSON.parse(get(name));
 const r=j('actual-job-report.json'),failed=j('health-ready-seat-2.json'),refusal=j('research-source-refusal-2.json');
 assert.equal(r.verified,false);assert.equal(r.admitted,false);assert(r.error.includes('Observer not genuinely grounded or wrong world'));assert.deepEqual(r.errors,[]);
 assert.deepEqual([r.scope,r.plot,r.pairSha256,r.nativeReportSha256,r.manifestSha256,r.originalRoleReportSha256],[plan.scope,plan.plot,plan.pair,plan.native,manifest,priorRole]);
 assert(r.before&&r.sourceCells?.ok&&!r.sourceCells.failures.length&&r.sourceCells.count===rows.length);assert.deepEqual(r.before.expected,r.expected);
 assert(r.warmBoot.offline&&r.warmBoot.fromServiceWorker&&r.warmBoot.navigatorOnline===false&&r.warmQualification.active);
 assert.equal(failed.ready,false);assert.equal(failed.last.pose.onGround,false);assert.equal(failed.last.mob.health,100);assert.equal(failed.last.pose.seed,plan.scope.seed);assert.equal(r.diagnostic.onGround,true);assert.deepEqual(refusal.seat,plan.views[2].seat);assert.equal(refusal.totalSamples,0);assert.equal(refusal.mode,'interior');
 assert(r.browserCustody.launches.length===1);
 const receipt={scope:plan.scope,pairSha256:plan.pair,manifestSha256:manifest,sourceVersion:plan.plot.sourceVersion},out=[];
 for(let i=0;i<2;i++){const v=plan.views[i],c=j('research-source-broad-'+i+'.json'), bytes=get(c.imageName),restore=j('research-source-restore-'+i+'.json');
  assert.equal(c.imageName,'research-source-broad-'+i+'.png');assert.equal(sha(bytes),c.imageSha256);
  for(const k of ['mode','name','seat','target','requiredVisibleSupport'])assert.deepEqual(c[k],v[k]);
  for(const x of [c.healthBefore,c.healthAfter])assert(observedQualificationHealth(x,plan.scope).ready);
  assert(c.manifestRead.offlineCacheRead&&c.manifestRead.offlineBeforeAndAfter);assert.deepEqual([c.manifestRead.manifestSha256,c.manifestRead.pairSha256,c.manifestRead.site],[manifest,plan.pair,plan.scope.site]);
  const check=(f,budget)=>{const w=visualFrameHandoff(rows,f,{target:v.target,priorFrame:c.priorFrame}),result=verifyInstitutionCaptureFrame({mode:'broad',sourceOwners:plan.sourceOwners,supportOwners:plan.supportOwners,visibleSupport:v.requiredVisibleSupport,frame:f,witness:w,budget,priorFrame:c.priorFrame,seat:v.seat,expectedAspect:1252/595,compositionComplete:fullSourceEnvelope(projectSourceEnvelopeBounds(rows,f.camera)),receipt});return{w,result};};
  assert.equal(c.sustained.length,4);c.sustained.forEach((s,k)=>{if(k)assert.equal(s.f.frame,c.sustained[k-1].f.frame+1);assert.deepEqual(check(s.f,s.budget),{w:s.w,result:s.result});});
  assert.deepEqual(check(c.beforeCanvas.witness,c.beforeBudget),c.preImage);assert.deepEqual(check(c.afterCanvas.witness,c.afterBudget),c.postImage);
  assert.deepEqual(verifyCapturedCanvasRaster(bytes,c.beforeCanvas,c.afterCanvas,c.beforeLocator,c.afterLocator,{width:1252,height:595}),c.raster);
  verifyCaptureWitness({before:c.beforeCanvas.witness,after:c.afterCanvas.witness,last:c.sustained.at(-1).f,priorFrame:c.priorFrame,plannedDrawing:{width:1252,height:595},countable:c.preImage.w.expected,seat:v.seat,frameValid:f=>check(f,f.frame===c.beforeCanvas.witness.frame?c.beforeBudget:c.afterBudget).w});
  assert(restore.passed&&restore.beforeEnd.status.active&&!restore.beforeEnd.status.failure&&restore.beforeEnd.faults.length===0);check(restore.beforeEnd.frame,restore.beforeEnd.status);
  let last=restore.beforeEnd.frame.frame;const fresh=[];for(const sample of restore.attempts){const q=inspectShopRestoreSample(sample,{priorFrame:restore.beforeEnd.frame.frame,lastFrame:last});if(q.fresh){last=q.lastFrame;fresh.push(last);}}
  assert.equal(fresh.length,4);assert.deepEqual(fresh,restore.freshFrames);
  out.push({name:c.imageName,imageSha256:c.imageSha256,frameCount:4,sourceOwners:plan.sourceOwners.length,restoreFrames:fresh});
 }
 return{verifiedAtomicBroad:true,aggregatePriorRunClosed:false,priorFailure:'actual-ground-transient-interior-only',sourceCells:r.sourceCells,before:r.before,views:out,scope:r.scope,plot:r.plot,pair:r.pairSha256,manifest:r.manifestSha256,priorRole,pins};
}
