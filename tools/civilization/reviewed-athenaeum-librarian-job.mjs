import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {saveFingerprint} from '../../src/persistence.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {settlementLandmarkId} from '../../src/civilization/settlement-identity.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),hash=x=>sha(JSON.stringify(x));
export const reviewedAthenaeumSource=Object.freeze({
 canonicalId:'r4:library:temperate:medium:01',
 sourceVersion:'f6265cbc23984cb8f5503cbee7d18076e06ef390ca2b9bf4631b31fe4d97c25c',
 placementContractSha256:'4259e2dfbe6c2e558272afe42915b80f5339c3a854584684ce4b51b9c417d7bc',
 path:'src/building-pool/roadmap-4b/m2-healing-library.mjs',blob:'fe3bd70477c9dc87ba02c5b2b3430cc69112fee1',role:'librarian',
});
export const reviewedAthenaeumSitePins=()=>[
 {seed:-1777979795,region:[-7,-3],origin:[-5012,10,-1872],version:'20261222-v1562206',
  pair:'b4d362c2874079bd2ec6a9eb25c662e4162036f093ea0086da752f5c452b0309',
  report:'7da8839ae7c117d3a1d1576a81cbcb6ddeca7386c5974250c2cd4321404a780a',
  native:'b83f10d833b82279c7a0e72c611d72834a9d27d0457e369ad8912e40fcf7d437',
  before:'41df756e398857230f91ef4dfdfa97d08dc94bbaf5e98be93139429d15a1ace7',
  placement:'61d165a3a91e2ce1953277ab1c2208236cec02843c11fa94d380b276e608d5bc',
  paving:'5c55d7eb70a173361b18161d65eb389f29ec0d732fbcf1af350226a8cf0f3e56',
  manifest:'1562420c9307013cf6ea4aed16c1212b09e626456312a7df25209004c11acb31',
  visuals:['e7661458eeba953e38ea7ded7924f07db3f5ad1165cd8ccc2e6bf91db6f5453e','acb32bfa814bdaa8dddcbc76f6849773e00fc03a16890725c9707318dd72c470']},
 {seed:1518278573,region:[-4,4],origin:[-2767,8,3517],version:'20261222-v1562207',
  pair:'412a7618df0a1f47316df4fc793ba4ade7ec42359b9bd19606e43f3bbfa77309',
  report:'d716ff441caaa9b899210702e23ecc220bd839c7a23c0ab909725eb9d17cec6d',
  native:'888a10a8454bddf95499185f6a3c637ae84836a53a46f29bbb75d7f79e43257f',
  before:'110bf8cdac4b118a2a842aef81f8f6bda10c10522e098721763b9d8097754c09',
  placement:'4028461a0f3a474cd171d698bb7e66f294d1801ef433df59c11ee7d8fadf56af',
  paving:'5d1a294a021d63dfcde99aee70b65af94286fbf61e9f1d929be6d2fb99b9d114',
  manifest:'ab0a2775c915a84d27e949a5a2a76a3a196efec8792ba05f4c7526e9afc91729',
  visuals:['80d962d4b2695f229d13054c49ee3aef86ae19698f3e636781f6851f01f4f1be','0a48d86236a9d845077e538dc97a10cfaa5848ad2a7a05884afc660dff5cefc0']},
];

