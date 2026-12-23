import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex'), hashJSON=v=>hash(JSON.stringify(v));

const id='r4:civic-hall:snow:medium:01', version='e104fbaae7a122bb862c2a42a37701403c107106982b13a8616c7455cc1f6efc';
const install='Mythwrought-Snow-Hall-Installed-1517/';
const rows=[
  ['Mythwrought-SnowCity-612-QA/snow-hall-city-turn2-274.json','de401781ed3f02f6896f7f00d9c5b7c4353d11e744dba1b6fb30e1f4e27d8ef1','first','2d73e6788c598e74e735fba1a651e2a9a36a6500b616f40c4a148cdcdab08b1b',1417612859,[-1,2],[-286,10,1869]],
  ['Mythwrought-SnowHall-Independent-1517/hall-1775983142-primary-turn2.json','229e03d73a96199c6d3937377f048acf78629e71971b2fe7e70fa96a72e151d5','second','9a45fbb5d9bffb2e2ed7ef234627612fa801db13d5e572d02206ebf30898739d',1775983142,[-9,4],[-6550,10,3444]],
];
const addonPin='b09dc10db4740060e8b1a822a0634813713855783aeb49836b07bd2f143da32a';
export function verifyReviewedSnowCivicHall({ entry, sites, readArtifact }) {
assert.equal(typeof readArtifact,'function');
assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes],[id,version,'snow','civic-clerk',['city']]);
assert.equal(sites.length,2);
const read=(_name,pin)=>{const bytes=readArtifact(pin);assert(bytes);assert.equal(hash(bytes),pin);return JSON.parse(bytes)};
const addon=read(install+'hall-first-cold-addendum.json',addonPin);
const checks=rows.map(([n,np,caseId,rp,seed,region,origin])=>{
  const n0=read(n,np), r=read(install+'hall-clerk-'+caseId+'-exercise/report.json',rp);
  const scope={site:['civ','surface-v1',seed,...region].join(':'),seed,generator:'mythwrought-world-ascension-v120'};
  const {accepted:a}=n0;
  assert.deepEqual([n0.scope,r.scope],[scope,scope]);
  assert.deepEqual([n0.site.classification,n0.site.biome,n0.canonicalId,n0.sourceVersion],['city','snow',id,version]);
  assert.deepEqual([r.installedCandidateQA,r.naturallyDiscovered,r.approval,r.errors,r.pin],[true,false,false,[],np]);
  const plot={canonicalId:id,sourceVersion:version,origin,turns:2};
  assert.deepEqual(r.plot,plot);assert.deepEqual(n0.contract.orientations,[2]);
  const placement=hash(a.placement),paving=hash(a.paving);
  assert.deepEqual([r.placementSha256,r.pavingSha256,a.placementSha256,a.pavingSha256],[placement,paving,placement,paving]);
  assert(consecutiveVillageRoadStages(a.placement,a.paving,scope));
  const p=openVillagePlacementStage(a.placement,scope).stage,q=openVillagePlacementStage(a.paving,scope).stage;
  assert.deepEqual(p.plots,[plot]);assert.deepEqual(q.plots,[plot]);assert(q.road.length>0);
  const ownerDigests=Object.fromEntries(Object.entries(q.staged).map(([k,v])=>[k,hashJSON(v)]));
  assert.deepEqual(Object.keys(ownerDigests).sort(),['base','profile','pack2','manual14','pack5','pack3'].sort());
  assert.deepEqual(r.held.owners,ownerDigests); assert.deepEqual(r.saved,r.held); assert.deepEqual(r.cold,r.saved);
  assert.deepEqual(r.saved.receipts,{placementSha256:placement,pavedStageSha256:paving,plots:[plot]});
  assert(r.walks.length>0&&r.walks.every(w=>w.completed.length>0&&w.completed.every(x=>x.reached.onGround===true&&x.reached.seed===seed)));
  assert.equal(r.journal.state.run.status,'completed');
  assert(r.steps.some(x=>x.phase==='Settings Save verified'));assert.equal(r.originClosed,'ECONNREFUSED');
  assert.deepEqual([r.workerAtRecords.intent,r.workerAtCouncil.intent,r.workerReturned.intent],['staff-municipal-records','attend-council','staff-municipal-records']);
  assert([r.workerAtRecords,r.workerAtCouncil,r.workerReturned].every(x=>x.actor.grounded&&x.id===scope.site+':civic-hall:clerk'));
  let actor;
  if(caseId==='first'){
    assert.equal(r.ok,false);
    assert.deepEqual([addon.ok,addon.linkedFirstReportSha256,addon.scope,addon.stage,addon.banks,addon.journalSha,addon.workdaySha],[true,rp,scope,r.saved.receipts,ownerDigests,r.journalSha,hashJSON(r.workday)]);
    assert(addon.originRefusedBeforeLaunch&&addon.originRefusedAfter&&addon.noWarmReplay&&addon.noNativeRestore);
    assert(addon.actor.actualActor.grounded);actor=addon.actor;
  }else{
    assert.equal(r.ok,true);assert.deepEqual(r.coldBytesVerified,{owners:true,journal:true,workday:true});
    assert(r.coldWorker.actor.grounded);actor=r.coldWorker;
  }
  assert.deepEqual([actor.id,actor.registrationRevision,actor.placementRevision,actor.restored],[r.workerReturned.id,r.workerReturned.registrationRevision,r.workerReturned.placementRevision,true]);
  assert.deepEqual([p.staged.pack3,q.before.pack3,q.staged.pack3],[p.staged.pack3,p.staged.pack3,p.staged.pack3]);
  return {scope,plot,nativeReportSha256:np,installedReportSha256:rp,...(caseId==='first'&&{linkedOfflineAddendumSha256:addonPin}),placement,paving,
    installedBuild:{version:r.version,manifest:r.manifest},ownerDigests,roadCells:q.road.length,placementContractSha256:hashJSON(n0.contract),walks:r.walks.map(x=>x.completed.length),
    journal:r.journalSha,workday:hashJSON(r.workday),restoredClerk:true,naturallyDiscovered:false};
});
assert.notEqual(checks[0].scope.seed,checks[1].scope.seed);
assert.equal(checks[0].placementContractSha256,checks[1].placementContractSha256);
for(const p of checks){
 const s=sites.find(s=>s.scope.site===p.scope.site);
 assert(s,'missing reviewed Snow clerk site');
 const {scope:q,evidence:e}=s;
 assert.deepEqual([q.seed,q.generator,q.classification,q.biome,q.origin,q.turns,q.placementAuthority,q.servicePath,q.placementSha256,q.pavingSha256,q.runtimeDependenciesSha256],
  [p.scope.seed,p.scope.generator,'city','snow',p.plot.origin,2,'ordinary','ordinary',p.placement,p.paving,p.installedBuild.manifest]);
 assert.equal(hashJSON(entry.placement),p.placementContractSha256);
 assert.deepEqual([e.bearing.artifactSha256,e.road.artifactSha256,e.gameplay.artifactSha256,e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256],
  [p.nativeReportSha256,p.nativeReportSha256,p.installedReportSha256,p.installedReportSha256,p.linkedOfflineAddendumSha256??p.installedReportSha256]);
}
return checks.map(p=>[p.installedReportSha256,p.linkedOfflineAddendumSha256??p.installedReportSha256]);
}