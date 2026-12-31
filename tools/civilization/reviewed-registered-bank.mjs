import assert from 'node:assert/strict';import{createHash}from'node:crypto';
import{verifyMountainBankNormalSite}from './reviewed-mountainbank01-normal-visual.mjs';
import{ledgerSource}from '../../src/civilization/ordinary-ledger-clerk.mjs';
import{verifyLedgerJobArtifacts}from './reviewed-ledger-job.mjs';
import{sourceOwnerKeys}from '../../tests/helpers/civ-prestige-visual-views.mjs';
import{visualFrameHandoff}from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import{projectSourceEnvelopeBounds,fullSourceEnvelope}from './source-composition-screen.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v)),eq=assert.deepEqual,clean=v=>JSON.parse(JSON.stringify(v));
export const isReviewedRegisteredBank=entry=>entry?.canonicalId?.startsWith('r2:bank:')&&ledgerSource({...entry,turns:0})?.category==='bank';
function bankHealth(h,seed){eq([h.state,h.measured?.health,h.measured?.authority,h.firstHealth,h.lease,h.customer?.seed,h.customer?.onGround,h.customer?.creative,h.incident,h.readinessFault],['ready',100,'canonical',100,true,seed,true,false,undefined,undefined]);assert(Number.isFinite(h.measured.elapsed)&&h.measured.elapsed>=0);}
export async function verifyBankWholeVisual({original,plot,scope,pairPin,nativePin,role,a,readArtifact}){
 const pins=[];const read=async p=>{assert.match(p??'',/^[0-9a-f]{64}$/);const b=Buffer.from(await readArtifact(p));eq(sha(b),p);pins.push(p);return b;},j=async p=>JSON.parse(await read(p));
 const [v,plan,visualRole,manifest,review]=await Promise.all([j(a.visual),j(a.camera),j(a.visualSession),j(a.visualManifest),j(a.directReview)]);
 eq([plan.plot,plan.manifestSha256,plan.pairSha256,plan.nativeSha256],[plot,a.visualManifest,pairPin,nativePin]);assert(manifest.assets['./src/civilization/prestige-whole-source-preview.mjs']&&manifest.assets['./src/main.mjs']&&manifest.assets['./src/civilization/ordinary-ledger-clerk.mjs']);
 assert(plan.ready&&!plan.uncovered.length&&plan.views.slice(0,2).every(q=>!q.kind));
 const rows=original.voxels.map(v=>({at:[v.x+plot.origin[0],v.y+plot.origin[1],v.z+plot.origin[2]],role:v.kind,asset:v.material})),owners=sourceOwnerKeys(rows);eq([plan.rowsSha256,plan.owners,plan.viewport],[hash(rows),owners,{width:960,height:540}]);assert(owners.length>0);
 eq([v.schema,v.planSha256,v.owners,v.covered,v.uncovered,v.imageReviewPending,v.verified,v.admitted],['mythwrought.bank-strict-exterior-supplement.v1',hash(plan),owners,owners,[],true,false,false]);eq([v.captured.length,a.atomic.length],[2,2]);
 if(a.visualSession===a.roleFiles['actual-job-report.json']){eq(visualRole,role);eq(visualRole.strictWarm,v);}else{
  eq([visualRole.visualOnly,visualRole.priorRoleReplayed,visualRole.priorSaveReplayed,visualRole.saveInvoked,visualRole.originClosed,visualRole.errors],[true,false,false,false,'ECONNREFUSED',[]]);eq(visualRole.geometryBefore,visualRole.geometryAfter);eq(visualRole.geometryBefore,role.before);eq(visualRole.strictWarm,v);
 }
 eq([visualRole.scope,visualRole.plot,visualRole.manifestSha256,visualRole.pairSha256,visualRole.nativeReportSha256],[scope,plot,a.visualManifest,pairPin,nativePin]);
 eq([review.schema,review.sourceVersion,review.site,review.reportSha256,review.composition],['mythwrought.direct-whole-visual-review.v1',plot.sourceVersion,scope.site,a.visual,'two-whole-source-views-stock-atmosphere']);eq(review.images,v.captured.map(f=>({name:f.imageName,sha256:f.imageSha256,accepted:true})));
 for(const h of v.healths)bankHealth(h,scope.seed);
 for(const [i,c]of v.captured.entries()){const q=plan.views[i],atomic=await j(a.atomic[i]);eq([atomic.schema,atomic.phase,atomic.index,atomic.planSha256,atomic.sourceVersion,atomic.plot,atomic.manifestSha256,atomic.pairSha256,atomic.nativeSha256,atomic.owners,atomic.capture,atomic.imageReviewPending,atomic.verified,atomic.admitted],['mythwrought.bank-strict-single-exterior.v1',v.phase,i,hash(plan),plot.sourceVersion,plot,a.visualManifest,pairPin,nativePin,owners,c,true,false,false]);
  eq([c.label,c.seat,c.target],[q.label,q.seat,q.target]);assert(!q.kind&&c.sustained.length===4);eq(c.frame,c.sustained.at(-1));const judge=f=>{const x=visualFrameHandoff(rows,f,{target:q.target,priorFrame:c.priorFrame});assert(x.ready&&!x.offscreen.length&&!x.ineligible.length&&f.camera.aspect===plan.aspect&&fullSourceEnvelope(projectSourceEnvelopeBounds(rows,f.camera)));eq(x.expected,owners);const p=f.pose;assert(Math.hypot(p.x-q.seat[0]-.5,p.z-q.seat[2]-.5)<.025&&Math.abs(p.feet-q.seat[1])<.025);return x;};
  for(let n=0;n<c.sustained.length;n++){if(n)eq(c.sustained[n].frame,c.sustained[n-1].frame+1);judge(c.sustained[n]);}eq(clean(judge(c.frame)),c.witness);assert(c.postFrame.frame>=c.frame.frame);judge(c.postFrame);
  const p=c.preview;assert(p.verifiedWholeSource===true&&p.offlineBeforeImage===true);eq([p.manifestRead.reads,p.manifestRead.rejected,p.manifestRead.manifestSha256],[1,[],a.visualManifest]);
  for(const b of [p.budget,p.afterBudget]){eq([b.active,b.measured,b.budgetVerified,b.scope,b.plot,b.sourceOwners,b.pairSha256,b.manifestSha256,b.sourceVersion,b.stagedBytes],[true,true,true,scope,plot,owners,pairPin,a.visualManifest,plot.sourceVersion,0]);assert(b.residentOwners>=owners.length&&b.residentOwners<=b.limits.totalOwners&&b.limits.totalOwners<=64&&b.limits.upperOwners<=24&&b.residentBytes>0&&b.residentBytes<=b.residentByteLimit&&b.residentByteLimit<=64*1024*1024);}
  bankHealth(c.before,scope.seed);bankHealth(c.after,scope.seed);const image=await read(c.imageSha256);assert(image.length>1000&&image.subarray(0,8).toString('hex')==='89504e470d0a1a0a');eq([image.readUInt32BE(16),image.readUInt32BE(20)],[960,540]);
 }
 return pins;
}
export async function verifyReviewedRegisteredBank({entry,prefab,sites,readArtifact,expectedPayloadSha256=entry.sourceVersion}){
 assert(isReviewedRegisteredBank(entry)&&entry.role==='clerk'&&sites.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2);
 const all=[];const read=async p=>{assert.match(p??'',/^[a-f0-9]{64}$/);const b=Buffer.from(await readArtifact(p));eq(sha(b),p);all.push(p);return b;},j=async p=>JSON.parse(await read(p));
 eq(prefab.evidence.authoredRole.artifactSha256,expectedPayloadSha256);const original=await j(expectedPayloadSha256),basis=await j(prefab.evidence.structure.artifactSha256);assert(original.id===entry.canonicalId&&basis.siteArtifacts.length===2);
 for(const {scope:s,evidence:e}of sites){const a=basis.siteArtifacts.find(x=>x.site===s.site),scope={site:s.site,seed:s.seed,generator:s.generator},plot={canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,origin:s.origin,turns:s.turns};assert(a&&s.placementAuthority==='ordinary'&&s.servicePath==='ordinary'&&entry.classes.includes(s.classification)&&s.biome===entry.biome);
  const f=a.roleFiles,pairPin=e.bearing.artifactSha256,actualPin=e.gameplay.artifactSha256;eq([e.road.artifactSha256,e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256,f['native-pair.json'],f['actual-job-report.json'],f['original.json'],f['private-manifest.json']],[pairPin,actualPin,actualPin,pairPin,actualPin,expectedPayloadSha256,s.runtimeDependenciesSha256]);
  const verified=await verifyLedgerJobArtifacts(name=>{assert(Object.hasOwn(f,name),'Missing exact role artifact '+name);return read(f[name]);},{...(a.retainedRoleReceiptSha256&&{retainedRoleReceiptSha256:a.retainedRoleReceiptSha256})});
  eq([verified.id,verified.version,verified.scope,verified.origin,verified.turns,verified.placementContractSha256,verified.placementSha256,verified.pavingSha256,verified.nativePairSha256,verified.reportSha256,verified.manifestSha256],[entry.canonicalId,entry.sourceVersion,scope,s.origin,s.turns,entry.placementContractSha256,s.placementSha256,s.pavingSha256,pairPin,actualPin,s.runtimeDependenciesSha256]);assert(verified.verifiedFunctional&&!verified.admitted);
  const role=await j(actualPin);if(a.normalVisualV1){assert((entry.canonicalId==='r2:bank:mountain:small:01'&&entry.sourceVersion==='47baba4d5d7cbd5440a260c81f69508ec6122adddc29225c7e5c065f1d747483')||(entry.canonicalId==='r2:bank:snow:small:01'&&entry.sourceVersion==='092f4fd511d7a23676b586913da95ae77b18b0f5ae1554225f96bc91126b561f')||(entry.canonicalId==='r2:bank:snow:medium:01'&&entry.sourceVersion==='53820e0a9a6042283b2e88513e1532b7da57e4dc600c226a5c03ad3c91ea4275')||(entry.canonicalId==='r2:bank:temperate:medium:01'&&entry.sourceVersion==='80843803105abe9efd53d7576ec4ee56f742fe7591ab5e8d6b9db34567c165b4'));all.push(...await verifyMountainBankNormalSite({original,plot,scope,pairPin,nativePin:f['native-report.json'],role,a,readArtifact}));}else all.push(...await verifyBankWholeVisual({original,plot,scope,pairPin,nativePin:f['native-report.json'],role,a,readArtifact}));
 }
 return all;
}
