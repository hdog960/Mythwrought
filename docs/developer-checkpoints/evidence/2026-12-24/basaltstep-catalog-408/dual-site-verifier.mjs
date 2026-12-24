import assert from'node:assert/strict';
import {createHash} from'node:crypto';
import {regionalLivestockFeedBarns,livestockFeedItem} from'../../src/civilization/rimecroft-feed-stock.mjs';
import {rimecroftFeedTerms} from'../../src/civilization/rimecroft-feed-commerce.mjs';
import {barnProductionForStockPolicy} from'../../src/age-of-discovery/commerce-settlement.mjs';
import {checkLivestockFeedLedger,checkLivestockFeeding} from'./reviewed-livestock-feed-barn-job.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from'../../src/civilization/placement-stage.mjs';
import {settlementClassAtRegion,settlementRegionContains,settlementBiomeAt} from'../../src/civilization/site-discovery.mjs';
import {routePosition} from'../../src/civilization/workplace-citizen.mjs';
import {saveFingerprint} from'../../src/persistence.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v));
export const regionalFeedBarnFor=entry=>regionalLivestockFeedBarns.find(w=>w.canonicalId===entry?.canonicalId&&w.sourceVersion===entry?.sourceVersion);
export async function verifyReviewedRegionalFeedBarn({entry,prefab,sites,readArtifact}){
 const w=regionalFeedBarnFor(entry);assert(w&&typeof readArtifact==='function');assert.deepEqual([entry.role,entry.biome,entry.classes],['barn-worker',w.canonicalId.split(':')[2],['village']]);assert.equal(prefab.evidence.authoredRole.artifactSha256,entry.sourceVersion);assert(sites.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2);
 const bytes=async p=>{assert.match(p??'',/^[a-f0-9]{64}$/);const b=await readArtifact(p);assert(b&&sha(b)===p);return Buffer.from(b);},json=async p=>JSON.parse(await bytes(p));
 const basis=await json(prefab.evidence.structure.artifactSha256),native=await json(basis.archivedPhysicalSha256),n0=native.results.find(x=>x.canonicalId===w.canonicalId&&x.sourceVersion===w.sourceVersion);
 assert(n0?.state==='native-compatible'&&n0.workday?.derivedFromOriginalRooms);assert.deepEqual(n0.workday.route,w.routeOffset);
 const policy=w.stockPolicyRevision,production=barnProductionForStockPolicy(policy),terms={...rimecroftFeedTerms,merchantId:w.canonicalId,placementVersion:w.sourceVersion,stockPolicyRevision:policy,catalogRevision:'civ:'+w.key+':wares-v1',valuationRevision:'adventure:ad5:'+w.key+'-v1'},barn={workplace:w,policy,production,terms,item:livestockFeedItem.id,biome:entry.biome,classes:entry.classes};
 assert.deepEqual(production,{canonicalId:w.canonicalId,itemId:livestockFeedItem.id,capacity:8,foundingLots:8});assert(basis.siteArtifacts?.length===2);
 const pins=[],fed=[];
 for(const {scope:s,evidence:e} of sites){
  const a=basis.siteArtifacts.find(x=>x.site===s.site);assert(a);const pairPin=e.bearing.artifactSha256,rp=e.gameplay.artifactSha256,mp=s.runtimeDependenciesSha256;
  assert.deepEqual([e.road.artifactSha256,e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256],[pairPin,rp,rp]);
  const [pair,r,m,n,ledger,dayRaw,visual]=await Promise.all([json(pairPin),json(rp),json(mp),json(a.native),json(a.ledger),bytes(a.workday),json(a.visual)]);
  const scope={site:s.site,seed:s.seed,generator:s.generator},plot={canonicalId:w.canonicalId,sourceVersion:w.sourceVersion,origin:s.origin,turns:w.turns};
  const [seed,rx,rz]=s.site.split(':').slice(2).map(Number);assert(seed===s.seed&&settlementClassAtRegion(seed,rx,rz)==='village'&&settlementRegionContains(rx,rz,s.origin[0],s.origin[2])&&settlementBiomeAt(s.origin[0],s.origin[2],seed)===entry.biome);
  assert.deepEqual([s.classification,s.turns,s.placementAuthority,s.servicePath],['village',w.turns,'ordinary','ordinary']);assert.deepEqual([pair.scope,r.scope,r.plot,r.role],[scope,scope,plot,w]);assert(r.verified&&r.jobReady&&r.candidateOnly&&!r.admitted&&!r.errors.length&&r.saved==='World edits verified and saved');
  assert(n.ok&&!n.admitted&&n.authority==='detached-only'&&n.pairSha256===pairPin&&n.source.placementContractSha256===hash(entry.placement));
  const p=openVillagePlacementStage(pair.placement,scope).stage,q=openVillagePlacementStage(pair.paving,scope).stage;assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));assert.deepEqual([p.plots,q.plots],[[plot],[plot]]);
  assert.deepEqual([sha(pair.placement),sha(pair.paving),hash(p.before),r.pairSha256,r.manifestSha256],[s.placementSha256,s.pavingSha256,s.baselineSha256,pairPin,mp]);
  assert.deepEqual(r.nativeWorkers.map(x=>x.contract),[w]);assert.deepEqual(r.warmOwners.receipt,{placementSha256:s.placementSha256,pavedStageSha256:s.pavingSha256,plots:[plot]});assert.deepEqual(r.warmOwners.road,q.road.map(()=>71));
  const norm=raw=>{const v=JSON.parse(raw);return{...v,edits:[...v.edits].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3])}};assert.deepEqual(r.warmOwners.banks,{base:hash(norm(q.staged.base[0])),...Object.fromEntries(Object.entries(q.staged).filter(([k])=>k!=='base').map(([k,v])=>[k,hash(v)]))});
  const {parts,feeds}=checkLivestockFeedLedger(ledger,scope,plot,barn);const env=JSON.parse(dayRaw),day=JSON.parse(env.payload),route=w.routeOffset.map(v=>v.map((x,i)=>x+plot.origin[i])),station=route.at(-1),live=r.barnWorkday,pub=w.publicCell.map((v,i)=>v+plot.origin[i]+(i===1?0:.5));
  assert.equal(env.checksum,saveFingerprint(env.payload));assert.deepEqual([day.id,day.placement,day.movement.completedCycles],[scope.site+':'+w.key+':barn-worker',s.placementSha256,1]);assert(routePosition(day.movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]));assert(live.id===day.id&&live.actor.grounded&&live.completedCycles===1&&live.intent===w.intents.rest[w.publicShift]&&Math.hypot(live.actor.position[0]-station[0],live.actor.position[2]-station[2])<=.18&&Math.abs(live.actor.position[1]-station[1])<=.025);assert(r.barnStance.onGround&&!r.barnStance.creative&&Math.hypot(r.barnStance.x-pub[0],r.barnStance.z-pub[2])<.18);
  assert(r.cold.originState==='ECONNREFUSED'&&r.cold.sameWorker&&r.cold.exactOwners&&r.cold.offline&&r.cold.glError===0&&!r.cold.contextLost);assert.deepEqual([r.cold.ledgerSha256,r.cold.workdaySha256],[a.ledger,a.workday]);
  if(feeds.length){assert.equal(feeds.length,1);const animal=checkLivestockFeeding({feed:feeds[0],parts,saved:(await bytes(a.roster)).toString(),cold:(await bytes(a.coldRoster)).toString()});assert.equal(animal.animalId,r.actualOwned.entity.id);assert(r.actualOwned.entity.alive&&r.actualOwned.owner==='player'&&!r.actualOwned.creative&&r.actualOwned.receipt===null);fed.push(animal);pins.push(a.roster,a.coldRoster);}else assert(!a.roster&&!a.coldRoster);
  assert(visual.ok&&visual.visualOnly&&!visual.errors.length&&visual.priorReportSha256===rp&&visual.pairSha256===pairPin&&visual.manifestSha256===mp);assert.deepEqual(visual.scope,scope);const f=visual.frames.find(x=>x.pin===a.facade);assert(f?.witness.healthy&&f.witness.expected.length&&!f.witness.missing.length&&!f.witness.pending.length&&!f.witness.notDrawn.length);await bytes(a.facade);await bytes(a.counter);assert.match(m.assets['./src/civilization/rimecroft-feed-stock.mjs'],/^[0-9a-f]{64}$/);pins.unshift(rp);pins.push(pairPin,mp,a.native,a.ledger,a.workday,a.visual,a.facade,a.counter);
 }
 assert(fed.length>=1,'Actual owned animal feed proof required');return [...new Set(pins)];
}
