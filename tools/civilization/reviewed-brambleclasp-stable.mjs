import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {physicalRegionAt} from '../../src/world-height.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {openPendingStable,inspectStagedStable} from './prepare-initial-stable.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v));
export const brambleclaspId='r1:stable:enchanted-forest:medium:005';
const sourceVersion='a4856d0aa4c958f408acb35e7649c102dfcf94566c63a69699aa98caad3a2044',contract='e3775756bb3a4cffcdc4673da1090406ed5775fa66823ff6745ef273dc524b70';
const reviewedPairs=new Map([
 ['civ:surface-v1:1518278573:-2:-3',['9a22258e369d0343381e9187f6894b41b3ed6e5c8076eec97ec57aa97f9fe75a','b64a9a18e860baee3401624ecfe603d221aed1ff63b1478a7430c5bdbd648896','0f9bc308102910f76cfb0765cac7b6e17a9e31d5e795caa40d4f2ce1b91691f9']],
 ['civ:surface-v1:167826651:-3:-3',['de2e50653ede05a5345f799250b612aa48e14dd3a7b4351a50ae56cb2f8ab86e','e0c07d63e3a14e59e50d1220591d8ea0ee609db2f94a83e2de84faf3f6dd6490','2b012c9d06a67fe15a01d9e3bfd2b6d852266a25ab3904a95aed7feff606c49f']]]);
