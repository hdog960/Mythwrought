import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const h=x=>createHash('sha256').update(Buffer.isBuffer(x)||typeof x==='string'?x:JSON.stringify(x)).digest('hex');
export const hearthRole='self-service Eternal Flame sanctuary';
export const hearthPrivateSeal='cea4f16067cc89ce0c0f8568561a4a58bd6dbb5fb737baf0525a14b61424bece';
export const hearthExactInstalled=Object.freeze([
 Object.freeze({site:'civ:surface-v1:1518278573:1:-1',pair:'b7362542e40d73bd061d24fba238468f668a74d7585b55a2147d23161bdf7d50',native:'6b11addd3f1de7f00a33f58ad93ce480ca0f1f21bae66ffe55715ddb7e9cf4f7',warm:'cee74305a57693bdbf6a016aca5425b80b7b4e735049d25efa955435ffd7bcB5'.toLowerCase(),cold:'1fb925ee63a2ea39970268d7292b5a80aac90e12f727c728cbb6a33dbe6c5217'}),
 Object.freeze({site:'civ:surface-v1:2131249359:-4:4',pair:'85cd21f41ac1524fa5e30590d1e4763d6a03745260339e08e56352a373b5ce95',native:'a9d2fc257bf3e39d762dcf939ff0d28cc6a36885381895cadf7565c501d4003c',warm:'2ef2517bfd0622690b18bb0b7d2cdb149b8a38776152913ab3e4139859471a09',cold:'2ef2517bfd0622690b18bb0b7d2cdb149b8a38776152913ab3e4139859471a09'}),
]);
const key='e33b2a9446b1cd6ba1d9ec0420c6680ad4263292f34f85a4dfe6efcaaf4054fa';
const id='r2:temple:temperate:small:01';
const isSha=x=>/^[a-f0-9]{64}$/.test(x??'');
export async function verifyHearthOwnerSite(site,readArtifact){
 const pin=hearthExactInstalled.find(p=>p.site===site);assert(pin,'foreign Hearth scope');
 const bytes=async digest=>{assert(isSha(digest));const b=Buffer.from(await readArtifact(digest));assert.equal(h(b),digest);return b;};
 const json=async digest=>JSON.parse(await bytes(digest));
 const [pair,n,w,c]=await Promise.all([pin.pair,pin.native,pin.warm,pin.cold].map(json));
 const scope=n.scope;assert.equal(scope.site,site);assert.equal(w.scope.seed,scope.seed);
 assert.equal(n.source.successorSha256,key);assert.equal(n.native,'paired-cold');assert.equal(n.road.length,7);
 assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
 assert.deepEqual([h(pair.placement),h(pair.paving)],[n.placementSha256,n.pavingSha256]);
 const P=openVillagePlacementStage(pair.placement,scope).stage,R=openVillagePlacementStage(pair.paving,scope).stage;
 assert.equal(P.plots.length,1);assert.equal(R.road.length,5);
 const plot=P.plots[0];assert.equal(plot.sourceVersion,key);assert.equal(plot.canonicalId,id);assert.equal(plot.turns,0);
 for(const phase of ['actual-approved-passages','actual-grounded-stairs']){
  const rows=n.phases.filter(p=>p.phase===phase);assert.equal(rows.length,2);
  for(const row of rows)assert((row.stairs??row.passages).every(p=>p.forward.ok&&p.reverse.ok)&&
    (phase!=='actual-approved-passages'||row.reached===122));
 }
 assert.deepEqual([w.scope,w.plot,w.priorNativePairSha256,w.priorNativeReportSha256,w.manifestSha256,w.privateOnly,w.admitted,w.errors],
  [scope,plot,pin.pair,pin.native,hearthPrivateSeal,true,false,[]]);
 assert.deepEqual([w.walked,w.returned,w.settingsSave],[22,22,'World edits verified and saved']);
 assert.equal(w.course.length,22);assert(w.course.every(p=>p.length===3&&p.every(Number.isFinite)));assert(isSha(w.religionSha256));
 assert.deepEqual(w.saved,w.before);
 assert.deepEqual(w.saved.receipt,{placementSha256:n.placementSha256,pavedStageSha256:n.pavingSha256,plots:[plot]});
 assert.deepEqual(w.saved.banks,Object.fromEntries(Object.entries(R.staged).map(([k,v])=>[k,h(v)])));
 assert.deepEqual(w.saved.roads,R.road.map(()=>71));assert.equal(w.saved.oak,4);
 assert.equal(w.saved.altar.variant,'runesworn-stone-altar');
 assert.deepEqual(w.saved.altar.anchor,plot.origin.map((x,i)=>x+[7,3,12][i]));
 for(const name of ['front','altar']){
  const v=w[name];assert(v.required.length>0&&v.witness.ready&&v.witness.n>=4);
  assert.deepEqual(v.witness.missing,[]);assert.deepEqual(v.witness.pending,[]);assert.deepEqual(v.witness.faults,[]);
  if(name==='front')assert(v.required.every(k=>v.witness.drawn.includes(k)));
  assert(v.witness.pose.onGround&&!v.witness.pose.creative);
  const a=await bytes(v.sha256);assert(a.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&a.length>1024);
 }
 if(pin.cold!==pin.warm){
  assert.equal(w.verified,false);assert.match(w.error,/alpha-preview&hearth-334-private-trial/);
  assert.deepEqual([c.schema,c.verified,c.warmAppTabRetired,c.clonedSavedProfileOnly,c.blankStartup,c.originStoppedBeforeAndAfter,c.seal,c.warmReportSha256,c.nativePairSha256],
   ['mythwrought.hearth-closed-save-cold-continuation.v1',true,false,true,true,true,hearthPrivateSeal,pin.warm,pin.pair]);
  assert.equal(c.exactApp,c.origin+'/?alpha-preview&hearth-334-private-trial');
  assert.equal(c.cold.ledgerSha256,w.religionSha256);assert(c.cold.sameActualAltarUi);
  assert.deepEqual([c.cold.receipt,c.cold.banks,c.cold.roads,c.cold.altar,c.cold.oak],
   [w.saved.receipt,w.saved.banks,w.saved.roads,w.saved.altar,w.saved.oak]);
  assert.deepEqual(c.afterHistory.rows.map(r=>r.url),[c.origin+'/preboot',c.exactApp,c.exactApp]);
  assert.deepEqual(c.afterSessions.map(r=>r.visits),[[c.origin+'/preboot',c.exactApp],[c.exactApp]]);
  assert.equal(c.afterSessions[0].sha256,c.warmClosedSessionSha256);assert(c.network.responses[0].serviceWorker);
 }else{
  assert.equal(w.verified,true);assert.equal(w.originClosed,'ECONNREFUSED');
  assert.deepEqual(w.cold,w.saved);assert.equal(w.coldReligionSha256,w.religionSha256);
  const q=w.browserCustody;assert.equal(q.schema,'mythwrought.hearth-exact-query-browser-custody.v1');
  assert.deepEqual(q.launches.map(l=>l.label),['warm','cold']);
  const exact=q.origin+'/?alpha-preview&hearth-334-private-trial';
  assert.deepEqual(q.launches[1].history.rows.map(x=>x.url),[q.origin+'/preboot',exact,exact]);
  assert.deepEqual(q.launches[1].sessions.map(x=>x.visits),[[q.origin+'/preboot',exact],[exact]]);
  assert(q.launches[1].responses[0].serviceWorker);
 }
 return {pin,scope,plot,baselineSha256:h(P.before),placementSha256:h(pair.placement),pavingSha256:h(pair.paving),
   front:w.front.sha256,altar:w.altar.sha256,coldKind:pin.warm===pin.cold?'standard-private-exact-query':'independent-closed-save-continuation'};
}