export async function verifyReviewedAthenaeum({entry,prefab,sites,readArtifact}){
 const {canonicalId,sourceVersion,placementContractSha256,path,blob,role}=reviewedAthenaeumSource;
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.classes,entry.role,entry.source,hash(entry.placement)],
   [canonicalId,sourceVersion,'temperate',['town'],role,{path,blob},placementContractSha256]);
 assert.equal(prefab.evidence.authoredRole.artifactSha256,sourceVersion);
 const bytes=async pin=>{const b=await readArtifact(pin);assert.equal(sha(b),pin);return b;};
 const json=async pin=>JSON.parse(await bytes(pin));
 const blueprint=await json(sourceVersion);
 assert.deepEqual([blueprint.id,blueprint.schema,blueprint.type,blueprint.bounds],
  [canonicalId,'mythwrought.building-pool.roadmap-4b.v1','library',[26,10,24]]);
 assert.equal(blueprint.openings.find(o=>o.kind==='entrance').at.join(),'13,2,1');
 assert.equal(sites.length,2);
 const pins=[];
 for(const row of reviewedAthenaeumSitePins()){
   const identity={site:['civ','surface-v1',row.seed,...row.region].join(':'),seed:row.seed,generator:'mythwrought-world-ascension-v120'};
   const end=sites.find(x=>x.scope.site===identity.site);
   assert(end);
   const {scope,evidence}=end;
   assert.deepEqual(scope,{...identity,biome:'temperate',classification:'town',origin:row.origin,turns:0,
     placementAuthority:'ordinary',servicePath:'ordinary',placementSha256:row.placement,pavingSha256:row.paving,
     baselineSha256:row.before,runtimeDependenciesSha256:row.manifest});
   assert.deepEqual(['bearing','road','gameplay','settingsSave','offlineRecovery'].map(k=>evidence[k].artifactSha256),
     [row.pair,row.pair,row.report,row.report,row.report]);
   const [pair,native,report,manifest]=await Promise.all([json(row.pair),json(row.native),json(row.report),json(row.manifest)]);
   assert.deepEqual([pair.scope,native.scope,report.scope],[identity,identity,identity]);
   assert.deepEqual([sha(pair.placement),sha(pair.paving),report.placementSha256,report.pavingSha256],
    [row.placement,row.paving,row.placement,row.paving]);
   assert(consecutiveVillageRoadStages(pair.placement,pair.paving,identity));
   const p=openVillagePlacementStage(pair.placement,identity).stage,q=openVillagePlacementStage(pair.paving,identity).stage;
   const exactPlot={canonicalId,sourceVersion,origin:row.origin,turns:0};
   assert.deepEqual([p.plots,q.plots,report.plot],[[exactPlot],[exactPlot],exactPlot]);
   assert.equal(hash(p.before),row.before);
   assert.deepEqual([native.ok,native.pairSha256,native.pavingCells,native.interiors.rooms.length,native.interiors.fixtures.length,native.nativeLibrarianRoute.length],
      [true,row.pair,q.road.length,5,8,9]);
   assert.deepEqual([report.ok,report.pairSha256,report.version,report.manifestSha256,manifest.version,report.authority,report.admitted,report.errors],
     [true,row.pair,row.version,row.manifest,row.version,'isolated-candidate-only',false,[]]);
   const owners={receipt:{placementSha256:row.placement,pavedStageSha256:row.paving,plots:[exactPlot]},road:q.road.map(()=>71),
     banks:Object.fromEntries(Object.entries(q.staged).map(([k,v])=>[k,hash(v)]))};
   assert.deepEqual(Object.keys(owners.banks).sort(),['base','profile','pack2','manual14','pack5','pack3'].sort());
   assert.deepEqual(report.warmOwners,owners);assert.deepEqual(report.coldOwners,owners);
   assert.equal(report.realWalking.completed.length,23);
   assert(report.realWalking.completed.every(s=>s.reached.onGround===true&&s.reached.seed===row.seed));
   const worker=identity.site+':twin-wing-athenaeum:librarian',staff=[report.commute,report.staffed,report.returned];
   assert(staff.every(x=>x.id===worker&&x.actor.grounded===true&&x.registrationRevision===1&&x.placementRevision===1));
   assert.deepEqual(staff.map(x=>x.intent),['walk-to-reading-room','tend-reading-room','tend-catalogue']);
   assert.equal(report.outsideNoService,null);
   assert.equal(report.visitorSteppedOff.reached.onGround,true);
   const visit=settlementLandmarkId(identity.site,'twin-wing-athenaeum');
   assert.deepEqual([report.visit.id,report.visit.service,report.visit.canonicalId,report.visit.sourceVersion],
      [visit,'library-visit',canonicalId,sourceVersion]);
   const [x,y,z]=report.visit.point;
   assert.deepEqual(report.saved.landmark,{id:visit,kind:'institution',x:x+.5,y,z:z+.5,label:'Twin-Wing Athenaeum'});
   assert.deepEqual(report.cold,report.saved);
   const schedule=JSON.parse(report.saved.workday),state=JSON.parse(schedule.payload);
   assert.equal(saveFingerprint(schedule.payload),schedule.checksum);
   assert.deepEqual([state.id,state.placement],[worker,row.placement]);
   assert.deepEqual(report.coldActors.citizens,[worker]);assert.equal(report.coldActors.tradeAvailable,false);
   assert.equal(report.coldActors.phase,'reopened');
   const [warm,cold]=report.custody.launches;
   assert.deepEqual(report.custody.launches.map(k=>k.label),['warm','cold']);
   assert(warm.closedMs<cold.startedMs&&cold.startedMs<cold.closedMs&&cold.responses.every(e=>e.serviceWorker===true));
   assert(report.steps.some(s=>s.phase==='normal Settings Save retained exact worker schedule and real visitor record'));
   assert(report.steps.some(s=>s.phase==='independent stopped-origin cold restored same worker, visit and six owner banks'));
   assert.deepEqual([report.exterior,report.hud],row.visuals);
   await Promise.all(row.visuals.map(bytes));
   pins.push(row.report,row.pair,row.native,row.manifest);
 }
 return pins;
}
