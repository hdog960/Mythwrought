import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const id='r3:gatehouse:temperate:small:1',version='012edd5fbbda042dd59aa2451dccf2f231c4b4327cdebbc3b0880caaace6b4f1';
const base='05d6232e3d918248abbf7636f0e41f6b704eec82',seal='13a48a0e109602e748ffbc87768b67ecccd33778cd27347ab017bb57d59a5159';
const rows=[
 [2131249359,[-6,1],[-4130,8,1116],'51b7a8b18372c083c074421d3c1cc8b0fd5fdeb6ad9672df0bd9f164b7876ddf','4c9ae90cf3eb0d1657b230173a156fc0654e0759f701ac1c36f650930a7f89f4'],
 [-1828312652,[3,-2],[2774,9,-1063],'73fe6aa814718092f725f39d3bf843da834b471a2948e0720e0ddf1beee0ed4f','11e55812713e5172c1719c64ee6d3964cca9352866f54200a1a1305b7bc771cf'],
];
// Deliberately fail-closed before the installed reports have each passed independent owner proof.
const installed=["c0bd29744d6ec067d0a7cd3064b97e1faf6e0e9465d094071050b768f7630b4e","8ea0d9f5c7cd00a8644fdcb0a375c0b34fb4cbc5c828cd8519cda3d14068386f"];
export function verifyReviewedTemperateVillageGatehouse({entry,sites,readArtifact}){
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.classes,entry.biome,entry.role],
  [id,version,['village'],'temperate','gatehouse-guard']);
 assert.equal(hash(JSON.stringify(entry.placement)),'d64af17addfd3f96fb767443ea6db20c7dc48dfa547a1969e3180a7c9f68d441');
 assert.deepEqual(entry.source,{path:'src/building-pool/master-builder/session29-gatehouses.mjs',blob:'06dad98a9e6123716b5ed4d3d5e0fe9255f628e4'});
 assert.equal(sites.length,2);
 assert.equal(installed.length,2,'Gatehouse requires both independently reviewed installed normal interaction reports');
 const read=pin=>{const b=readArtifact(pin);assert(b);assert.equal(hash(b),pin);return JSON.parse(b);};
 return rows.map(([seed,region,origin,pairPin,dayPin],i)=>{
  const browser=read(installed[i]), pair=read(pairPin), day=read(dayPin);
  const scope={site:['civ','surface-v1',seed,...region].join(':'),seed,generator:'mythwrought-world-ascension-v120'};
  const plot={canonicalId:id,sourceVersion:version,origin,turns:0};
  assert.deepEqual([browser.scope,browser.plot,day.scope,day.plot],[scope,plot,scope,plot]);
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  const stage=openVillagePlacementStage(pair.paving,scope).stage;
  assert.deepEqual(stage.plots,[plot]);assert(stage.road.length>0);
  const place=hash(pair.placement),pave=hash(pair.paving);
  assert.deepEqual([browser.placementSha256,browser.pavingSha256,day.placementSha256,day.pavingSha256],[place,pave,place,pave]);
  assert.deepEqual([day.genuineOptionalNativeReceiver,day.occupantRefused,day.closedReopened,day.sameGuardReopened,day.gatePanels,day.catalogApproval],[true,true,true,true,20,false]);
  assert.deepEqual([browser.ok,browser.officialBase,browser.manifest,browser.version,browser.originClosed,browser.coldBytesBeforeObserver,browser.errors],
   [true,base,seal,'20261222-v1525098','ECONNREFUSED',true,[]]);
  assert.deepEqual([browser.installedCandidateQA,browser.naturallyDiscovered,browser.approval,browser.pin],[true,false,false,pairPin]);
  assert.deepEqual([browser.held.open,browser.closed.open,browser.saved.open,browser.cold.open,browser.coldOpenedGate.open],[true,false,false,false,true]);
  assert.deepEqual(browser.saved,browser.cold);
  const workers=[browser.guardRoom,browser.guardGateway,browser.restored];
  assert(workers.every(w=>w.id===scope.site+':gatehouse:guard'&&w.actor.grounded&&w.registrationRevision===1&&w.placementRevision===1));
  assert.deepEqual(workers.slice(0,2).map(w=>w.intent),['staff-guard-room','watch-gateway']);
  assert.equal(browser.restored.restored,true);assert(browser.day);
  assert(browser.steps.some(s=>s.phase==='normal Settings Save verified'));
  assert.deepEqual(browser.custody.launches.map(a=>a.label),['warm','cold']);
  assert(browser.custody.launches[0].closedMs<browser.custody.launches[1].startedMs);
  assert(browser.custody.launches[1].responses.every(a=>a.serviceWorker===true));
  const s=sites.find(s=>s.scope.site===scope.site);assert(s);
  const {scope:q,evidence:e}=s;
  assert.deepEqual([q.seed,q.generator,q.classification,q.biome,q.origin,q.turns,q.placementAuthority,q.servicePath,q.placementSha256,q.pavingSha256,q.runtimeDependenciesSha256],
   [seed,scope.generator,'village','temperate',origin,0,'ordinary','ordinary',place,pave,seal]);
  assert.deepEqual([e.bearing.artifactSha256,e.road.artifactSha256,e.gameplay.artifactSha256,e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256],
   [pairPin,pairPin,installed[i],installed[i],installed[i]]);
  return [dayPin,installed[i]];
 });
}
