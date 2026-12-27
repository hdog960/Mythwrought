import assert from'node:assert/strict';import{createHash}from'node:crypto';
import{verifyVillageBakerySite}from'./reviewed-village-bakery-job.mjs';
import{villageBakeries}from'../../src/civilization/original-village-bakeries.mjs';
import{villagePlacementStageScope,openVillagePlacementStage}from'../../src/civilization/placement-stage.mjs';
import{qualifyVisualViews}from'../../tests/helpers/civ-prestige-visual-views.mjs';
const sha=b=>createHash('sha256').update(typeof b==='string'||Buffer.isBuffer(b)?b:JSON.stringify(b)).digest('hex');
const names=['front.png','counter.png','buy-quote.png','sell-quote.png','trade.png','restocked.png','saved.png','cold-counter.png'];
export async function verifyReviewedVillageBakery(input){
 return verifyBakeryEvidence(input,2);
}
// The retained site still needs all original exterior, workday and custody checks.
// This function cannot approve a production row by itself.
export async function verifyRetainedBakerySite({entry,prefab,site,artifact,readArtifact}){
 assert.equal(site.scope.cohortOwnerPairSha256,undefined);
 return verifyBakeryEvidence({entry,prefab,sites:[site],artifacts:[artifact],readArtifact},1);
}
async function verifyBakeryEvidence({entry,prefab,sites,artifacts,readArtifact},count){
 const row=villageBakeries.find(r=>r.canonicalId===entry.canonicalId&&r.sourceVersion===entry.sourceVersion);
 assert(row&&entry.role==='baker'&&entry.biome===row.biome&&sha(entry.placement)===row.placementContractSha256);assert.deepEqual(entry.classes,['village']);assert.equal(prefab.subject.role,'baker');assert.equal(prefab.evidence.authoredRole.artifactSha256,row.sourceVersion);assert.equal(sites.length,count);assert.equal(artifacts.length,count);assert.equal(new Set(sites.map(s=>s.scope.seed)).size,count);
 const read=async pin=>{assert.match(pin??'',/^[0-9a-f]{64}$/);const b=Buffer.from(await readArtifact(pin));assert.equal(sha(b),pin);return b},bp=JSON.parse(await read(row.sourceVersion)),pins=[];
 for(const site of sites){
  const s=site.scope,e=site.evidence,a=artifacts.find(a=>a.site===s.site);assert(a);assert.deepEqual([s.classification,s.biome,s.turns,s.placementAuthority,s.servicePath],['village',row.biome,0,'ordinary','ordinary']);assert.equal(e.bearing.artifactSha256,e.road.artifactSha256);assert.equal(e.gameplay.artifactSha256,e.settingsSave.artifactSha256);assert.equal(e.gameplay.artifactSha256,e.offlineRecovery.artifactSha256);
  const raw={native:await read(e.bearing.artifactSha256),pair:await read(a.pair),manifest:await read(s.runtimeDependenciesSha256),report:await read(e.gameplay.artifactSha256),ledger:await read(a.ledger),workday:await read(a.workday),coldLedger:await read(a.coldLedger),coldWorkday:await read(a.coldWorkday),visitAudit:await read(a.visitAudit),screenshots:Object.fromEntries(await Promise.all(names.map(async k=>[k,await read(a.screenshots[k])])))};
  const proof=verifyVillageBakerySite(raw),run=JSON.parse(raw.report),pair=JSON.parse(raw.pair),sc=villagePlacementStageScope(pair.placement);assert(proof.verifiedFunctional&&proof.source===row.canonicalId&&proof.version===row.sourceVersion);assert.deepEqual([sc.site,sc.seed,sc.generator,run.plot.origin,sha(pair.placement),sha(pair.paving)],[s.site,s.seed,s.generator,s.origin,s.placementSha256,s.pavingSha256]);assert.equal(openVillagePlacementStage(pair.placement,sc).stage.plots[0].canonicalId,row.canonicalId);
  const v=JSON.parse(await read(a.visualReport)),m=JSON.parse(await read(a.visualManifest));assert(m.assets['./']);let captures;
  if(v.visualUnion){assert(v.installed&&!v.verified&&!v.jobReady&&!v.failure&&v.visualUnion.ok);assert.deepEqual([v.canonicalId,v.sourceVersion,v.scope,v.pairSha256,v.manifestSha256],[row.canonicalId,row.sourceVersion,run.scope,a.pair,a.visualManifest]);captures=v.visualUnion.captured;}
  else{assert(v.coldServiceWorker&&!v.uncovered.length);assert.deepEqual([v.id,v.sourceVersion,v.originalReportSha256,v.manifest],[row.canonicalId,row.sourceVersion,e.gameplay.artifactSha256,s.runtimeDependenciesSha256]);assert.equal(a.visualManifest,s.runtimeDependenciesSha256);captures=v.captured;}
  const [x,y,z]=s.origin,rows=bp.voxels.map(q=>({at:[x+q.x,y+q.y,z+q.z]}));for(const c of captures){assert(c.ready&&c.seat&&(c.seat[0]<x||c.seat[0]>=x+bp.extents.x||c.seat[2]<z||c.seat[2]>=z+bp.extents.z));assert(a.visualImages.includes(c.imageSha256));const image=await read(c.imageSha256);assert(image.length>1000&&image.subarray(0,8).toString('hex')==='89504e470d0a1a0a');}
  assert.equal(a.visualImages.length,captures.length);const verified=qualifyVisualViews(rows,captures.map(c=>({...c,review:{accepted:true}})),{coverageMode:'complete-union'});assert(verified.ok&&!verified.uncovered.length,'Incomplete genuine exterior owners');
  pins.push(...Object.values(proof.pins),a.visualReport,a.visualManifest,...a.visualImages);
 }
 return [...new Set(pins)];
}
