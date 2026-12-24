import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{physicalRegionAt}from'../../src/world-height.mjs';import{openVillagePlacementStage,consecutiveVillageRoadStages}from'../../src/civilization/placement-stage.mjs';import{openPendingStable,inspectStagedStable}from'./prepare-initial-stable.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v));
export const icepathId='r1:stable:snow:medium:002';
const sourceVersion='1a3a22744498f95c4abab5274138f97fd6f2c450d4542a7668248d5408376a0a',contract='52b3687df970ca0b5e3d8b6eb90302e4015499f6ca484ff014bf83751ecbe9c4',seal='9f80bb470fe729fd4994a222db3b519e517768bff8ddb12511126ea653ebde28';
const pairs=new Map([['civ:surface-v1:1417612859:2:3',['cf5643ce72260e6c45ce9ca27f1c924d866dfbf92211fcb91d4d52062b2665e9','aefda69e01b0a2295ecc7fb0325bb2e945d2e381996f835e3f4aa44a19cada3b','f21234d5452078d87f4f40f6e01f2b33d21680925d62c90e3faf4ea7fbac544a']],['civ:surface-v1:1775983142:-2:-10',['17438c364f3b9316a5a519a87caa9bc51de8485c20514e877dfa186a755fcbf6','fbf1fa33e86d58196045c772fe9ad031f68243a13d04cfc907dc775a7c3dbd4b','79b6543800ed7690d1fd701fedf692e9cd7854d7f546b663188e121d0ab97127']]]);
export async function verifyReviewedIcepath({entry,prefab,sites,readArtifact,builder,geometryDirectory}){
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes,hash(entry.placement),entry.source],[icepathId,sourceVersion,'snow','owned animal shelter',['village'],contract,{path:'src/building-pool/roadmap-1b/legacy-import.mjs',blob:'7fc6a9ff83b8668b605911596e18d6d0e973b7c8'}]);
 assert.deepEqual([prefab.subject.role,prefab.evidence.authoredRole.artifactSha256],[entry.role,sourceVersion]);
 assert.deepEqual(sites.map(s=>s.scope.site).sort(),[...pairs.keys()].sort());
 const {openIcepathStable}=await import('./pending-icepath-stable-source.mjs'); const stable=await openIcepathStable(builder,{canonicalId:icepathId,sourceVersion,placementContractSha256:contract},geometryDirectory);assert.equal(hash(stable.fixture),'a691719875babc8c37b4c33dfc836f1a92e8ba577ecd4c52b54b407b316b3bb4');
 const read=async h=>{const b=Buffer.from(await readArtifact(h));assert.equal(sha(b),h);return b},pins=[];
 for(const {scope,evidence} of sites){
  const [pairPin,nativePin,playerPin]=pairs.get(scope.site),pair=JSON.parse(await read(pairPin));
  const {stage:placed}=openVillagePlacementStage(pair.placement,pair.scope),{stage:paved}=openVillagePlacementStage(pair.paving,pair.scope);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));assert.equal(placed.plots.length,1);assert(paved.road.length);
  const plot=placed.plots[0];assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.turns],[icepathId,sourceVersion,0]);
  assert.deepEqual([scope.seed,scope.generator,scope.classification,scope.biome,scope.origin,scope.turns,scope.placementAuthority,scope.servicePath,scope.baselineSha256,scope.placementSha256,scope.pavingSha256,scope.prestigePlanSha256,scope.prestigeBeforeSha256,scope.runtimeDependenciesSha256,evidence.bearing.artifactSha256,evidence.road.artifactSha256],[pair.scope.seed,pair.scope.generator,'village','snow',plot.origin,0,'prestige','ordinary',pair.proposal.beforeSha256,sha(pair.placement),sha(pair.paving),sha(pair.planBytes),pair.proposal.beforeSha256,seal,pairPin,pairPin]);
  const native=JSON.parse(await read(nativePin));assert.deepEqual([native.ok,native.pairSha256,native.planSha256,native.beforeSha256,native.sourceBindingSha256,native.authority,native.admitted],[true,pairPin,sha(pair.planBytes),pair.proposal.beforeSha256,stable.sourceBindingSha256,'detached-only',false]);
  const physical=await inspectStagedStable(stable,pair);assert.deepEqual(physical,native.shelter);assert.equal(physical.columns,100);assert.deepEqual(physical.pens.map(p=>p.columns),[30,30,20,20]);
  const bundlePin=evidence.gameplay.artifactSha256;assert.equal(evidence.settingsSave.artifactSha256,bundlePin);assert.equal(evidence.offlineRecovery.artifactSha256,bundlePin);
  const bundle=JSON.parse(await read(bundlePin));assert.equal(bundle.nativePlayer,playerPin);assert.equal(bundle.native,nativePin);const route=JSON.parse(await read(playerPin)),animal=JSON.parse(await read(bundle.animal));
  assert.deepEqual([route.pairPin,animal.pairSha256,route.manifestPin,animal.manifestSha256,route.scope,animal.scope,route.plot,animal.plot],[pairPin,pairPin,seal,seal,pair.scope,pair.scope,plot,plot]);
  assert.deepEqual([route.schema,route.ok,route.readOnly,route.installed,route.nativeRoute.ok,route.nativeRoute.dt,route.route.length],['mythwrought.icepath-native-player-route.v1',true,true,false,true,1/60,22]);
  assert.equal(route.nativeRoute.routeSha256,hash(route.route));assert.deepEqual(route.nativeRoute,route.mounted.stableNative);
  for(const [trip,points] of [[route.nativeRoute.inward,route.route],[route.nativeRoute.outward,route.route.toReversed()]]){assert(trip.ok&&!trip.blocked&&trip.completed.length===points.length);for(const [i,p] of trip.completed.entries()){assert.deepEqual(p.point,points[i]);assert(Number.isSafeInteger(p.frames)&&p.frames>=0&&Math.abs(p.reached[1]-p.point[1])<=.025&&Math.hypot(p.reached[0]-p.point[0],p.reached[2]-p.point[2])<=.12)}}
  assert.deepEqual(route.expected,animal.expected);assert.deepEqual(animal.expected,[sha(pair.placement),sha(pair.paving)]);
  assert.deepEqual([animal.nativePlayerRouteSha256,animal.schema,animal.animalOrigin,animal.installed,animal.errors,animal.settingsSave,animal.originClosed],[playerPin,'mythwrought.installed-regional-stable-controlled-receipt.v1','stock-controlled-acceptance-fixture-not-natural',true,[],'World edits verified and saved','ECONNREFUSED']);
  assert.equal(bundle.compatibility,undefined); const visualReport=animal;
  const v=visualReport.warmVisual;assert.deepEqual([v.schema,v.initialization,v.ok],['mythwrought.stable-installed-warm-renderer.v1','same-warm-installed-profile-native-proven-ground-camera',true]);assert.deepEqual(visualReport.afterVisual,visualReport.installedPair);
  const expectedKeys=[...new Set(stable.blueprint.placements.map(r=>physicalRegionAt(...r.at.map((n,i)=>n+plot.origin[i])).key))].sort();
  assert.deepEqual(v.ownerCoverage.keys,expectedKeys);assert.deepEqual(v.ownerCoverage.hits.map(r=>r.key).sort(),expectedKeys);assert(v.viewpoints.every(p=>route.route.some(q=>hash(p)===hash(q))));
  for(const hit of v.ownerCoverage.hits)assert(hit.count>=4&&Number.isFinite(hit.frame)&&v.viewpoints.some(p=>Math.hypot(hit.x-p[0],hit.z-p[2])<=.18&&Math.abs(hit.feet-p[1])<=.025));
  for(const name of ['front','inside']){const img=v.visuals[name],f=img.frame,p=f.pose;assert(f.legal&&f.aimed&&f.fresh&&f.healthy&&f.expected.length>0&&!f.missing.length&&!f.pending.length&&!f.notDrawn.length&&p.onGround&&!p.creative);assert(bundle.visuals.includes(img.sha256));const bytes=await read(img.sha256);assert(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.length>1024);}
  assert(animal.warmStatus.includes('Cow sheltered at Icepath Insulated Barn')&&animal.coldStatus.includes('Cow sheltered at Icepath Insulated Barn'));
  assert(animal.animalInPen.insideAuthoredPen&&animal.coldAnimal.insideAuthoredPen&&animal.warmRoster.stayingTames.includes(animal.animal.id)&&animal.warmRoster.tamed.some(([id,owner])=>id===animal.animal.id&&owner==='player'));
  assert.deepEqual(animal.cold,animal.saved);assert.equal(animal.cold.verified,true);assert.deepEqual(animal.cold.faults,[]);assert.deepEqual(animal.browserCustody.launches.map(l=>l.label),['warm','cold']);assert(animal.browserCustody.launches[1].responses.some(r=>r.serviceWorker===true));
  pins.push(pairPin,nativePin,bundlePin,playerPin,bundle.animal,...bundle.visuals);
 }
 return {pins,fixture:stable.fixture};
}
