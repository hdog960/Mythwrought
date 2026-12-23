import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'),jsha=x=>sha(JSON.stringify(x));
const id='r3:barracks:temperate:small:1',version='678c25a5478f09d3cc9aca928446dd7abfc16c994febaf94dcf2f0b17c031813';
const contract='54e99adabcb0f21a03eafae92ac048aac70f9db8c9ad2f566889957eeb68ee3b';
const parentVersion='019c2b825a161a4fad2230606985c357606da7547188f540089176005ea41a7d';
const successorDelta='86a7f02d4814ab347ce807cf00ca9a5875ac4ed63b4a135b2250735ab6ea6e42';
const qaManifest='62b93309609ed6624a721b56152e4499a550caf39be4ddfd199bbeda26107fd5';
export const reviewedBarracksQaPins=Object.freeze([
 Object.freeze({label:'oakwick',region:[-1,-3],seed:1417612859,origin:[-430,11,-2017],
  native:'e25d67115f19f18fc472cf5601667c395a349f6eba8c40d2ad36f241ff0fb3fc',
  pair:'1fc63bb68a54fb51efc90783b30666bac6f18cb06d638d98ef74c102bb552ae4',
  work:'6c60f88f93fb86062738a58c738a5bc2fa30fad695dffda23f42ee723ab627fd',
  installed:'af35cafffef6b59b54dabb8770027cae8baa828809a14ef5047a46f7075c3a41'}),
 Object.freeze({label:'celandine',region:[-6,1],seed:2131249359,origin:[-4257,10,1143],
  native:'c65f05b8f662a9150e099ec5d31b045a61a7b54b07435bc961c932968fc494ae',
  pair:'499212ac714d2eea06889419f002e3346ba3db9b3437e80f0eb0ae4268739950',
  work:'c8837ee3fc65d6261a7ba732de2f3025b7d65538935523934b79dd1dfdaa3838',
  installed:'6fd27eff445f5be0d58619f3490021ba4062882c12b81d60ad94d58dade82a08'})
]);

/** Validate exact authentic physical and gameplay results without assigning placement authority.
 * These are genuine candidate stages, not a stock selection or Prestige plan. */
