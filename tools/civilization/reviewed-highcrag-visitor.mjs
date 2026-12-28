import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {openHighcragRoofSuccessor,id,previous,proposalPin} from './pending-highcrag-roof-successor.mjs';
import * as pinnedSources from './pinned-builder-sources.mjs';
import {requireVisitorLodge} from './approved-visitor-lodges.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
export const highcragId=id, version='025c51fdbe9e158c25198f82e66b3f96b2126b0d9cc227e30b282fd586e91209',contract='9a3e25a948482a616ade01c9187acdcc3258ad5ec7a0723d2638cdf21db484d9';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o)),same=assert.deepEqual;
const scopes=[['civ:surface-v1:1518278573:82:63',1518278573,[63217,15,48637]],['civ:surface-v1:1775983142:6:-6',1775983142,[4979,16,-4227]]];
const reports=['e0903cc542eb5c25b770b5d91bd900eb8c5d0a2729bb38ad8e3db8024c8474d4','e1d30fff5b6d12d89b17842526086955aa191776192791c859065bf67a2af39a'];
const exact=(r,p)=>{assert.equal(r,p);return r};
export async function verifyReviewedHighcrag({entry,prefab,sites,proof,readArtifact,builder}){
 assert.equal(entry.canonicalId,id);assert.equal(entry.sourceVersion,version);assert.equal(entry.role,'passive-public-access');same(entry.classes,['village']);assert.equal(entry.biome,'mountain');assert.equal(hash(entry.placement),contract);
 const pins=new Set(),read=async p=>{assert.match(p,/^[a-f0-9]{64}$/);const b=Buffer.from(await readArtifact(p));assert.equal(sha(b),p);pins.add(p);return b},json=async p=>JSON.parse(await read(p));
 const source=await openHighcragRoofSuccessor({builder,proposalBytes:await read(proposalPin),pinnedSources,placementModule:await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')))});
 assert.equal(source.sourceVersion,version);same(source.contract,entry.placement);requireVisitorLodge(source.blueprint,source.contract);
 const payload=Buffer.from(JSON.stringify(source.blueprint));same(await read(version),payload);assert.equal(source.blueprint.placements.length,1961);assert.equal(source.blueprint.placements.filter(x=>x.role==='roof').length,453);
 const direct=await json(proof.directReviewSha256);same(direct.reports,reports);assert.equal(direct.sourceVersion,version);assert.equal(direct.acceptedBy,'Dot root');assert(direct.approvedRepairAndBothActualWholeViews===true);
 assert.equal(prefab.subject.sourceVersion,version);assert.equal(prefab.subject.prefabDependenciesSha256,proof.sourceReviewSha256);
 const sr=await json(proof.sourceReviewSha256);same([sr.oldVersion,sr.newVersion,sr.newContract,sr.exactOldCells,sr.added,sr.uniqueConnected,sr.roofCells,sr.roofColumns,sr.upperInteriorUnreachableFromExterior],[previous,version,contract,1650,311,1961,453,448,847]);
 const accepted=new Set();
 assert.equal(sites.length,2);assert.equal(proof.sites.length,2);
 for(const [i,s] of sites.entries()){
  const p=proof.sites[i],r=await json(p.report),plan=await json(p.plan),c=await json(p.candidate),native=await json(p.receiver),pair=await json(p.pair),camera=await json(p.camera),manifest=await json(p.manifest),launch=await read(p.launch);
  assert.equal(p.report,reports[i]);assert.equal(c.reportSha256,p.report);assert.equal(c.launchSha256,p.launch);assert.equal(c.role,'passive-public-access');assert(c.workerFree&&c.installed&&!c.admitted);
  same(c.source,plan.source);same([c.source.sourceVersion,c.source.contractSha256,c.source.pairSha256,c.source.successorNativeReceiverSha256,c.source.successorStrictCameraSha256],[version,contract,p.pair,p.receiver,p.camera]);
  const [site,seed,origin]=scopes[i];same([r.scope.site,r.scope.seed,r.plot.origin],[site,seed,origin]);same([pair.scope.site,pair.scope.seed,native.scope.site,native.scope.seed],[site,seed,site,seed]);
  same([r.plot.canonicalId,r.plot.sourceVersion,r.plot.turns,r.identity.classification,r.identity.biome],[id,version,0,'village','mountain']);assert(!accepted.has(seed));accepted.add(seed);
  assert.equal(r.pairPin,p.pair);assert.equal(c.authorization.planSha256,p.plan);assert.equal(r.planSha256,sha(pair.planBytes));assert.equal(r.manifestPin,p.manifest);assert.equal(plan.dependencies.manifestSha256,p.manifest);
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));const placement=openVillagePlacementStage(pair.placement,pair.scope).stage,paved=openVillagePlacementStage(pair.paving,pair.scope).stage;assert(paved.road.length>0&&placement.plots.some(x=>x.canonicalId===id&&x.sourceVersion===version));
  same(r.expected,[sha(pair.placement),sha(pair.paving)]);same([s.scope.site,s.scope.seed,s.scope.origin,s.scope.turns,s.scope.classification,s.scope.biome,s.scope.placementAuthority,s.scope.servicePath,s.scope.placementSha256,s.scope.pavingSha256,s.scope.baselineSha256,s.scope.runtimeDependenciesSha256],[site,seed,origin,0,'village','mountain','ordinary','ordinary',r.expected[0],r.expected[1],r.beforeSha256,r.manifestPin]);
  same(Object.values(s.evidence).map(x=>x.artifactSha256),[p.receiver,p.pair,p.report,p.report,p.report]);
  assert(native.occupancy.ok&&native.rooms.forward.ok&&native.rooms.reverse.ok&&native.interior.forward.ok&&native.interior.reverse.ok);
  same(r.mounted.occupancy,{count:1961,roof:453,failures:[],ok:true});same(r.cold.lodge.cells,r.mounted.occupancy);
  assert(r.ok&&r.errors.length===0&&!r.catalogApproval&&!r.settlementApproval&&r.elapsed.cold>r.elapsed.saved);
  same(r.before,r.saved);same(r.saved,r.cold);same(r.cold.banks,r.expectedBanks);same(Object.keys(r.expectedBanks),['base','profile','pack2','manual14','pack5','pack3']);
  assert.equal(r.settingsSave,'World edits verified and saved');assert.equal(r.originClosed,'ECONNREFUSED');assert.equal(r.healthChecks.length,7);assert(r.healthChecks.every(x=>x.state==='ready'&&x.measured.health===100&&x.measured.authority==='canonical'&&x.lease===true&&x.customer.onGround));
  assert(r.qualification.length===2&&r.qualification.every(x=>x.active&&!x.naturalBirthAllowed&&x.seed===seed));
  assert.equal(r.lodgeNetworkReadbacks.length,4);assert(r.lodgeNetworkReadbacks.every(x=>x.boot.contextOfflineRequested&&x.boot.serviceWorker===true&&x.boot.status===200&&x.observed.lease===true&&x.observed.profileSeed===seed&&x.observed.profileGenerator===r.scope.generator));assert.equal(r.lodgeNetworkBoots[0].documentSha256,r.lodgeNetworkBoots[1].documentSha256);assert.equal(r.lodgeNetworkBoots[1].originClosed,'ECONNREFUSED');
  const [warm,cold]=r.browserCustody.launches;same([warm.label,cold.label],['warm','cold']);assert(warm.closedMs<cold.startedMs);for(const l of [warm,cold])for(const f of l.sessions)assert.equal((await read(f.sha256)).length,f.bytes);await read(cold.historySha256);
  same(r.inward.completed.map(x=>x.point),r.route);same(r.outward.completed.map(x=>x.point),r.route.toReversed());assert(r.inward.completed.concat(r.outward.completed).every(x=>x.reached.onGround&&x.reached.seed===seed));assert.equal(r.route.length,plan.access.routePoints);assert.equal(hash(r.route),plan.access.routeSha256);
  assert.equal(r.visitorLodge.rooms.length,3);same(r.visitorLodge.rooms.map(x=>x.room),plan.access.rooms);assert.equal(r.visitorLodge.inactiveFixtures.length,5);same(r.visitorLodge.inactiveFixtures,plan.access.fixtures);assert(r.visitorLodge.inactiveFixtures.every(x=>!x.workingMechanics));assert.equal(r.visitorLodge.whole.length,2);
  const owners=r.ownerCoverage.keys;assert.equal(owners.length,12);for(const [j,shot] of r.visitorLodge.whole.entries()){same(shot.view,plan.camera.views[j]);same(shot.view,camera.camera.views[j]);assert.equal(shot.view.countable.length,12);assert.equal(shot.view.ineligible.length,0);assert.equal(shot.view.compositionEnvelope.corners,1961*8);assert.equal(shot.held.length,5);assert.equal(new Set(shot.held.map(x=>x.frame)).size,5);for(const f of shot.held)assert(f.pose.onGround&&!f.pose.creative&&owners.every(k=>f.drawn.includes(k)&&f.resident.includes(k))&&!f.pending.some(k=>owners.includes(k)));assert(shot.raster.preFrame<shot.raster.postFrame);assert.equal(shot.raster.image.width,596);assert.equal(shot.raster.image.height,369)}
  for(const [name,pin] of Object.entries(c.images)){assert.equal(p.images[name],pin);const b=await read(pin);same([...b.subarray(0,8)],[137,80,78,71,13,10,26,10]);}
  assert.equal(Object.keys(c.images).length,9);assert.equal(r.worker.release,r.release);assert.equal(r.worker.count,2109);assert(Object.keys(manifest.assets).length>=2109);
 }
 for(const [check,ref]of Object.entries(prefab.evidence)){assert.equal(ref.artifactSha256,check==='visual'?proof.directReviewSha256:proof.sourceReviewSha256);}
 const mounted=buildReviewedHearthOverlay(source.blueprint,version,{},buildHearthsDoorSuccessor);assert.equal(mounted.staticPlacements.length,1961);
 return {pins:[...pins],source,payload,mounted};
}
export function highcragTransport({source,payload,ports}){const catalog=structuredClone(ports.catalog),geometry={...ports.geometry};assert(!catalog.sources.some(x=>x.canonicalId===id||x.version===version));assert(!catalog.geometry.records.some(x=>x.canonicalId===id||x.version===version));assert(!Object.hasOwn(geometry,version));const old=source.source;catalog.sources.push({...old,version,placements:1961,sourceSelection:'bounded',alphaStructuralRepair:source.blueprint.architecturalIdentity.alphaStructuralRepair});catalog.geometry.records.push({canonicalId:id,version,sourcePath:old.sourcePath,sourceExport:old.sourceExport,sourceBlob:old.sourceBlob,producerId:id,bytes:payload.length});geometry[version]='ordinary-desert-production/services';return {catalog,geometry,payloads:new Map([[version,payload]])};}
