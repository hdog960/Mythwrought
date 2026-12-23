import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex'), json=v=>hash(JSON.stringify(v));
const id='r4:library:snow:medium:01';
const version='2c80c30e7d6e27954e9006f9e27cdf6309f7443339302a063f5cdc23758ea611';
const seal='4be8591ffbfd6620e3092df6d9d562b8b9a7f1a9e9d2d0a4eab3da6e1e843591';
const rows=[
  [1417612859,[-1,2],[-333,12,1918],'7f48630597d305fbc27533c188f8044eb4561aa0392d12f00c3c6324e1f9e7b5','7371324e1b2b57e0a254784437a8e1ab750c6b6f7721b61de83552e1692ef694'],
  [1775983142,[-9,4],[-6547,12,3301],'4752d2572fe4962dac21e789c168221156e01d5092d5c76f84d058cc3f559a9b','2ac086b384c30e0105f14f6f44457819648c337a7e15160cadecf5e7a8c62729'],
];
export function verifyReviewedSnowLibrary({entry,sites,readArtifact}){
  assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes],
    [id,version,'snow','librarian',['city']]);
  assert.deepEqual(entry.source,{path:'src/building-pool/roadmap-4b/m1-exemplars.mjs',blob:'d6b64c19f2a76099fbeb80954e644d57d09d076b'});
  assert.equal(json(entry.placement),'fc7f5acbfb523e7b75d6d1c2c2fee064d1edb97b2f2a70edf1a78f2b7c531394');
  assert.equal(sites.length,2);assert.equal(typeof readArtifact,'function');
  const read=pin=>{const b=readArtifact(pin);assert(b);assert.equal(hash(b),pin);return JSON.parse(b);};
  return rows.map(([seed,region,origin,np,rp])=>{
    const n=read(np),r=read(rp), scope={site:['civ','surface-v1',seed,...region].join(':'),seed,generator:'mythwrought-world-ascension-v120'};
    const plot={canonicalId:id,sourceVersion:version,origin,turns:0};
    assert.deepEqual([n.scope,r.scope,n.site.classification,n.site.biome,n.canonicalId,n.sourceVersion,n.origin,n.turns],
      [scope,scope,'city','snow',id,version,origin,0]);
    assert.deepEqual([r.ok,r.pin,r.plot,r.officialBase,r.officialStage,r.version,r.manifest,r.installedCandidateQA,r.naturallyDiscovered,r.approval,r.errors],
      [true,np,plot,'29f4b34df36183dddcca7409f35479a4a548716d','20261222-v1518001','20261222-v1518099',seal,true,false,false,[]]);
    assert(consecutiveVillageRoadStages(n.placement,n.paving,scope));
    const p=openVillagePlacementStage(n.placement,scope).stage,q=openVillagePlacementStage(n.paving,scope).stage;
    const placement=hash(n.placement),paving=hash(n.paving);
    assert.deepEqual([p.plots,q.plots,n.placementSha256,n.pavingSha256,r.placementSha256,r.pavingSha256],
      [[plot],[plot],placement,paving,placement,paving]);
    assert(q.road.length>0);assert.equal(n.noHallOverlap.checked,true);
    const banks=Object.fromEntries(Object.entries(q.staged).map(([k,v])=>[k,json(v)]));
    assert.deepEqual(Object.keys(banks).sort(),['base','profile','pack2','manual14','pack5','pack3'].sort());
    assert.deepEqual(r.held.owners,banks);assert.deepEqual(r.saved,r.held);assert.deepEqual(r.cold,r.saved);
    assert.deepEqual(r.saved.receipts,{placementSha256:placement,pavedStageSha256:paving,plots:[plot]});
    assert.deepEqual(r.coldBytesVerified,{owners:true,journal:true,workday:true});
    assert.deepEqual(r.saved.physical,q.road.map(()=>71));
    assert.deepEqual(r.custody.launches.map(x=>x.label),['warm','cold']);
    assert(r.custody.launches[0].closedMs<r.custody.launches[1].startedMs);
    assert(r.custody.launches[1].responses.every(x=>x.serviceWorker===true));
    assert.equal(r.originClosed,'ECONNREFUSED');assert(r.workday.length>0);
    assert(r.steps.some(s=>s.phase==='Settings Save verified'));
    assert(r.walks.length===4&&r.walks.every(w=>w.completed.length&&w.completed.every(x=>x.reached.onGround===true&&x.reached.seed===seed)));
    assert.equal(r.journal.state.run.status,'completed');assert.equal(r.journal.state.placement,placement);
    assert.deepEqual(r.journal.receipts.map(q=>q.request.source),['adventure:quest:accept','adventure:school:study','adventure:quest:complete']);
    const {catalogue,reading,route}=n.physicalLibrary.stockLibrarianStation;
    assert.equal(route.length,20);assert.equal(n.physicalLibrary.original.fixtures.length,8);
    assert.deepEqual([r.journal.state.classroom.point,r.journal.state.observation.point,r.journal.state.review.point],[catalogue,reading,catalogue]);
    const staff=[r.workerAtCatalogue,r.workerAtReadingRoom,r.workerReturned,r.coldWorker];
    assert.deepEqual(staff.slice(0,3).map(x=>x.intent),['tend-catalogue','tend-reading-hall','tend-catalogue']);
    assert(staff.every(x=>x.id===scope.site+':library:librarian'&&x.actor.grounded&&x.registrationRevision===1&&x.placementRevision===1));
    assert.equal(r.coldWorker.restored,true);
    const s=sites.find(x=>x.scope.site===scope.site);assert(s,'missing independent reviewed Snow Library site');
    const {scope:b,evidence:e}=s;
    assert.deepEqual([b.seed,b.generator,b.classification,b.biome,b.placementAuthority,b.servicePath,b.origin,b.turns,b.placementSha256,b.pavingSha256,b.runtimeDependenciesSha256],
      [seed,scope.generator,'city','snow','ordinary','ordinary',origin,0,placement,paving,seal]);
    assert.deepEqual([e.bearing.artifactSha256,e.road.artifactSha256,e.gameplay.artifactSha256,e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256],
      [np,np,rp,rp,rp]);
    return rp;
  });
}
