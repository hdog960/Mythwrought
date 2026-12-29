import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {openGlimmerhookRoofSuccessor,id,successor as version,contractPin as contract,proposalPin,roofBearing} from './pending-glimmerhook-roof-successor.mjs';
import * as pinnedSources from './pinned-builder-sources.mjs';
import {requireVisitorLodge} from './approved-visitor-lodges.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o)),same=assert.deepEqual;
export const directPin='bfefd66a20274c3b58f062f0523b563252556e0c25d2c99621f2d302bc089434',ownerPin='09dcd460560776a5863190ae78f01d1a10f4a942b0c00425a7084498a93d9ccd',finalPin='2df3c05c557d815afddd4fbe62a0414ff3baf2f6253fdd9015831a77901d4bb7';
const expected=[
 ['B','civ:surface-v1:1417612859:177:142',1417612859,[136252,9,109374],45,8,'6d55e5f4f892b25bf7c12dd5c105fb32d8cc853c12bd59e39a40e70c68304ac7','728721bb4cdd5b4cfac71ab5e10fd2f86bae2e377220641d71a0ca521cc21d86','2b441ccff267d51aa4508ec8276543a3631627a37c1368fc7e13c64af338920d'],
 ['A2','civ:surface-v1:1518278573:213:60',1518278573,[163994,10,46376],43,13,'4305c5ade3fafe7476580e10d37b8dd72e1cfea238d3bbb91946287978a2e167','a082565941c68f4ff6d08a061bf79a79a0dbda1b7c92fd3f08e075c6150747af','6ba73a2f7bc82f67a6aab785bf710324484bf6714a3c05940a6c3a51565c4580']
];
export async function verifyReviewedGlimmerhook({entry,prefab,sites,proof,readArtifact,builder}){
 same([entry.canonicalId,entry.sourceVersion,entry.role,entry.classes,entry.biome,hash(entry.placement)],[id,version,'passive-public-access',['village'],'enchanted-forest',contract]);
 const pins=new Set(),read=async p=>{assert.match(p,/^[a-f0-9]{64}$/);const b=Buffer.from(await readArtifact(p));assert.equal(sha(b),p);pins.add(p);return b},json=async p=>JSON.parse(await read(p));
 const source=await openGlimmerhookRoofSuccessor({builder,proposalBytes:await read(proposalPin),pinnedSources,placementModule:await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')))});
 same(source.contract,entry.placement);requireVisitorLodge(source.blueprint,source.contract);const payload=Buffer.from(JSON.stringify(source.blueprint));same(payload,await read(version));assert.equal(source.blueprint.placements.length,2074);same(roofBearing(source.blueprint),{roof:519,disconnected:[]});
 const direct=await json(directPin),owner=await json(ownerPin);await json(finalPin);same([direct.acceptedBy,direct.version,direct.contract,direct.ownerReview,direct.official],['Dot root',version,contract,ownerPin,false]);same(direct.sourceRoofBearing,{roof:519,disconnected:[]});same([owner.revision,owner.head],[1469,'bf34058f77e341caae6eba292ca61b0e2afd20e8']);assert.equal(sites.length,2);assert.equal(direct.sites.length,2);assert.equal(proof.sites.length,2);
 assert.equal(prefab.subject.prefabDependenciesSha256,finalPin);for(const [k,v]of Object.entries(prefab.evidence))assert.equal(v.artifactSha256,k==='visual'?directPin:finalPin);
 for(const [i,s]of sites.entries()){
  const [label,site,seed,origin,routeLength,owners,reportPin,pairPin,nativePin]=expected[i],d=direct.sites[i],p=proof.sites[i];same([d.label,d.site,d.report,p.report,p.pair,p.native],[label,site,reportPin,reportPin,pairPin,nativePin]);
  const r=await json(reportPin),pair=await json(pairPin),native=await json(nativePin),o=owner.sites[i];
  same([r.scope.site,r.scope.seed,r.plot.origin,r.plot.turns,r.plot.canonicalId,r.plot.sourceVersion,r.contractSha256],[site,seed,origin,0,id,version,contract]);
  same([o.label,o.res.owner,o.res.version,o.res.site,o.res.seed,o.res.origin,o.res.pairSha256,o.res.nativeReportSha256],[label,id,version,site,seed,origin,pairPin,nativePin]);
  assert.equal(o.res.rootReview.foreign,0);assert.equal(o.res.rootReview.geometrySha256,o.res.reviewedGeometrySha256);
  same([pair.scope.site,pair.scope.seed,native.scope.site,native.scope.seed],[site,seed,site,seed]);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));const placement=openVillagePlacementStage(pair.placement,pair.scope).stage,paved=openVillagePlacementStage(pair.paving,pair.scope).stage;assert(paved.road.length>0&&placement.plots.some(x=>x.canonicalId===id&&x.sourceVersion===version));same(r.expected,[sha(pair.placement),sha(pair.paving)]);
  same([s.scope.site,s.scope.seed,s.scope.origin,s.scope.turns,s.scope.classification,s.scope.biome,s.scope.placementAuthority,s.scope.servicePath,s.scope.placementSha256,s.scope.pavingSha256,s.scope.baselineSha256,s.scope.runtimeDependenciesSha256],[site,seed,origin,0,'village','enchanted-forest','ordinary','ordinary',...r.expected,hash(placement.before),r.manifestPin]);same(Object.values(s.evidence).map(x=>x.artifactSha256),[pairPin,pairPin,reportPin,reportPin,reportPin]);
  assert(r.ok&&r.errors.length===0&&r.actualInstalled);same(r.before,r.saved);same(r.saved,r.cold);same(r.cold.occupancy,{count:2074,roof:519,failures:[],ok:true});same(r.cold.banks,r.expectedBanks);same(Object.keys(r.expectedBanks),['base','profile','pack2','manual14','pack5','pack3']);
  same([r.settingsSave,r.originClosed,r.role.kind,r.role.worker,r.role.priceCoins,r.role.rooms.length,r.role.fixtures.length],['World edits verified and saved','ECONNREFUSED','passive-public-access',false,null,3,4]);assert(r.role.fixtures.every(x=>!x.workingMechanics));assert.equal(r.health.length,16);assert(r.health.every(x=>x.ready&&x.health===100&&x.healthAuthority==='canonical'&&x.observerReady));
  assert.equal(r.route.length,routeLength);same(r.inward.completed.map(x=>x.point),r.route);same(r.outward.completed.map(x=>x.point),r.route.toReversed());assert(r.inward.completed.concat(r.outward.completed).every(x=>x.reached.onGround&&!x.reached.creative&&x.reached.seed===seed));
  assert(r.network.length===2&&r.network.every(x=>x.offlineTransport&&x.serviceWorker&&!x.navigatorOnline));assert.equal(r.network[0].htmlSha256,r.network[1].htmlSha256);
  const [warm,cold]=r.browserCustody.launches;same([warm.label,cold.label],['warm','cold']);assert(warm.closedMs<cold.startedMs);for(const l of [warm,cold])for(const f of l.sessions)assert.equal((await read(f.sha256)).length,f.bytes);await read(cold.historySha256);
  const play=await json(d.playVerification),views=await json(d.viewsVerification),inv=await json(d.inventoryVerification);
  assert(play.ok&&play.workerFree&&play.offlineServiceWorker&&play.canonicalHp100Checks===16&&play.matchingSaveBanks===6&&play.groundedEachDirection===routeLength&&play.reportSha256===reportPin&&!play.admitted);for(const pin of [play.inputPin,play.dispatchSha256,play.goPin,play.healthPlanPin,play.manifestPin,play.custodySha256])await read(pin);
  assert(views.strictExteriorWitnessesVerified&&views.health===100&&views.sourceVersion===version&&views.pairSha256===pairPin&&views.physicalRows===2074&&views.owners.length===owners&&views.views.length===2);assert(inv.ok&&inv.records.length===3);for(const rec of inv.records){assert(rec.check.ok&&rec.check.count===2074&&rec.check.roof===519&&rec.check.failures.length===0);await read(rec.sha256)}
  for(const shot of views.views){assert.equal(shot.directOwners,owners);assert.equal(shot.consecutive.length,4);assert(shot.consecutive.every((n,j,a)=>j===0||n===a[j-1]+1));assert(shot.bracket[0]>shot.consecutive[3]&&shot.bracket[1]>shot.bracket[0]&&shot.fifthFrame>shot.bracket[1]);const receipt=await json(shot.receiptSha256);assert.equal(receipt.imageSha256,shot.imageSha256);assert.equal(receipt.countable.length,owners);assert.equal(receipt.fifth.compositionEnvelope.corners,2074*8);}
  for(const [name,img] of Object.entries(d.images)){const b=await read(img.sha256);same([...b.subarray(0,8)],[137,80,78,71,13,10,26,10]);if(name.startsWith('whole'))assert(views.views.some(x=>x.imageSha256===img.sha256))}
  assert.equal(d.images['settings-save.png'].ruling,'opaque menu only, no independent image credit');if(i===0){assert.equal(d.images['room-cold.png'].ruling,'original failed scenic draw, preserved');const sup=await json(p.supplement);assert(sup.ok&&!sup.saveInvoked&&!sup.originalChanged&&!sup.qualificationCredit&&sup.priorReportSha256===reportPin);assert(d.images['B-cold-supplement/settled.png'].ruling.includes('visual only'));}
  for(const pin of p.health) await json(pin);assert.equal(p.health.length,16);
 }
 const mounted=buildReviewedHearthOverlay(source.blueprint,version,{},buildHearthsDoorSuccessor);assert.equal(mounted.staticPlacements.length,2074);return {pins:[...pins],source,payload,mounted};
}
export function glimmerhookTransport({source,payload,ports}){const catalog=structuredClone(ports.catalog),geometry={...ports.geometry};assert(!catalog.sources.some(x=>x.canonicalId===id||x.version===version));assert(!catalog.geometry.records.some(x=>x.canonicalId===id||x.version===version));assert(!Object.hasOwn(geometry,version));const old=source.source;catalog.sources.push({...old,version,placements:2074,sourceSelection:'bounded',alphaStructuralRepair:source.blueprint.architecturalIdentity.alphaStructuralRepair});catalog.geometry.records.push({canonicalId:id,version,sourcePath:old.sourcePath,sourceExport:old.sourceExport,sourceBlob:old.sourceBlob,producerId:id,bytes:payload.length});geometry[version]='ordinary-desert-production/services';return {catalog,geometry,payloads:new Map([[version,payload]])};}


