import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const h=x=>createHash('sha256').update(Buffer.isBuffer(x)||typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const sha=x=>/^[a-f0-9]{64}$/.test(x??'');
export const sunveilId='r2:temple:desert:small:01',sunveilOriginal='e5dc753821e305376db4fb1cee92207b6f7d4af57f2d9f875b60886b1ac040a0',sunveilVersion='5ca9737558377becb8c85707abf2926ac3b97c8d7fb96636878d78052391cfa0';
export const sunveilRole='self-service Astral Communion sanctuary';
export const sunveilEvidence=Object.freeze([
 Object.freeze({site:'civ:surface-v1:1775983142:-8:-1',pair:'0c6c38835023b182a33797800febadf43529e74780ceea948b5c37d6ded4402c',native:'1f32a3793aaf077b0f6674bee2a4b8b78cb2422cb14284f66a023a3b23b2c585',installed:'124b2a93324e794389165805793bf29cbe06a426cac5c347f6be6442fd8ea2ce',seal:'3a5a2951d1268eef757d8e28ae39f5dd620145e0f7b4ac09be14abc7921058ed',query:'?alpha-preview&sunveil-338-private-trial',draws:[['sky:-360,-27,0',15600,229824],['sky:-360,-26,0',14208,54432]]}),
 Object.freeze({site:'civ:surface-v1:1417612859:6:2',pair:'18011f27e973db2b2c80cbb8a3a34376056c491fada2fcf5ccad4c216e31c731',native:'d278869be330e908c192a34dd5b8f07183fc8556fb96b212f09d1c31d34a37d0',installed:'5640ad0eb8c93985e1bb6a6e8134c48d00c4c3adad4162de38a28d700b6d9229',seal:'88da6bf173a03a6e837bfefab2380b5acbced3be04d587f78bec2aa8d78e7e6d',query:'?alpha-preview&sunveil-second-private-trial',draws:[['sky:308,122,0',15924,270648],['sky:308,122,0',15924,270648]]}),
]);
export async function verifySunveilOwnerSite(site,readArtifact){
 const pin=sunveilEvidence.find(r=>r.site===site);assert(pin,'foreign Sunveil scope');
 const bytes=async digest=>{assert(sha(digest));const b=Buffer.from(await readArtifact(digest));assert.equal(h(b),digest);return b;};
 const [pair,n,w,manifest]=await Promise.all([pin.pair,pin.native,pin.installed,pin.seal].map(async p=>JSON.parse(await bytes(p))));
 const scope=n.scope;assert.equal(scope.site,site);assert.equal(n.physicalSuccessor,sunveilVersion);assert.equal(n.native,'paired-cold');assert.equal(n.road.length,10);
 assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));assert.deepEqual([h(pair.placement),h(pair.paving)],[n.placementSha256,n.pavingSha256]);
 const P=openVillagePlacementStage(pair.placement,scope).stage,R=openVillagePlacementStage(pair.paving,scope).stage,plot=P.plots[0];
 assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.turns,R.road.length],[sunveilId,sunveilVersion,0,8]);assert.equal(P.plots.length,1);
 for(const [phase,field,frames] of [['actual-approved-passages','passages',[44,44]],['actual-grounded-stairs','stairs',[45,62]]]){
  const records=n.phases.filter(p=>p.phase===phase);assert.equal(records.length,2);
  for(const record of records){const list=record[field];assert.equal(list.length,2);
   assert(list.every(p=>p.forward.ok&&p.reverse.ok&&p.forward.frames===frames[0]&&p.reverse.frames===frames[1]));
   if(field==='passages')assert.equal(record.reached,144);}
 }
 assert.deepEqual([w.scope,w.plot,w.priorNativePairSha256,w.priorNativeReportSha256,w.manifestSha256,w.privateOnly,w.admitted,w.verified,w.errors],
 [scope,plot,pin.pair,pin.native,pin.seal,true,false,true,[]]);
 assert.equal(w.settingsSave,'World edits verified and saved');assert.equal(w.originClosed,'ECONNREFUSED');assert(sha(w.religionSha256));assert.equal(w.religionSha256,w.coldReligionSha256);
 assert.deepEqual(w.before,w.saved);assert.deepEqual(w.cold,w.saved);
 assert.deepEqual(w.saved.banks,Object.fromEntries(Object.entries(R.staged).map(([k,v])=>[k,h(v)])));
 assert.deepEqual(w.saved.receipt,{placementSha256:n.placementSha256,pavedStageSha256:n.pavingSha256,plots:[plot]});
 assert.deepEqual(w.saved.roads,R.road.map(()=>71));assert.equal(w.saved.altar.variant,'runesworn-stone-altar');assert.equal(w.saved.oak,4);
 assert.deepEqual(w.saved.altar.anchor,plot.origin.map((x,i)=>x+[7,3,14][i]));
 const counts={'actual-road-entrance-and-nave':20,'to-center-aisle':5,'passage-0':8,'passage-1':8,'center-rear-aisle':2,'stair-0':8,'stair-1':8,'astral-altar-approach':1,'return-to-road':26,'cold-road-and-altar':27};
 for(const [leg,count] of Object.entries(counts)){const r=w.legs[leg];assert.equal(r.completed,count);assert.equal(r.stops.length,count);assert.equal(r.blocked,null);}
 const png=async row=>{const b=await bytes(row.sha256);assert(b.length>1024&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));};
 for(const part of ['front-close-roof','rear-close-roof','interior','altar']){
  const actual=w[part],g=actual.witness;assert(g.ready&&g.n>=4&&g.pose.onGround&&!g.pose.creative);
  assert.deepEqual([g.missing,g.pending,g.faults],[[],[],[]]);await png(actual);
 }
 const views=[w['front-close-roof'],w['rear-close-roof']];
 for(const [i,[key,bytes,references]] of pin.draws.entries())assert(views[i].witness.brick.some(r=>r.key===key&&r.bytes===bytes&&r.references===references&&r.drawn));
 const drawn=new Set(views.flatMap(g=>g.witness.drawn));assert(views[0].required.every(k=>drawn.has(k)));
 const q=w.browserCustody,app=q.origin+'/'+pin.query;
 assert.match(q.origin,/^http:\/\/127\.0\.0\.1:[1-9][0-9]*$/);
 assert.equal(q.schema,'mythwrought.sunveil-exact-query-browser-custody.v1');assert(sha(q.launcherSha256));
 assert.deepEqual(q.launches.map(r=>r.label),['warm','cold']);
 const [warm,cold]=q.launches;assert(cold.startedMs>warm.closedMs);
 assert.deepEqual(cold.history.rows.map(r=>r.url),[q.origin+'/preboot',app,app]);
 assert.deepEqual(cold.sessions.map(r=>r.visits),[[q.origin+'/preboot',app],[app]]);
 assert(cold.responses[0].serviceWorker);
 assert.equal(manifest.version,site===sunveilEvidence[0].site?'20261223-v1562398':'20261223-v1562399');
 return {scope,plot,baselineSha256:h(P.before),placementSha256:n.placementSha256,pavingSha256:n.pavingSha256,road:R.road.map(r=>r.at),pin,visuals:Object.fromEntries(['front-close-roof','rear-close-roof','interior','altar'].map(k=>[k,w[k].sha256])),coldKind:'standard-private-exact-query'};
}
export async function bindSunveilExactApprovedSource({builder,readArtifact}){
 const [{openPinnedBuilderSources},{resolve},{pathToFileURL},{prepareSunveilStructuralSource}]=await Promise.all([
 import('./pinned-builder-sources.mjs'),import('node:path'),import('node:url'),import('../../src/civilization/sunveil-sanctuary-source-receiving.mjs')]);
 const frozen=await openPinnedBuilderSources(builder),original=frozen.sources.get(sunveilId);
 assert.equal(original?.version,sunveilOriginal);
 assert.equal(original.sourcePath,'src/building-pool/roadmap-2b/legacy-temples.mjs');
 assert.equal(frozen.git('rev-parse',original.sourceRef+':'+original.sourcePath),original.sourceBlob);
 const b=await frozen.inherited.inspectBlueprint(sunveilId,sunveilOriginal);assert.equal(h(b),sunveilOriginal);
 assert.deepEqual(Buffer.from(JSON.stringify(b)),Buffer.from(await readArtifact(sunveilOriginal)));
 const prepared=await prepareSunveilStructuralSource(b,sunveilOriginal);assert.equal(prepared.sourceVersion,sunveilVersion);
 assert.equal(prepared.covenant,'divinity:covenant:astral-communion');assert.equal(prepared.workers,0);
 const payload=Buffer.from(JSON.stringify(prepared.blueprint));assert.equal(h(payload),sunveilVersion);assert.deepEqual(payload,Buffer.from(await readArtifact(sunveilVersion)));
 const {createTradeFixtureContract}=await import(pathToFileURL(resolve(builder,'tools/building-pool/fixture-placement-contracts.mjs')));
 const placement=createTradeFixtureContract(prepared.blueprint,{sourceVersion:sunveilVersion,turns:0,maxFoundationCells:3000});
 assert.equal(h(placement),'09436143b691ee882d9e552e9446eb307242f531c23bdc7483e65edbb92e4890');
 return {source:{...original,version:sunveilVersion,sourceSelection:'bounded'},payload,placement,builderHead:frozen.builderHead,builderTree:frozen.builderTree};
}
export const scopeForSunveil=r=>({...r.scope,classification:'village',biome:'desert',origin:r.plot.origin,turns:0,baselineSha256:r.baselineSha256,runtimeDependenciesSha256:r.pin.seal,placementSha256:r.placementSha256,pavingSha256:r.pavingSha256,placementAuthority:'ordinary',servicePath:'ordinary'});
export async function validateSunveilExactWriter({entry,sites,prefab,readArtifact,builder}){
 const bound=await bindSunveilExactApprovedSource({builder,readArtifact});
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.role,entry.biome,entry.classes,entry.placement,entry.source],
 [sunveilId,sunveilVersion,sunveilRole,'desert',['village'],bound.placement,{path:bound.source.sourcePath,blob:bound.source.sourceBlob}]);
 const closure=Buffer.from(await readArtifact(entry.prefabDependenciesSha256));assert.equal(h(closure),entry.prefabDependenciesSha256);
 const q=JSON.parse(closure);assert.equal(q.schema,'mythwrought.sunveil-two-private-seals-v1');assert.deepEqual(q.privateSeals,sunveilEvidence.map(r=>r.seal));assert.equal(q.genericRendererOnly,true);
 const lineage=Buffer.from(await readArtifact(prefab.evidence.authoredRole.artifactSha256));assert.equal(h(lineage),prefab.evidence.authoredRole.artifactSha256);
 const l=JSON.parse(lineage);assert.deepEqual([l.original,l.successor,l.covenant,l.workers,l.sourceRef,l.sourceBlob],[sunveilOriginal,sunveilVersion,'divinity:covenant:astral-communion',0,bound.source.sourceRef,bound.source.sourceBlob]);
 assert.deepEqual(sites.map(r=>r.scope.site).sort(),sunveilEvidence.map(p=>p.site).sort());
 for(const site of sites){const r=await verifySunveilOwnerSite(site.scope.site,readArtifact);assert.deepEqual(site.scope,scopeForSunveil(r));
  assert.deepEqual(['bearing','road','gameplay','settingsSave','offlineRecovery'].map(g=>site.evidence[g].artifactSha256),[r.pin.native,r.pin.native,r.pin.installed,r.pin.installed,r.pin.installed]);}
 return bound;
}
