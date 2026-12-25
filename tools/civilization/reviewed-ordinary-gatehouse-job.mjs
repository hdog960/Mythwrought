import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {snowSmallGatehouseGateSource,mountainSmallGatehouseGateSource,forestSmallGatehouseGateSource,temperateSmall2GatehouseGateSource,mountainSmall2GatehouseGateSource} from '../../src/civilization/original-gatehouse-gate.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sources=[snowSmallGatehouseGateSource,mountainSmallGatehouseGateSource,forestSmallGatehouseGateSource,temperateSmall2GatehouseGateSource,mountainSmall2GatehouseGateSource];
export async function verifyReviewedOrdinaryGatehouse({entry,sites,readArtifact}){
 const source=sources.find(s=>s.canonicalId===entry.canonicalId);
 assert(source&&entry.sourceVersion===source.sourceVersion&&entry.role==='gatehouse-guard'&&entry.biome===entry.canonicalId.split(':')[2]);
 assert.deepEqual(entry.classes,['village']);assert.equal(sites.length,2);assert.equal(new Set(sites.map(s=>s.scope.seed)).size,2);
 const read=async pin=>{const b=await readArtifact(pin);assert(b);assert.equal(hash(b),pin);return JSON.parse(b);};
 const seen=new Set(),pins=[];
 for(const {scope:q,evidence:e} of sites){
  const pairPin=e.bearing.artifactSha256,reportPin=e.gameplay.artifactSha256;
  assert.deepEqual([e.road.artifactSha256,e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256],[pairPin,reportPin,reportPin]);
  const pair=await read(pairPin),browser=await read(reportPin);
  const scope={site:q.site,seed:q.seed,generator:q.generator},plot={canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,origin:q.origin,turns:q.turns};
  assert(!seen.has(scope.site));seen.add(scope.site);
  assert.deepEqual([q.classification,q.biome,q.placementAuthority,q.servicePath,q.turns],['village',entry.biome,'ordinary','ordinary',0]);
  assert.deepEqual([browser.scope,browser.plot],[scope,plot]);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  const placed=openVillagePlacementStage(pair.paving,scope).stage;assert.deepEqual(placed.plots,[plot]);assert(placed.road.length>0);
  assert.deepEqual([hash(pair.placement),hash(pair.paving)],[q.placementSha256,q.pavingSha256]);
  assert.deepEqual([browser.placementSha256,browser.pavingSha256,browser.pin,browser.manifest],[q.placementSha256,q.pavingSha256,pairPin,q.runtimeDependenciesSha256]);
  assert.deepEqual([browser.ok,browser.installedCandidateQA,browser.naturallyDiscovered,browser.approval,browser.originClosed,browser.coldBytesBeforeObserver,browser.errors],[true,true,false,false,'ECONNREFUSED',true,[]]);
  assert.deepEqual([browser.held.open,browser.closed.open,browser.saved.open,browser.cold.open,browser.coldOpenedGate.open],[true,false,false,false,true]);assert.deepEqual(browser.saved,browser.cold);
  const workers=[browser.guardRoom,browser.guardGateway,browser.restored];assert(workers.every(w=>w.id===scope.site+':gatehouse:guard'&&w.actor.grounded&&w.registrationRevision===1&&w.placementRevision===1));
  assert.deepEqual(workers.slice(0,2).map(w=>w.intent),['staff-guard-room','watch-gateway']);assert(browser.restored.restored&&browser.day);
  assert(browser.steps.some(s=>s.phase==='normal Settings Save verified'));assert(browser.steps.some(s=>s.phase==='normal stock Place reopened all 20 panels with origin stopped')||browser.steps.some(s=>s.phase.match(/^normal stock Place reopened all \d+ panels with origin stopped$/)));
  assert.deepEqual(browser.custody.launches.map(a=>a.label),['warm','cold']);assert(browser.custody.launches[0].closedMs<browser.custody.launches[1].startedMs);
  assert(browser.custody.launches[1].responses.length>0&&browser.custody.launches[1].responses.every(a=>a.serviceWorker===true));
  pins.push(pairPin,reportPin);
 }
 return pins;
}