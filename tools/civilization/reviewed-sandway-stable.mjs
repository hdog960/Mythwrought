import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';import{readFileSync}from'node:fs';import{gunzipSync}from'node:zlib';
import{openPendingStable}from'./prepare-initial-stable.mjs';import{sandwaySource}from'./pending-sandway-stable-source.mjs';import{consecutiveVillageRoadStages,openVillagePlacementStage}from'../../src/civilization/placement-stage.mjs';
const h=x=>createHash('sha256').update(Buffer.isBuffer(x)||typeof x==='string'?x:JSON.stringify(x)).digest('hex');
export const sandwayId=sandwaySource.canonicalId,proofPin='62735d26caa981558b0258bcb75264385be6673b8cfb070a3beefe83e5c61ffc';
export async function verifyReviewedSandway({entry,prefab,sites,builder,readArtifact,approvalSha256}){
 const read=async pin=>{const b=Buffer.from(await readArtifact(pin));assert.equal(h(b),pin);return b;};
 const proof=JSON.parse(await read(proofPin)),root=new URL('../../',import.meta.url),area='assets/civilization/ordinary-desert-production/';
 const head=()=>execFileSync('git',['rev-parse','HEAD'],{cwd:root}).toString().trim(),guard=()=>{assert.equal(head(),proof.official);assert.equal(h(JSON.parse(gunzipSync(readFileSync(new URL(area+'production-approvals.json.gz',root))))),approvalSha256);};
 guard();assert.equal(proof.official,'dbfe271c78de23870d5123fbafc8d63774703b52');
 const stable=await openPendingStable(builder,sandwaySource);assert.deepEqual(stable.fixture,proof.fixture);assert.deepEqual(stable.policy,proof.policy);
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes,h(entry.placement),entry.source],[sandwayId,sandwaySource.sourceVersion,'desert','owned animal shelter',['village'],sandwaySource.placementContractSha256,{path:proof.original.sourcePath,blob:proof.original.sourceBlob}]);
 assert.equal(h(await read(proof.payloadPin)),entry.sourceVersion);assert.equal(entry.prefabDependenciesSha256,proofPin);assert.equal(sites.length,2);
 assert.equal(prefab.evidence.authoredRole.artifactSha256,proof.payloadPin);assert.equal(prefab.evidence.visual.artifactSha256,proof.sites[0].visualSupplementImages[0]);
 assert.equal(prefab.evidence.renderBudget.artifactSha256,proof.sites[0].visualSupplementPin);
 const pins=[proofPin];
 for(const p of proof.sites){
  const site=sites.find(s=>s.scope.site===p.scope.site);assert(site);assert.deepEqual(site.scope,p.scope);const pair=JSON.parse(await read(p.pairPin)),n=JSON.parse(await read(p.nativePin)),a=JSON.parse(await read(p.reportPin));
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));const placed=openVillagePlacementStage(pair.placement,pair.scope).stage,paved=openVillagePlacementStage(pair.paving,pair.scope).stage;
  assert.deepEqual(placed.plots,paved.plots);assert.equal(placed.plots.length,1);assert(paved.road.length);assert.deepEqual(a.plot,placed.plots[0]);assert.deepEqual(a.scope,pair.scope);
  assert.deepEqual([n.ok,n.pairSha256,n.sourceBindingSha256,n.shelter.columns,n.shelter.pens.map(x=>x.columns)],[true,p.pairPin,stable.sourceBindingSha256,80,[10,10,30,30]]);
  assert.deepEqual([a.installed,a.errors,a.pairSha256,a.manifestSha256,a.settingsSave,a.originClosed],[true,[],p.pairPin,p.seal,'World edits verified and saved','ECONNREFUSED']);
  assert.deepEqual(a.expected,[h(pair.placement),h(pair.paving)]);assert.deepEqual(a.cold,a.saved);assert(a.cold.verified&&!a.cold.faults.length&&a.animalInPen.insideAuthoredPen&&a.coldAnimal.insideAuthoredPen&&a.warmRoster.stayingTames.includes(a.animal.id)&&a.warmRoster.tamed.some(([id,owner])=>id===a.animal.id&&owner==='player'));assert(a.warmStatus.includes('Cow sheltered at Sandway Covered Pens')&&a.coldStatus.includes('Cow sheltered at Sandway Covered Pens'));assert.deepEqual(a.browserCustody.launches.map(x=>x.label),['warm','cold']);assert(a.browserCustody.launches[1].responses.some(x=>x.serviceWorker===true));
  assert.deepEqual(['bearing','road','gameplay','settingsSave','offlineRecovery'].map(k=>site.evidence[k].artifactSha256),[p.pairPin,p.pairPin,p.reportPin,p.reportPin,p.reportPin]);await read(p.seal);await read(p.planPin);
  for(const v of p.visuals){const b=await read(v);assert(b.length>1024&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));}
  const v=JSON.parse(await read(p.visualSupplementPin));
  assert.deepEqual([v.scope,v.plot,v.originalInstalled,v.manifestSha256,v.pairSha256,v.priorBankReceipt,v.afterBankReceipt],[a.scope,a.plot,p.reportPin,p.seal,p.pairPin,a.saved,a.saved]);
  assert(v.visual.ok&&v.actualSavedProfileClone&&v.originClosed==='ECONNREFUSED'&&!v.saveInvoked&&!v.cowExerciseInvoked&&!v.errors.length);
  assert.deepEqual(v.visual.ownerCoverage.hits.map(x=>x.key).sort(),v.visual.ownerCoverage.keys.slice().sort());
  assert(v.visual.ownerCoverage.hits.every(x=>x.count>=4));
  for(const [i,name] of ['front','inside'].entries()){const f=v.visual.visuals[name].frame;assert(f.ready&&f.legal&&f.aimed&&f.fresh&&f.healthy&&!f.missing.length&&!f.pending.length&&!f.notDrawn.length&&f.pose.onGround&&!f.pose.creative);assert.equal(v.visual.visuals[name].sha256,p.visualSupplementImages[i]);await read(p.visualSupplementImages[i]);}
  pins.push(p.visualSupplementPin,...p.visualSupplementImages);
  pins.push(p.pairPin,p.nativePin,p.reportPin,p.seal,p.planPin,...p.visuals);
 }
 return {fixture:stable.fixture,pins,guard};
}
