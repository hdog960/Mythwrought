import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {openPendingStable,inspectStagedStable} from './prepare-initial-stable.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v));
export const rootlanternId='r1:stable:enchanted-forest:medium:002';
const sourceVersion='3021817f15ab060400324d67f5fc1641e67eaa91bf79344ffb08314d323a4d37',contract='a29c12bad982df23cb1c76450095b6f6cf477a742d4b09df6279ed1f5a8fa5ed';
const reviewedPairs=new Map([
 ['civ:surface-v1:17666723:0:0','747ae74fa5267ffa9d4c566b34334d80cb9f069bd812ab66ba66797ba1bcfae4'],
 ['civ:surface-v1:1518278573:0:1','07ad2abee854334875e25940ebde83063c1ae2a63a1e5b31e3ceee0c708ad788']]);
export async function verifyReviewedRootlantern({entry,prefab,sites,readArtifact,builder}){
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes,hash(entry.placement),entry.source],
  [rootlanternId,sourceVersion,'enchanted-forest','owned animal shelter',['village'],contract,{path:'src/building-pool/roadmap-1b/legacy-import.mjs',blob:'7fc6a9ff83b8668b605911596e18d6d0e973b7c8'}]);
 assert.deepEqual([prefab.subject.role,prefab.evidence.authoredRole.artifactSha256],[entry.role,sourceVersion]);
 assert.deepEqual(sites.map(s=>s.scope.site).sort(),[...reviewedPairs.keys()].sort());
 const stable=await openPendingStable(builder,{canonicalId:rootlanternId,sourceVersion,placementContractSha256:contract});
 const read=async h=>{const b=Buffer.from(await readArtifact(h));assert.equal(sha(b),h);return b};
 const pins=[];
 for(const {scope,evidence} of sites){
   const pairPin=reviewedPairs.get(scope.site),pair=JSON.parse(await read(pairPin));
   const {stage:placed}=openVillagePlacementStage(pair.placement,pair.scope),{stage:paved}=openVillagePlacementStage(pair.paving,pair.scope);
   assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));
   assert.equal(placed.plots.length,1);assert(paved.road.length);
   const {canonicalId,sourceVersion,turns,origin}=placed.plots[0];
   assert.deepEqual([canonicalId,sourceVersion,turns],[rootlanternId,entry.sourceVersion,0]);
   assert.deepEqual([scope.seed,scope.generator,scope.classification,scope.biome,scope.origin,scope.turns,scope.placementAuthority,scope.servicePath,scope.baselineSha256,scope.placementSha256,scope.pavingSha256,scope.prestigePlanSha256,scope.prestigeBeforeSha256,evidence.bearing.artifactSha256,evidence.road.artifactSha256],
    [pair.scope.seed,pair.scope.generator,'village','enchanted-forest',origin,0,'prestige','ordinary',pair.proposal.beforeSha256,sha(pair.placement),sha(pair.paving),sha(pair.planBytes),pair.proposal.beforeSha256,pairPin,pairPin]);
   const native=await inspectStagedStable(stable,pair);assert.equal(native.columns,100);assert.equal(native.pens.length,4);
   const bundlePin=evidence.gameplay.artifactSha256;assert.equal(evidence.settingsSave.artifactSha256,bundlePin);assert.equal(evidence.offlineRecovery.artifactSha256,bundlePin);
   const bundle=JSON.parse(await read(bundlePin)),route=JSON.parse(await read(bundle.route)),animal=JSON.parse(await read(bundle.animal));
   assert.deepEqual([route.pairPin,animal.pairSha256,route.manifestPin,animal.manifestSha256],[pairPin,pairPin,scope.runtimeDependenciesSha256,scope.runtimeDependenciesSha256]);
   assert.deepEqual([route.scope,animal.scope,route.plot,animal.plot],[pair.scope,pair.scope,{canonicalId,sourceVersion,origin,turns},{canonicalId,sourceVersion,origin,turns}]);
   assert.deepEqual([route.ok,route.errors,route.inward.completed.length,route.outward.completed.length,route.settingsSave,route.originClosed],[true,[],route.route.length,route.route.length,'World edits verified and saved','ECONNREFUSED']);
   assert.deepEqual(route.expected,animal.expected);assert.deepEqual(animal.expected,[sha(pair.placement),sha(pair.paving)]);
   assert.deepEqual([animal.schema,animal.animalOrigin,animal.installed,animal.errors,animal.settingsSave,animal.originClosed],['mythwrought.installed-regional-stable-controlled-receipt.v1','stock-controlled-acceptance-fixture-not-natural',true,[],'World edits verified and saved','ECONNREFUSED']);
   assert(animal.warmStatus.includes('Cow sheltered at Rootlantern Shelter')&&animal.coldStatus.includes('Cow sheltered at Rootlantern Shelter'));
   assert(animal.animalInPen.insideAuthoredPen&&animal.coldAnimal.insideAuthoredPen&&animal.warmRoster.stayingTames.includes(animal.animal.id)&&animal.warmRoster.tamed.some(([id,owner])=>id===animal.animal.id&&owner==='player'));
   assert.deepEqual(animal.cold,animal.saved);assert.equal(animal.cold.verified,true);assert.deepEqual(animal.browserCustody.launches.map(l=>l.label),['warm','cold']);
   assert.equal(animal.browserCustody.launches[1].responses.some(r=>r.serviceWorker===true),true);
   pins.push(pairPin,bundlePin,bundle.route,bundle.animal);
 }
 return {pins,fixture:stable.fixture};
}
