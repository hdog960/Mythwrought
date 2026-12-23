import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{physicalRegionAt}from'../../src/world-height.mjs';import{openVillagePlacementStage,consecutiveVillageRoadStages}from'../../src/civilization/placement-stage.mjs';import{openPendingStable,inspectStagedStable}from'./prepare-initial-stable.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v));
export const duneshadeFourBayId='r1:stable:desert:small:004';
const sourceVersion='0cbaafe910ea32b4c6bda36abae6166f21fdfb1cf45a2d1d7a61cdaecdb1f1e1',contract='94f532088c763736b6b26acc1d150193beeffc549aa363311bd5f269a0dd7d39',oldSeal='61a747aa41c5cac41411bd63e7c4413536252a46132d688112e08aaf8cd9eda1',seal='3a7ae1b4e7eb3f886f26759f919a6c27f0bafb1dfd5643f77db92a4690e93741',compatPin='18e8da696321834c553a043b4d32736a45165eae2a59ecda55d802cdfd93d502';
const pairs=new Map([
 ['civ:surface-v1:1417612859:4:-6',['17683ca65fa654567168ec5d99704c0a0c50e5b2534dffa5ad0ab5cf152803a0','88b7f759d3fb14765175fc001bc2eea65f6defae151a2bc52a5fbb1e954a4602','4095ed33334f571863e03d3b80d1a2e02aeff869bb927b94553e98cfd9b43537']],
 ['civ:surface-v1:1775983142:7:2',['e2bb673710d4dea1f77b87bd63eb711ebd6c3960d0648d078abc5e0758b3ea0c','13460e23aa344731dd94fb4d5fdbf5efad28ca4086349d57d255492d261ddde1','dac103b92ec7184294289023dc11cc699bdeaefc9a2ba906c7d0e102ecd34ac6']]
]);
export async function verifyReviewedDuneshadeFourBay({entry,prefab,sites,readArtifact,builder}){
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes,hash(entry.placement),entry.source],[duneshadeFourBayId,sourceVersion,'desert','owned animal shelter',['village'],contract,{path:'src/building-pool/roadmap-1b/m2-community-structures.mjs',blob:'64b93c02e262b7fe4049408c2458faa985a710a3'}]);
 assert.deepEqual([prefab.subject.role,prefab.evidence.authoredRole.artifactSha256],[entry.role,sourceVersion]);
 assert.deepEqual(sites.map(s=>s.scope.site).sort(),[...pairs.keys()].sort());
 const stable=await openPendingStable(builder,{canonicalId:duneshadeFourBayId,sourceVersion,placementContractSha256:contract});assert.equal(stable.fixture,null);
 const read=async h=>{const b=Buffer.from(await readArtifact(h));assert.equal(sha(b),h);return b},pins=[];
 for(const {scope,evidence} of sites){
  const [pairPin,nativePin,playerPin]=pairs.get(scope.site),pair=JSON.parse(await read(pairPin));
  const {stage:placed}=openVillagePlacementStage(pair.placement,pair.scope),{stage:paved}=openVillagePlacementStage(pair.paving,pair.scope);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));assert.equal(placed.plots.length,1);assert(paved.road.length);
  const plot=placed.plots[0];assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.turns],[duneshadeFourBayId,sourceVersion,0]);
  assert.deepEqual([scope.seed,scope.generator,scope.classification,scope.biome,scope.origin,scope.turns,scope.placementAuthority,scope.servicePath,scope.baselineSha256,scope.placementSha256,scope.pavingSha256,scope.prestigePlanSha256,scope.prestigeBeforeSha256,scope.runtimeDependenciesSha256,evidence.bearing.artifactSha256,evidence.road.artifactSha256],[pair.scope.seed,pair.scope.generator,'village','desert',plot.origin,0,'prestige','ordinary',pair.proposal.beforeSha256,sha(pair.placement),sha(pair.paving),sha(pair.planBytes),pair.proposal.beforeSha256,seal,pairPin,pairPin]);
  const native=JSON.parse(await read(nativePin));assert.deepEqual([native.ok,native.pairSha256,native.planSha256,native.beforeSha256,native.sourceBindingSha256,native.authority,native.admitted],[true,pairPin,sha(pair.planBytes),pair.proposal.beforeSha256,stable.sourceBindingSha256,'detached-only',false]);
  const physical=await inspectStagedStable(stable,pair);assert.deepEqual(physical,native.shelter);assert.equal(physical.columns,112);assert.deepEqual(physical.pens.map(p=>p.columns),[28,28,28,28]);
  const bundlePin=evidence.gameplay.artifactSha256;assert.equal(evidence.settingsSave.artifactSha256,bundlePin);assert.equal(evidence.offlineRecovery.artifactSha256,bundlePin);
  const bundle=JSON.parse(await read(bundlePin));assert.equal(bundle.nativePlayer,playerPin);assert.equal(bundle.native,nativePin);const route=JSON.parse(await read(playerPin)),animal=JSON.parse(await read(bundle.animal));
  assert.deepEqual([route.pairPin,animal.pairSha256,route.manifestPin,animal.manifestSha256,route.scope,animal.scope,route.plot,animal.plot],[pairPin,pairPin,oldSeal,seal,pair.scope,pair.scope,plot,plot]);
  assert.deepEqual([route.schema,route.ok,route.readOnly,route.installed,route.nativeRoute.ok,route.nativeRoute.dt,route.route.length],['mythwrought.duneshade-four-bay-native-player-route.v1',true,true,false,true,1/60,33]);
  assert.equal(route.nativeRoute.routeSha256,hash(route.route));assert.deepEqual(route.nativeRoute,route.mounted.stableNative);
  for(const [trip,points] of [[route.nativeRoute.inward,route.route],[route.nativeRoute.outward,route.route.toReversed()]]){assert(trip.ok&&!trip.blocked&&trip.completed.length===points.length);for(const [i,p] of trip.completed.entries()){assert.deepEqual(p.point,points[i]);assert(Number.isSafeInteger(p.frames)&&p.frames>=0&&Math.abs(p.reached[1]-p.point[1])<=.025&&Math.hypot(p.reached[0]-p.point[0],p.reached[2]-p.point[2])<=.12)}}
  assert.deepEqual(route.expected,animal.expected);assert.deepEqual(animal.expected,[sha(pair.placement),sha(pair.paving)]);
  assert.deepEqual([animal.nativePlayerRouteSha256,animal.schema,animal.animalOrigin,animal.installed,animal.errors,animal.settingsSave,animal.originClosed],[playerPin,'mythwrought.installed-regional-stable-controlled-receipt.v1','stock-controlled-acceptance-fixture-not-natural',true,[],'World edits verified and saved','ECONNREFUSED']);
  assert.equal(bundle.compatibility,compatPin);const compatibility=JSON.parse(await read(compatPin));assert.deepEqual([compatibility.oldSeal,compatibility.newSeal,compatibility.sourceVersion,compatibility.authority],[oldSeal,seal,sourceVersion,false]);assert.equal(animal.nativeCompatibilitySha256,compatPin);assert(compatibility.originalNativePlayerRoutes.includes(playerPin));
  let visualReport=animal;
  if(scope.site==='civ:surface-v1:1417612859:4:-6'){
   assert.equal(bundle.priorVisual,compatibility.priorVisualReceiptSha256);
   visualReport=JSON.parse(await read(bundle.priorVisual));
   assert.deepEqual([visualReport.manifestSha256,visualReport.pairSha256,visualReport.nativePlayerRouteSha256,visualReport.scope,visualReport.plot,visualReport.errors,visualReport.installedPair],[oldSeal,pairPin,playerPin,pair.scope,plot,[],animal.installedPair]);
   assert.deepEqual(animal.visualReuse,{originalSeal:oldSeal,currentSeal:seal,compatibilitySha256:compatPin,originalReport:bundle.priorVisual});
  }else assert.equal(bundle.priorVisual,undefined);
  const v=visualReport.warmVisual;assert.deepEqual([v.schema,v.initialization,v.ok],['mythwrought.stable-installed-warm-renderer.v1','same-warm-installed-profile-native-proven-ground-camera',true]);assert.deepEqual(visualReport.afterVisual,visualReport.installedPair);
  const expectedKeys=[...new Set(stable.blueprint.placements.map(r=>physicalRegionAt(...r.at.map((n,i)=>n+plot.origin[i])).key))].sort();
  assert.deepEqual(v.ownerCoverage.keys,expectedKeys);assert.deepEqual(v.ownerCoverage.hits.map(r=>r.key).sort(),expectedKeys);assert(v.viewpoints.every(p=>route.route.some(q=>hash(p)===hash(q))));
  for(const hit of v.ownerCoverage.hits)assert(hit.count>=4&&Number.isFinite(hit.frame)&&v.viewpoints.some(p=>Math.hypot(hit.x-p[0],hit.z-p[2])<=.18&&Math.abs(hit.feet-p[1])<=.025));
  for(const name of ['front','inside']){const img=v.visuals[name],f=img.frame,p=f.pose;assert(f.legal&&f.aimed&&f.fresh&&f.healthy&&f.expected.length>0&&!f.missing.length&&!f.pending.length&&!f.notDrawn.length&&p.onGround&&!p.creative);assert(bundle.visuals.includes(img.sha256));const bytes=await read(img.sha256);assert(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.length>1024);}
  assert(animal.warmStatus.includes('Cow sheltered at Duneshade Four-Bay Rest Stable')&&animal.coldStatus.includes('Cow sheltered at Duneshade Four-Bay Rest Stable'));
  assert(animal.animalInPen.insideAuthoredPen&&animal.coldAnimal.insideAuthoredPen&&animal.warmRoster.stayingTames.includes(animal.animal.id)&&animal.warmRoster.tamed.some(([id,owner])=>id===animal.animal.id&&owner==='player'));
  assert.deepEqual(animal.cold,animal.saved);assert.equal(animal.cold.verified,true);assert.deepEqual(animal.cold.faults,[]);assert.deepEqual(animal.browserCustody.launches.map(l=>l.label),['warm','cold']);assert(animal.browserCustody.launches[1].responses.some(r=>r.serviceWorker===true));
  pins.push(pairPin,nativePin,bundlePin,playerPin,bundle.animal,compatPin,...(bundle.priorVisual?[bundle.priorVisual]:[]),...bundle.visuals);
 }
 return pins;
}