export async function verifyReviewedBrambleclasp({entry,prefab,sites,readArtifact,builder}){
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes,hash(entry.placement),entry.source],
  [brambleclaspId,sourceVersion,'enchanted-forest','owned animal shelter',['village'],contract,{path:'src/building-pool/roadmap-1b/m2s-regional-stables.mjs',blob:'47c8f4d22a6fff29001c326e7af56937dfb2dbbf'}]);
 assert.deepEqual([prefab.subject.role,prefab.evidence.authoredRole.artifactSha256],[entry.role,sourceVersion]);
 assert.deepEqual(sites.map(s=>s.scope.site).sort(),[...reviewedPairs.keys()].sort());
 const stable=await openPendingStable(builder,{canonicalId:brambleclaspId,sourceVersion,placementContractSha256:contract});
 const read=async h=>{const b=Buffer.from(await readArtifact(h));assert.equal(sha(b),h);return b};
 const pins=[];
 for(const {scope,evidence} of sites){
   const [pairPin,nativeSummaryPin,nativePlayerPin]=reviewedPairs.get(scope.site),pair=JSON.parse(await read(pairPin));
   const {stage:placed}=openVillagePlacementStage(pair.placement,pair.scope),{stage:paved}=openVillagePlacementStage(pair.paving,pair.scope);
   assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));
   assert.equal(placed.plots.length,1);assert(paved.road.length);
   const {canonicalId,sourceVersion,turns,origin}=placed.plots[0];
   assert.deepEqual([canonicalId,sourceVersion,turns],[brambleclaspId,entry.sourceVersion,0]);
   assert.deepEqual([scope.seed,scope.generator,scope.classification,scope.biome,scope.origin,scope.turns,scope.placementAuthority,scope.servicePath,scope.baselineSha256,scope.placementSha256,scope.pavingSha256,scope.prestigePlanSha256,scope.prestigeBeforeSha256,evidence.bearing.artifactSha256,evidence.road.artifactSha256],
    [pair.scope.seed,pair.scope.generator,'village','enchanted-forest',origin,0,'prestige','ordinary',pair.proposal.beforeSha256,sha(pair.placement),sha(pair.paving),sha(pair.planBytes),pair.proposal.beforeSha256,pairPin,pairPin]);
   const deposit=JSON.parse(await read(nativeSummaryPin));
   assert.deepEqual([deposit.ok,deposit.pairSha256,deposit.planSha256,deposit.beforeSha256,deposit.sourceBindingSha256,deposit.source,deposit.authority,deposit.admitted],
    [true,pairPin,sha(pair.planBytes),pair.proposal.beforeSha256,stable.sourceBindingSha256,{canonicalId:brambleclaspId,sourceVersion,placementContractSha256:contract},'detached-only',false]);
   const native=await inspectStagedStable(stable,pair);assert.deepEqual(native,deposit.shelter);assert.equal(native.columns,347);assert.deepEqual(native.pens.map(p=>p.columns),[88,128,70,61]);
   const bundlePin=evidence.gameplay.artifactSha256;assert.equal(evidence.settingsSave.artifactSha256,bundlePin);assert.equal(evidence.offlineRecovery.artifactSha256,bundlePin);
   const bundle=JSON.parse(await read(bundlePin));
   assert.equal(bundle.nativePlayer,nativePlayerPin);
   const route=JSON.parse(await read(nativePlayerPin)),visual=JSON.parse(await read(bundle.visual)),animal=JSON.parse(await read(bundle.animal));
   assert.deepEqual([route.pairPin,visual.pairSha256,animal.pairSha256,route.manifestPin,visual.manifestSha256,animal.manifestSha256],[pairPin,pairPin,pairPin,scope.runtimeDependenciesSha256,scope.runtimeDependenciesSha256,scope.runtimeDependenciesSha256]);
   const plot={canonicalId,sourceVersion,origin,turns};assert.deepEqual([route.scope,visual.scope,animal.scope,route.plot,visual.plot,animal.plot],[pair.scope,pair.scope,pair.scope,plot,plot,plot]);
   assert.deepEqual([route.schema,route.ok,route.readOnly,route.installed,route.nativeRoute.ok,route.nativeRoute.dt],['mythwrought.brambleclasp-native-player-route.v1',true,true,false,true,1/60]);
   assert.equal(route.nativeRoute.routeSha256,hash(route.route));assert.deepEqual(route.nativeRoute,route.mounted.stableNative);assert.equal(route.route.length,37);
   for(const [trip,points] of [[route.nativeRoute.inward,route.route],[route.nativeRoute.outward,route.route.toReversed()]]){
    assert(trip.ok&&!trip.blocked&&trip.completed.length===points.length);
    for(const [i,p] of trip.completed.entries()){assert.deepEqual(p.point,points[i]);assert(Number.isSafeInteger(p.frames)&&p.frames>=0&&Math.abs(p.reached[1]-p.point[1])<=.025&&Math.hypot(p.reached[0]-p.point[0],p.reached[2]-p.point[2])<=.12);}
   }
   assert.equal(route.nativeRoute.frames,[...route.nativeRoute.inward.completed,...route.nativeRoute.outward.completed].reduce((sum,p)=>sum+p.frames,0));
   assert.deepEqual(route.expected,animal.expected);assert.deepEqual(animal.expected,[sha(pair.placement),sha(pair.paving)]);
   assert.deepEqual([visual.schema,visual.ok,visual.errors,visual.originClosed,visual.serviceWorker,visual.initialization,visual.nativeRouteSha256,visual.animalReceiptSha256],['mythwrought.brambleclasp-retained-renderer-v1',true,[],'ECONNREFUSED',true,'exact-closed-cow-profile-clone-read-only-no-save',nativePlayerPin,bundle.animal]);assert.equal(visual.origin,animal.browserCustody.origin);
   const global=p=>p.map((n,i)=>n+origin[i]);
   const expectedKeys=[...new Set(stable.blueprint.placements.map(r=>physicalRegionAt(...global(r.at)).key))].sort();
   assert.deepEqual(visual.ownerCoverage.keys,expectedKeys);assert.deepEqual(visual.ownerCoverage.hits.map(r=>r.key).sort(),expectedKeys);
   assert(visual.viewpoints.every(p=>route.route.some(q=>hash(p)===hash(q))));
   for(const hit of visual.ownerCoverage.hits)assert(hit.count>=4&&Number.isFinite(hit.frame)&&visual.viewpoints.some(p=>Math.hypot(hit.x-p[0],hit.z-p[2])<=.18&&Math.abs(hit.feet-p[1])<=.025));
   for(const name of ['front','inside']){
    const v=visual.visuals[name],f=v.frame,p=f.pose;assert(f.legal&&f.aimed&&f.fresh&&f.healthy&&f.expected.length>0&&!f.missing.length&&!f.pending.length&&!f.notDrawn.length&&p.onGround&&!p.creative);
    const image=await read(v.sha256);assert(image.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&image.length>1024);
   }
   assert.deepEqual([visual.before,visual.after],[animal.cold,animal.cold]);
   const owner={tamed:animal.warmRoster.tamed,stayingTames:animal.warmRoster.stayingTames};assert.deepEqual([visual.beforeOwnership,visual.afterOwnership],[owner,owner]);
   assert.deepEqual([animal.schema,animal.animalOrigin,animal.installed,animal.errors,animal.settingsSave,animal.originClosed],['mythwrought.installed-regional-stable-controlled-receipt.v1','stock-controlled-acceptance-fixture-not-natural',true,[],'World edits verified and saved','ECONNREFUSED']);
   assert(animal.warmStatus.includes('Cow sheltered at Brambleclasp Twin-Bough Livery')&&animal.coldStatus.includes('Cow sheltered at Brambleclasp Twin-Bough Livery'));
   assert(animal.animalInPen.insideAuthoredPen&&animal.coldAnimal.insideAuthoredPen&&animal.warmRoster.stayingTames.includes(animal.animal.id)&&animal.warmRoster.tamed.some(([id,owner])=>id===animal.animal.id&&owner==='player'));
   assert.deepEqual(animal.cold,animal.saved);assert.equal(animal.cold.verified,true);assert.deepEqual(animal.cold.faults,[]);assert.deepEqual(animal.browserCustody.launches.map(l=>l.label),['warm','cold']);
   assert.equal(animal.browserCustody.launches[1].responses.some(r=>r.serviceWorker===true),true);
   pins.push(pairPin,nativeSummaryPin,bundlePin,nativePlayerPin,bundle.visual,bundle.animal,...Object.values(visual.visuals).map(v=>v.sha256));
 }
 assert.equal(stable.fixture,null);return pins;
}
