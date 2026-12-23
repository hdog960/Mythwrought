import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {elderwillowBathSanctuary as contract} from '../../src/civilization/original-forest-bathhouses.mjs';
import {settlementLandmarkId} from '../../src/civilization/settlement-identity.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o)),pin=/^[a-f0-9]{64}$/;
export const reviewedForestTownBath=Object.freeze({canonicalId:'r1:bathhouse:enchanted-forest:large:001',sourceVersion:'c06a877f56990a126387edb4966e4cea759c10e2b5f04d76b2351726f364fedc',placementContractSha256:'38dc82db2921049d6d17678c32041589bb76d893b7a5f2168a0b1bfa25fc59fa',nativeRoleSha256:'569dd99e77136295e0cba36729b7111a25223481e03607b3d991121065cff96d'});
const rows=[
 {seed:167826651,region:[3,-4],origin:[2692,8,-2631],pair:'be1120ba6b26324a76289c28eb9539570358f1de29ffe8d6aea38e66b8da24f9',placement:'538911204081396339152acdc57a9e3c5abccb728d37cd7db946fad4835349f2',paving:'9bbd7a981c2ea98486383ff51f56412d1071e0f676e9e0e0a137905e08683c53',manifest:'3bcf181d9714c1c0525ca563bf623596514d681b81b59e664975e9802959bf7a',report:'6b1600e18398d2feb7a5169fabbb977abd5cd4c0bf5d9d3e572c3d08a0a60922',ledger:'84df835221b6465df45bfcc8ef33b08616b9fe3e0f9a8e80d04a82b956c037d5',workday:'3e727640de23a3146fdf714e129677f8111aec2f4416efce8c9c172ef883fc02',front:'807b357f43642e44457901d5084cfad42a1073a788c946bc250d78613e690098',court:'f22887f930d6c7cd918c010ff4d08cc80652f21e155e3c0a9c9f9ffed90a4932',version:'20261222-v1542099',release:'20261222-alpha-elderwillow-town-trial-a',falseCycle:true},
 {seed:17666723,region:[-3,1],origin:[-1870,8,1056],pair:'f4a4b833872f6f6de814d99dbf946ebeb2ea4522fe54a0db89318c96c0bc1cf2',placement:'85b7ee95495e64fa1e1f427c4074f9cc688e743fa7d6175e35080807f5a5fa2a',paving:'74616db35c2296cd2e40757840de19bfaa55af89e706faac82fabe66ad10a2c6',manifest:'872fa0e60935fad03e05be360d0d111bb1acf708beb18fa6537fdffbab268311',report:'49e308ad98b6ae565eb838dfcd898e39f022b894cb0d5eae6f270ce4a6715877',ledger:'05af9d4843b989eadda7e260f6a47dcb82bf95d6e516cdb19593719b64d0cfba',workday:'56a5d1ff4593adbde7ac7d67cbf4b8f518eea5fc5fe7a27f8e81b0d4b18b5405',front:'93760553242ee8cfacedb4b1bf20bfa7f03897e25ffdc9ef870d9a19061c1c7d',court:'2440fe6b4213a61a857cadc2ab0828b50fd8c84d672c7cfe1e5c64a818e6de50',version:'20261222-v1545099',release:'20261222-alpha-elderwillow-second-town-trial-a',disjoint:'ca4fc5ba7cd736fb12075049f44c294b908ffaef40fb97baca0fb6fca261667d'}
];
export const reviewedForestTownBathSitePins=()=>structuredClone(rows);
const exactWorker=(w,scope,plot,restored)=>{
 assert.deepEqual([w?.id,w?.registrationRevision,w?.placementRevision,w?.intent,w?.restored,w?.actor?.grounded],[scope.site+':'+contract.key+':bath-attendant',1,1,'attend-bathing-court',restored,true]);
 const t=contract.routeOffset.at(-1).map((v,i)=>v+plot.origin[i]);assert(Math.hypot(w.actor.position[0]-t[0],w.actor.position[2]-t[2])<=.18&&Math.abs(w.actor.position[1]-t[1])<=.025);
};
const stance=(p,target,seed)=>assert(p?.onGround&&p.creative===false&&p.seed===seed&&Math.hypot(p.x-target[0]-.5,p.z-target[2]-.5)<=.18&&Math.abs(p.feet-target[1])<=.025);
/** Exact reviewed original ONLY. First retained report has successful free service,
 * actual independent cold worker captured after an inapplicable commerce-cycle
 * assertion timed out; do not call that old harness a full GL pass. */