export function verifyReviewedBarracksQa({entry,readArtifact}){
 assert.equal(typeof readArtifact,'function');
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes],[id,version,'temperate','barracks-guard',['village']]);
 assert.equal(jsha(entry.placement),contract);
 assert.equal(entry.source.path,'src/building-pool/roadmap-3b/m3-barracks-small-first.mjs');
 assert.equal(entry.source.blob,'6ab087e3ff9af2362cc9e9970bbe90e34ef2b1de');
 const read=pin=>{const data=readArtifact(pin);assert(data,'Missing raw QA artifact '+pin);assert.equal(sha(data),pin);return JSON.parse(data);};
 const geometry=read(version), correction=read(successorDelta);
 assert.equal(geometry.id,id);
 assert.deepEqual([correction.canonicalId,correction.parent,correction.sourceVersion,correction.writes.length],[id,parentVersion,version,170]);
 assert.deepEqual(correction.corrected,{sameMaterialExteriorWallBase:151,exactVerticalPierCells:14,solidWoodPierSeats:5});
 assert(geometry.modules.reduce((n,module)=>n+module.cells.length,0)===4499);
 assert(reviewedBarracksQaPins.every(({installed})=>typeof installed==='string'&&/^[a-f0-9]{64}$/.test(installed)),
   'Successor awaits two separately recovered same-seal installed receipt pins; historical version is not accepted');
 const modes=reviewedBarracksQaPins.map(({label,region,seed,origin,native,pair,work,installed})=>{
  const scope={site:['civ','surface-v1',seed,...region].join(':'),seed,generator:'mythwrought-world-ascension-v120'};
  const plot={canonicalId:id,sourceVersion:version,origin,turns:0};
  const data=read(native),act=read(work),run=read(installed),raw=read(pair);
  const {placement,paving}=raw, expected=[sha(placement),sha(paving)];
  const [a]=data.results;
  assert.deepEqual([data.site.id,data.site.biome,data.site.classification,data.seed,data.generator,data.saveUnchanged,
    data.placementAuthority,data.grantsProductionApproval],[scope.site,'temperate','village',seed,scope.generator,true,'candidate-qa-only',false]);
  assert.deepEqual([a.canonicalId,a.sourceVersion,a.state,a.role,a.accepted.origin,a.accepted.turns,
    a.accepted.stageSha256,a.accepted.pavedStageSha256],[id,version,'native-placement','optional-barracks-guard',origin,0,...expected]);
  assert.deepEqual(a.accepted.interiors.rooms.map(r=>r.id).sort(),['equipment-hall','main-muster','mess-house','north-bunks','officer-post']);
  assert.equal(a.accepted.interiors.guardRoute.length,11);
  assert(a.accepted.interiors.courses.every(l=>l.movementTicks.every(v=>v>0)));
  assert(consecutiveVillageRoadStages(placement,paving,scope));
  const p=openVillagePlacementStage(placement,scope).stage,r=openVillagePlacementStage(paving,scope).stage;
  assert.deepEqual(p.plots,[plot]);assert.deepEqual(r.plots,[plot]);
  assert.deepEqual(p.staged,r.before);
  assert.deepEqual(r.staged.manual14,p.staged.manual14);
  assert.deepEqual(r.staged.constructionFence,p.staged.constructionFence);
  const guard=scope.site+':barracks:guard';
  assert.deepEqual([act.scope,act.plot,act.pairSha256,act.placementSha256,act.pavingSha256,act.guard,act.coldWorkdayExact,
    act.native,act.browser,act.settingsSave,act.catalogApproval],[scope,plot,pair,...expected,guard,true,true,false,false,false]);
  assert.equal(act.onDuty.frames,327);
  assert.deepEqual([run.scope,run.plot,run.pin,run.placementSha256,run.pavingSha256,run.manifestPin,run.version,
    run.exactNativeRoleSha,run.pendingCandidateQA,run.ordinarySelection,run.approval,run.ok,run.errors,run.originClosed],
   [scope,plot,pair,...expected,qaManifest,'20261222-v1525002',work,true,false,false,true,[],'ECONNREFUSED']);
  assert.deepEqual(run.saved,run.cold);
  assert.deepEqual(run.saved.receipts,{placementSha256:expected[0],pavedStageSha256:expected[1],plots:[plot]});
  assert.equal(run.saved.pavers,r.road.length);assert(r.road.length>0);
  for(const [bank,rows] of Object.entries(r.staged)){
   if(bank!=='base')assert.equal(run.saved.banks[bank],jsha(rows));
   assert.equal(run.mounted.banks[bank],jsha(rows));
  }
  const storage=JSON.parse(JSON.parse(run.saved.workday).payload);
  assert.deepEqual([storage.id,storage.placement],[guard,expected[0]]);
  assert.deepEqual(run.walks.map(leg=>leg.completed.length),[46,2,48]);
  assert(run.walks.every(l=>!l.blocked&&l.completed.every(q=>q.reached.seed===seed&&q.reached.onGround===true&&!q.reached.creative)));
  const home=a.accepted.interiors.guardRoute.at(-1);
  assert.deepEqual([run.guardWarm.id,run.guardWarm.intent,run.guardWarm.actor.grounded],[guard,'on-duty',true]);
  assert(Math.hypot(...home.map((value,i)=>value-run.guardWarm.actor.position[i]))<=.18);
  assert.deepEqual([run.coldRestoredGuard.id,run.coldRestoredGuard.registrationRevision,run.coldRestoredGuard.placementRevision,
    run.coldRestoredGuard.restored,run.coldRestoredGuard.actor.grounded],[guard,1,1,true,true]);
  assert(run.steps.some(s=>s.phase==='normal Settings Save'));
  const [warm,cold]=run.custody.launches;assert(warm.closedMs<cold.startedMs&&cold.closedMs&&
    cold.responses.some(v=>v.serviceWorker===true)&&cold.historySha256);
  return {label,scope,plot,placementSha256:expected[0],pavingSha256:expected[1],
    baselineSha256:jsha(p.before),runtimeDependenciesSha256:qaManifest,
    basis:'exact-native-plus-installed-candidate-qa',artifactPins:{native,pair,work,installed},pavers:r.road.length,
    workdaySha256:sha(run.saved.workday),guard,frontFrame:run.frontSha256,guardFrame:run.guardViewSha256};
 });
 assert.notEqual(modes[0].scope.seed,modes[1].scope.seed);
 return {status:'qa-evidence-verified-awaiting-typed-placement-authority-and-prefab-visual',catalogWritable:false,
   approved:false,placementAuthority:null,sites:modes};
}

/** Bind one already owner-pinned typed scope to the complete exact two-site QA custody. */
export function assertReviewedBarracksNativeSite({entry,receipt,readArtifact}){
 const verified=verifyReviewedBarracksQa({entry,readArtifact});
 const a=verified.sites.find(site=>site.scope.site===receipt.scope.site);
 assert(a,'Unrecognized native Barracks site');
 const {scope:q,subject:s,evidence:e}=receipt;
 assert.deepEqual([s.canonicalId,s.sourceVersion,s.role,s.placementContractSha256],[id,version,'barracks-guard',contract]);
 assert.deepEqual([q.site,q.seed,q.generator,q.classification,q.biome,q.origin,q.turns,q.baselineSha256,q.runtimeDependenciesSha256,
   q.placementAuthority,q.servicePath,q.placementSha256,q.pavingSha256,q.prestigePlanSha256,q.prestigeBeforeSha256],
 [a.scope.site,a.scope.seed,a.scope.generator,'village','temperate',a.plot.origin,0,a.baselineSha256,a.runtimeDependenciesSha256,
   'source-bound-native','ordinary',a.placementSha256,a.pavingSha256,undefined,undefined]);
 for(const check of ['bearing','road','gameplay','settingsSave','offlineRecovery']){
  const expected=['bearing','road'].includes(check)?a.artifactPins.native:a.artifactPins.installed;
  assert.deepEqual(e[check],{assertion:check,artifactSha256:expected});
 }
 return a;
}

export function assertReviewedBarracksTypedSites({entry,sites,readArtifact}){
 assert.equal(sites.length,2);
 const verified=sites.map(receipt=>assertReviewedBarracksNativeSite({entry,receipt,readArtifact}));
 assert.equal(new Set(verified.map(a=>a.scope.seed)).size,2);
 return verified.map(a=>a.artifactPins.installed);
}
