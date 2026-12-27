import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {checkWholeSourceFrames} from './prestige-whole-source-residency.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),eq=assert.deepEqual;
const reviewedWholeStableSources=Object.freeze({'r1:stable:snow:small:005':{version:'5c635adecb096c991de41478f2f5a1bcd3319ea2cbf11659c7c5649998455745',rows:11145,budget:32*1024*1024,owners:()=>40},'r1:stable:snow:large:001':{version:'2421f87dd25ab7aec72eb7c7068bd14bc15da16200b15f3a55a499225894065f',rows:9029,budget:64*1024*1024,owners:site=>({'civ:surface-v1:-1828312652:25:-17':17,'civ:surface-v1:1518278573:12:8':16})[site]}});
export async function verifyReviewedWholeStableVisual({entry,original,a,s,ident,plot,pairPin,actualPin,role,readArtifact}){
 const id=entry.canonicalId,policy=reviewedWholeStableSources[id],version=policy?.version,count=policy?.owners(s.site),frostrein=id==='r1:stable:snow:large:001'; const x=a.wholePreview;assert(policy&&Number.isSafeInteger(count)&&entry.sourceVersion===version&&original.id===id&&plot.turns===0&&x?.schema==='mythwrought.reviewed-whole-stable-visual.v1');
 const pins=[];async function read(p){assert.match(p??'',/^[0-9a-f]{64}$/);const b=Buffer.from(await readArtifact(p));eq(sha(b),p);pins.push(p);return b;}const j=async p=>JSON.parse(await read(p));
 const [v,c,manifest,review]=await Promise.all([j(a.visual),j(x.plan),j(x.visualManifest),j(x.directReview)]);
 eq([v.schema,v.scope,v.plot,v.pairSha256,v.manifestPin,v.sourceVersion,v.success,v.visualOnly,v.roleReplayed,v.saveInvoked,v.animalSpawned,v.admitted,v.accepted,v.originClosed,v.errors],['mythwrought.whole-stable-visual-only-experiment.v1',ident,plot,pairPin,x.visualManifest,version,true,true,false,false,false,false,false,'ECONNREFUSED',[]]);
 eq([c.scope,c.plot,c.pairSha256,c.manifestSha256,c.nativeReportSha256],[ident,plot,pairPin,x.visualManifest,a.native]);assert(manifest.assets['./src/civilization/prestige-whole-source-preview.mjs']&&manifest.assets['./src/world-height-budget.mjs']);
 eq(v.installedPair,v.afterVisual);eq([v.installedPair.verified,v.installedPair.pair,v.installedPair.banks,v.installedPair.faults],[true,role.installedPair.pair,role.installedPair.banks,[]]);eq(v.expected,role.expected);
 eq([v.qualification.active,v.qualification.naturalBirthAllowed,v.qualification.site,v.qualification.seed,v.qualification.placementSha256,v.qualification.pavedStageSha256],[true,false,ident.site,ident.seed,...v.expected]);
 for(const h of [v.healthStart,v.healthEnd]){eq([h.health,h.enabled,h.lease,h.creative,h.seed,h.witness.health,h.witness.incident],[100,true,true,false,ident.seed,100,undefined]);assert(Number.isFinite(h.elapsed));}
 eq([v.frames.length,x.observations.length,x.restored.length],[2,2,2]);
 eq([review.schema,review.sourceVersion,review.site,review.reportSha256,review.composition],['mythwrought.direct-whole-visual-review.v1',version,s.site,a.visual,'two-whole-source-views-stock-atmosphere']);
 eq(review.images,v.frames.map(f=>({name:f.image,sha256:f.imageSha256,accepted:true})));
 const rows=original.placements.map(p=>({at:p.at.map((n,i)=>n+plot.origin[i])}));eq(rows.length,policy.rows);eq(c.owners.length,count); if(frostrein){eq([v.observations,v.restored,v.checkpoints],[x.observations,x.restored,x.checkpoints]);eq([v.installed,v.offlineRecoveryVerified,v.sourcePayloadSha256,v.nativeReportSha256],[true,false,version,a.native]);assert(v.imageReviewPending);if(v.priorJobReportSha256!==undefined)eq(v.priorJobReportSha256,actualPin); const whole=await j(x.wholeReport);eq(v.wholeReportSha256,x.wholeReport);eq(whole.frames,v.frames);}
 for(const [i,f] of v.frames.entries()){
   const view=c.views[i];assert(!view.kind&&f.fullOwnerCount===count);const o=await j(x.observations[i]),restore=await j(x.restored[i]);assert(o.ok&&restore.active===false&&!restore.failure);eq(o.status.sourceOwners,c.owners);if(frostrein){const cp=await j(x.checkpoints[i]);eq([cp.scope,cp.plot,cp.sourceVersion,cp.pairSha256,cp.manifestPin,cp.observationSha256,cp.restoreSha256,cp.frame,cp.index],[ident,plot,version,pairPin,x.visualManifest,x.observations[i],x.restored[i],f,i]);eq([o.status.residentByteLimit,o.limits.residentBytes,restore.faults,restore.immediate.active],[policy.budget,policy.budget,[],false]);assert(o.status.peakBytes<=policy.budget);eq([f.healthBefore.health,f.healthRestored.health],[100,100]);}
   const check=checkWholeSourceFrames({rows,plan:c,view,frames:o.frames,priorFrame:o.priorFrame,qualification:v.qualification,evidence:o.status});assert(check.ok);eq(check,f.check);
   const after=visualFrameHandoff(rows,f.after.frame,{target:view.target,priorFrame:o.priorFrame});assert(after.ready&&after.expected.length===count&&!after.offscreen.length&&!after.ineligible.length&&f.after.status.budgetVerified);
   for(const h of [f.health])eq([h.health,h.enabled,h.lease,h.creative,h.seed,h.witness.health,h.witness.incident],[100,true,true,false,ident.seed,100,undefined]);
   eq([f.actualResidentBytes,f.actualResidentOwners],[o.status.residentBytes,o.status.residentOwners]);assert(f.actualResidentBytes<=policy.budget&&f.actualResidentOwners>=count);
   const png=await read(f.imageSha256);assert(png.length>1000&&png.subarray(0,8).toString('hex')==='89504e470d0a1a0a');eq([png.readUInt32BE(16),png.readUInt32BE(20)],[c.viewport.width,c.viewport.height]);
 }
 for(const pin of [a.facade,a.warmImage,a.coldImage]){const png=await read(pin);assert(png.length>1000&&png.subarray(0,8).toString('hex')==='89504e470d0a1a0a');}assert(v.frames.some(f=>f.imageSha256===a.facade));
 // A and B role evidence remains exact separate historical stock report; do not merge or
 // assert fresh placement-only session did any role, Save, or offline role recovery.
 assert(actualPin!==a.visual&&role.installedPair.verified&&role.saved.verified&&role.cold.verified);
 return pins;
}