export async function verifyReviewedForestTownBath({entry,prefab,sites,readArtifact}){
 const src=reviewedForestTownBath;
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes,hash(entry.placement)],[src.canonicalId,src.sourceVersion,'enchanted-forest','bath-attendant',['town'],src.placementContractSha256]);
 assert.deepEqual(entry.source,{path:'src/building-pool/roadmap-1b/m2-next-regions.mjs',blob:'d318f16bb801398a0d25a740d154ce243d5bd587'});
 assert.equal(prefab.subject.role,entry.role);assert.equal(prefab.evidence.authoredRole.artifactSha256,src.nativeRoleSha256);
 assert(sites.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2&&typeof readArtifact==='function');
 const bytes=async p=>{assert.match(p,pin);const b=await readArtifact(p);assert(b&&sha(b)===p,'Exact authentic Elderwillow artifact pin differs '+p);return Buffer.from(b);},read=async p=>JSON.parse(await bytes(p));
 const native=JSON.parse(gunzipSync(await bytes(src.nativeRoleSha256))),n=native.results.find(r=>r.canonicalId===src.canonicalId&&r.sourceVersion===src.sourceVersion);
 assert.deepEqual([contract.canonicalId,contract.sourceVersion,contract.occupation,contract.publicService,n.state,n.turns,n.workday.occupation,n.workday.liveCoverage,n.workday.route,n.workday.visitor.cell,n.workday.verifiedMovementTicks,n.fixtureOverrides],[src.canonicalId,src.sourceVersion,'bath-attendant','bathhouse','native-compatible',0,'bath-attendant',true,contract.routeOffset,contract.publicCell,[1302,1302],[]]);
 assert.equal(hash(n.placement),src.placementContractSha256);
 const roofPin='4d5a918ed961fe43b7cbb6ef0ff375e91a8aa9731150b7c9ea5bf12628c62a74';assert.equal(prefab.evidence.renderBudget.artifactSha256,roofPin);assert.equal(prefab.evidence.visual.artifactSha256,rows[1].front);const roof=await read(roofPin);assert.equal(roof.sourceVersion,src.sourceVersion);assert.equal(roof.roofCount,829);assert.equal(roof.sites.length,2);
 const result=[];
 for(const r of rows){
  const scope={site:['civ','surface-v1',r.seed,...r.region].join(':'),seed:r.seed,generator:'mythwrought-world-ascension-v120'},plot={canonicalId:src.canonicalId,sourceVersion:src.sourceVersion,origin:r.origin,turns:0};
  const site=sites.find(s=>s.scope.site===scope.site);assert(site,'Missing independent actual Forest Town bath');const s=site.scope,e=site.evidence;
  assert.deepEqual([s.site,s.seed,s.generator,s.classification,s.biome,s.origin,s.turns,s.placementAuthority,s.servicePath,s.placementSha256,s.pavingSha256,s.runtimeDependenciesSha256],[scope.site,scope.seed,scope.generator,'town','enchanted-forest',plot.origin,0,'ordinary','ordinary',r.placement,r.paving,r.manifest]);
  assert.deepEqual([e.bearing.artifactSha256,e.road.artifactSha256,e.gameplay.artifactSha256,e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256],[r.pair,r.pair,r.report,r.report,r.report]);
  const [pair,report,manifest]=await Promise.all([read(r.pair),read(r.report),read(r.manifest)]);await bytes(r.front);await bytes(r.court);
  assert.deepEqual(pair.scope,scope);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));assert.deepEqual([sha(pair.placement),sha(pair.paving)],[r.placement,r.paving]);
  const stage=openVillagePlacementStage(pair.paving,scope).stage;assert.deepEqual(stage.plots,[plot]);assert.equal(stage.road.length,3);
  const roofSite=roof.sites.find(x=>x.site===scope.site);assert.deepEqual([roofSite.pairSha256,roofSite.placementSha256,roofSite.pavingSha256,roofSite.origin,roofSite.authoredRoofCells,roofSite.stagedExactWoodRoofCells,roofSite.missing],[r.pair,r.placement,r.paving,r.origin,829,829,[]]);
  const expectedHeld={receipt:{placementSha256:r.placement,pavedStageSha256:r.paving,plots:[plot]},physical:stage.road.map(()=>71),owners:Object.fromEntries(Object.entries(stage.staged).map(([k,v])=>[k,hash(v)]))};
  assert.deepEqual([report.scope,report.plot,report.manifest,report.nativePin,report.placementSha256,report.pavingSha256,report.errors,report.candidateOnly,report.admitted],[scope,plot,r.manifest,r.pair,r.placement,r.paving,[],true,false]);assert.deepEqual(report.held,expectedHeld);assert.deepEqual(report.warm.held,expectedHeld);
  assert.equal(manifest.version,r.version);assert.deepEqual([report.version,report.activation.ok,report.activation.release,report.activation.count],[r.version,true,r.release,1615]);for(const [asset,p] of Object.entries(report.activation.pins))assert.equal(manifest.assets[asset],p);
  exactWorker(report.bathWorkday,scope,plot,false);const target=contract.publicCell.map((v,i)=>v+plot.origin[i]);stance(report.bathStance,target,r.seed);stance(report.coldStance,target,r.seed);
  const mark={id:settlementLandmarkId(scope.site,contract.key),kind:'institution',x:target[0]+.5,y:target[1],z:target[2]+.5,label:contract.building};
  assert.deepEqual(report.action,{label:'Use the bathing court',once:true,message:'You use the staffed bathing court at '+contract.building+'.',price:null});assert.deepEqual(report.landmark,mark);assert.deepEqual(report.warm.landmark,mark);
  assert.deepEqual(report.freeBath,{ledgerSha256:r.ledger,unchangedLedger:true,commerceActions:0});assert.deepEqual([report.initialLedger,report.warm.ledgerSha256,report.warm.workdaySha256,report.originClosed],[r.ledger,r.ledger,r.workday,'ECONNREFUSED']);
  assert(report.steps.some(x=>x.msg==='actual free staffed bathing court used and exact navigation landmark persisted')&&report.steps.some(x=>x.msg==='normal Settings Save verified')&&report.steps.some(x=>x.msg==='stopped-origin cold reopened exact saved free-service ledger, landmark and workday'));
  const c=report.custody,[warm,cold]=c.launches;assert.deepEqual(c.launches.map(x=>x.label),['warm','cold']);assert(warm.closedMs<cold.startedMs&&cold.closedMs>cold.startedMs&&cold.responses.some(x=>x.status===200&&x.serviceWorker&&x.url===c.origin+'/?alpha-preview'));
  assert(report.coldPersisted.exactOwners&&report.coldPersisted.exactLedger&&report.coldPersisted.exactInitialWorkday);
  if(r.falseCycle){
    assert.equal(report.ok,false);assert.equal(report.installed,false);assert.match(report.error,/^page.waitForFunction: Timeout 20000ms exceeded\./);
    exactWorker(report.failedWorker,scope,plot,true);assert.equal(report.failedWorker.completedCycles,undefined);assert.equal(report.bathWorkday.completedCycles,undefined);assert.equal(report.actualFailureState.health,100);stance(report.actualFailureState.pose,target,r.seed);
  }else{
    assert(report.ok&&report.installed&&report.cold.exactOwners&&report.cold.exactLedger&&report.cold.exactLandmark&&report.cold.exactInitialWorkday&&report.cold.offline&&report.cold.glError===0&&report.cold.contextLost===false);
    exactWorker(report.cold.worker,scope,plot,true);assert.equal(report.cold.recoveredWorker,report.cold.worker.id);
    const d=await read(r.disjoint);assert.deepEqual([d.placement,d.paving,d.plots,d.gateCellCount,d.supportCount,d.gateSupportEditHits,d.heldEditHits,d.sourceTreeEdits],[r.placement,r.paving,[plot],236,8,[],[],82]);result.push(r.disjoint);
  }
  result.push(r.report,r.pair,r.manifest);
 }
 return result;
}