export async function bindHearthExactApprovedSource({builder,readArtifact}){
 const [{openPinnedBuilderSources},{resolve},{pathToFileURL},{prepareHearthSanctuarySource}]=await Promise.all([
  import('./pinned-builder-sources.mjs'),import('node:path'),import('node:url'),import('../../src/civilization/hearth-open-passages-receiving.mjs')]);
 const frozen=await openPinnedBuilderSources(builder);
 const orig=frozen.sources.get(id),original='c81092bacaf0e51782abb633afda0eedaf1ab2daa36862e27b544ae94d9667dd';
 assert.deepEqual([orig?.version,orig?.sourcePath,orig?.sourceBlob],
  [original,'src/building-pool/roadmap-2b/legacy-temples.mjs','a041465355bc18ed61856715bba4b2861426aef1']);
 assert.equal(frozen.git('rev-parse',orig.sourceRef+':'+orig.sourcePath),orig.sourceBlob);
 const b=await frozen.inherited.inspectBlueprint(id,original);
 assert.equal(h(b),original);assert.equal(h(Buffer.from(await readArtifact(original))),original);
 const prepared=await prepareHearthSanctuarySource(b,original);
 assert.equal(prepared?.sourceVersion,key);assert.equal(prepared.contract.covenant,'divinity:covenant:eternal-flame');
 const payload=Buffer.from(JSON.stringify(prepared.blueprint));assert.equal(h(payload),key);
 assert.deepEqual(payload,Buffer.from(await readArtifact(key)));
 const {createTradeFixtureContract}=await import(pathToFileURL(resolve(builder,'tools/building-pool/fixture-placement-contracts.mjs')));
 const placement=createTradeFixtureContract(prepared.blueprint,{sourceVersion:key,turns:0,maxFoundationCells:3000});
 assert.equal(h(placement),'1c6aa812f335e8de8c460bc9bfa36ad04d0fa8577e12527459ac8bfd596e311c');
 return {source:{...orig,version:key,sourceSelection:'bounded'},payload,placement,builderHead:frozen.builderHead,builderTree:frozen.builderTree};
}

export async function validateHearthExactWriter({entry,sites,prefab,readArtifact,builder}){
 const bound=await bindHearthExactApprovedSource({builder,readArtifact});
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.role,entry.biome,entry.classes,entry.placement,entry.source],
  [id,key,hearthRole,'temperate',['village'],bound.placement,{path:bound.source.sourcePath,blob:bound.source.sourceBlob}]);
 assert.equal(prefab.subject.role,hearthRole);
 assert.deepEqual(sites.map(s=>s.scope.site).sort(),hearthExactInstalled.map(s=>s.site).sort());
 assert.equal(prefab.evidence.authoredRole.artifactSha256,'97dc3c2fbd1d0f28d45b6d045c521e34765fb349a3e19a599fb1e82aaef1646f');
 for(const site of sites){
  const r=await verifyHearthOwnerSite(site.scope.site,readArtifact);
  assert.deepEqual(site.scope,{...r.scope,classification:'village',biome:'temperate',origin:r.plot.origin,turns:0,
   baselineSha256:r.baselineSha256,runtimeDependenciesSha256:hearthPrivateSeal,placementSha256:r.placementSha256,
   pavingSha256:r.pavingSha256,placementAuthority:'ordinary',servicePath:'ordinary'});
  assert.deepEqual(['bearing','road','gameplay','settingsSave','offlineRecovery'].map(g=>site.evidence[g].artifactSha256),
   [r.pin.native,r.pin.native,r.pin.warm,r.pin.warm,r.pin.cold]);
 }
 return bound;
}
