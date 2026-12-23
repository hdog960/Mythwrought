// Typed receiver for a staffed livestock-feed barn (today: Rimecroft Forked Hay Depot). Narrow and read-only.
// It reads the real stock bytes, not report claims: the exported site gameplay ledger, the saved worker workday
// envelope and (where an animal ate) the saved creature roster envelope, each from the normal Save and from an
// independent stopped-origin cold. Both independent ordinary Snow Villages must show the stock worker's durable
// first cycle at its station, the one-feed restock and a real buy-sell-buy at 120/80/120, with the exact same
// ledger and workday bytes after cold. Feed consumption is the item's own mechanic: at least one site must show
// a stock feed debit receipt and the same owned cow or horse carrying that receipt and its nourishment timer
// unchanged across Save and cold. Other creatures in the roster are not compared. Nothing here writes, approves
// or claims canonical-roster readiness.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {livestockFeedItem,rimecroftFeedPolicy,rimecroftFeedProduction,rimecroftFeedWorkplace} from '../../src/civilization/rimecroft-feed-stock.mjs';
import {rimecroftFeedTerms} from '../../src/civilization/rimecroft-feed-commerce.mjs';
import {barnProductionForStockPolicy} from '../../src/age-of-discovery/commerce-settlement.mjs';
import {livestockFeedSource,readLivestockFeedIntent,validRimecroftFeedBinding} from '../../src/age-of-integration/livestock-feed-intent.mjs';
import {draftLivestockFeedRoster} from '../../src/mobs/livestock-feed-roster-draft.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,readVillageCohortPlacements} from '../../src/civilization/placement-stage.mjs';
import {matchesPrimarySettlementBiome,settlementClassAtRegion} from '../../src/civilization/site-discovery.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),pin=/^[a-f0-9]{64}$/;
const generator='mythwrought-world-ascension-v120',generation='combined-civ-placement-v1';
export const siteSchema='mythwrought.livestock-feed-barn-site.v1';
export const livestockFeedBarns=Object.freeze([Object.freeze({workplace:rimecroftFeedWorkplace,policy:rimecroftFeedPolicy,
  production:rimecroftFeedProduction,terms:rimecroftFeedTerms,item:livestockFeedItem.id,biome:'snow',classes:['village']})]);
export const livestockFeedBarnFor=entry=>livestockFeedBarns.find(b=>b.workplace.canonicalId===entry?.canonicalId&&
  b.workplace.sourceVersion===entry?.sourceVersion);
const tradePlan=[['buy',120],['sell',80],['buy',120]];
const ledgerScope=scope=>['world:'+scope.seed+':'+scope.site,generator,generation];
const asScope=parts=>({worldId:parts[0],profileId:parts[1],generation:parts[2]});
function envelope(raw){
  const e=JSON.parse(raw);assert(typeof e.payload==='string'&&saveFingerprint(e.payload)===e.checksum,'Corrupt save envelope');
  return JSON.parse(e.payload);
}

/** Exported stock gameplay ledger for one site: placement, offer, one restock, buy-sell-buy, optional feed debits. */
export function checkLivestockFeedLedger(ledger,scope,plot,barn=livestockFeedBarns[0]){
  const parts=ledgerScope(scope),{merchantId,itemId}=barn.terms;
  assert.deepEqual(JSON.parse(ledger.scope),parts,'Ledger is not this site');
  const state=JSON.parse(ledger.state);
  assert.equal(state.settlement,scope.site);
  assert([state.merchantOffer,...(state.additionalMerchants??[]).map(r=>r.binding)].some(o=>
    validRimecroftFeedBinding(asScope(parts),state.settlement,o?.terms)),'No stock feed offer in ledger');
  assert(ledger.receipts.filter(r=>r.request.source==='civ:placement').some(r=>
    JSON.stringify(readVillageCohortPlacements(r.request.evidence,r.outcome))===JSON.stringify([plot])),'Ledger placement differs');
  const restocks=ledger.receipts.filter(r=>r.request.source==='civ:commerce:restock');
  assert.equal(restocks.length,1,'Exactly one worker restock');
  assert.deepEqual(JSON.parse(restocks[0].outcome),{kind:'adventure-merchant-restock',merchantId,itemId,cycle:1,quantity:1});
  const actions=ledger.receipts.filter(r=>r.request.source==='civ:commerce:action');
  assert.equal(actions.length,3,'Expected one buy, one sell and one buy');
  let last=restocks[0].revision;
  for(const [i,[side,units]] of tradePlan.entries()){
    const r=actions[i],out=JSON.parse(r.outcome),req=JSON.parse(r.request.evidence);
    assert(r.revision>last,'Trades out of order');last=r.revision;
    assert(out.kind==='adventure-trade'&&out.merchantId===merchantId&&out.itemId===itemId&&out.side===side&&out.quantity===1&&
      out.currencyRef==='adventure:coin'&&out.totalUnits===units,'Trade '+(i+1)+' is not the approved '+side+' at '+units);
    assert(req.merchantId===merchantId&&req.itemId===itemId&&req.side===side&&req.quantity===1&&req.expectedTotalUnits===units&&
      req.expectedStockPolicyRevision===barn.policy&&req.expectedCatalogRevision===barn.terms.catalogRevision&&
      req.expectedValuationRevision===barn.terms.valuationRevision&&req.scope?.worldId===parts[0]&&req.scope?.profileId===parts[1],'Trade request differs');
  }
  const a=state.merchantAccount;
  assert.deepEqual([a?.wallet,a?.funds,a?.stock,a?.lastSupplyCycle],[840,1160,0,1],'Account is not the real buy-sell-buy');
  const feeds=ledger.receipts.filter(r=>r.request.source===livestockFeedSource);
  for(const r of feeds){
    const intent=readLivestockFeedIntent(r.request,asScope(parts)),out=JSON.parse(r.outcome);
    assert(intent&&r.revision>last&&r.revision===r.request.expectedRevision+1&&r.claim==='feed:'+r.request.attemptId&&
      JSON.stringify(out.intent)===JSON.stringify(intent)&&out.itemId===itemId&&out.units===1,'Feed receipt is not a stock debit');
  }
  assert.equal(state.inventory?.stock?.[itemId]??0,1-feeds.length,'Player feed count differs from trades and feeding');
  return {parts,feeds};
}

/** Saved worker workday envelope: same site worker, same placement, one durable cycle, standing at its station. */
export function checkLivestockFeedWorkday(raw,scope,plot,placementSha256,barn=livestockFeedBarns[0]){
  const w=barn.workplace,day=envelope(raw),m=day.movement;
  assert.deepEqual([day.version,day.id,day.placement,m?.completedCycles],[1,scope.site+':'+w.key+':barn-worker',placementSha256,1],
    'Workday is not this site worker after one durable cycle');
  const station=w.routeOffset.at(-1).map((v,i)=>v+plot.origin[i]),p=m.position;
  assert(Math.hypot(p[0]-station[0],p[2]-station[2])<=.18&&Math.abs(p[1]-station[1])<=.025,'Worker is not at its authored station');
  return day;
}

/** Fed animal across Save and cold; other entities may change naturally. A pre-feed roster, if given, must replay. */
export function checkLivestockFeeding({feed,parts,saved,cold,before}){
  const intent=readLivestockFeedIntent(feed.request,asScope(parts));
  const keep=raw=>{const x=envelope(raw),a=x.engine.entities.find(m=>m.id===intent.animalId);
    return {marker:x.livestockFeedReceipt,care:x.livestockCare?.find(([id])=>id===intent.animalId),
      owned:x.tamed.find(([id])=>id===intent.animalId),species:a?.species,alive:Boolean(a&&a.health>0)};};
  const kept=keep(saved);
  assert.deepEqual(kept.marker,{scope:parts,revision:feed.revision,attemptId:intent.attemptId},'Roster does not carry this feed receipt');
  assert(['cow','horse'].includes(kept.species)&&kept.alive&&JSON.stringify(kept.owned)===JSON.stringify([intent.animalId,'player']),
    'Fed animal is not a living player-owned cow or horse');
  assert(kept.care?.[1]>0&&kept.care[1]<=120000,'No nourishment timer from the feed');
  const reopened=keep(cold);
  assert.deepEqual({...reopened,care:kept.care},kept,'Feed receipt or animal identity changed across Save and cold');
  // Nourishment counts down while a real world is running, including after offline reopen.
  assert(reopened.care?.[0]===kept.care[0] && reopened.care[1]>0 && reopened.care[1]<=kept.care[1] && reopened.care[2]===kept.care[2],'Feed timer was lost or increased across Save and cold');
  if(before!==undefined){
    const draft=draftLivestockFeedRoster(before,{intent,receiptRevision:feed.revision},parts,'player');
    assert(draft&&!draft.alreadyApplied,'Pre-feed roster does not replay to this feed');
    assert.deepEqual(keep(draft.raw),{...kept,care:keep(draft.raw).care},'Pre-feed roster replays to another result');
  }
  return {animalId:intent.animalId,species:kept.species};
}

/** Stock verifier entry for prepublish and the qualified writer. Returns the evidence pins it read. */
export async function verifyReviewedLivestockFeedBarn({entry,prefab,sites,readArtifact}){
  const barn=livestockFeedBarnFor(entry),w=barn?.workplace;
  assert(barn,'Not a typed livestock-feed barn');
  assert.deepEqual([entry.role,entry.biome,entry.classes],['barn-worker',barn.biome,barn.classes]);
  assert.deepEqual(barnProductionForStockPolicy(barn.policy),{canonicalId:w.canonicalId,itemId:barn.item,
    capacity:barn.production.capacity,foundingLots:barn.production.foundingLots});
  assert.equal(prefab.subject.role,entry.role);assert.equal(typeof readArtifact,'function');
  assert(sites.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2,'Two independent seeds required');
  const bytes=async p=>{assert.match(p??'',pin);const raw=await readArtifact(p);assert(raw&&sha(raw)===p,'Changed artifact '+p);return Buffer.from(raw);};
  const read=async p=>{const b=await bytes(p);return JSON.parse(b[0]===31?gunzipSync(b):b);};
  const text=async p=>(await bytes(p)).toString();
  const proof=await read(prefab.evidence.authoredRole.artifactSha256),native=await read(proof.archivedPhysicalSha256);
  const n=native.results?.find(r=>r.canonicalId===w.canonicalId&&r.sourceVersion===w.sourceVersion);
  assert(n?.state==='native-compatible'&&n.turns===0&&n.workday?.derivedFromOriginalRooms,'No native stock workday');
  assert.deepEqual(n.workday.route,w.routeOffset);
  assert(n.workday.verifiedMovementTicks?.length===2&&n.workday.verifiedMovementTicks.every(v=>Number.isSafeInteger(v)&&v>0));
  // Job records ride in the authored role packet, as the Snow barn's staffed reports do. Site receipts keep the stock
  // visual walk (checked by prepublish); each job record must name the same exact pair and the same sealed build.
  const records=proof.reservedWitness?.livestockFeedSites;
  assert(Array.isArray(records)&&records.length===2&&new Set(records).size===2,'Two livestock-feed site records required');
  const opened=await Promise.all(records.map(read));
  const result=[...records],fed=[];
  for(const {scope:s,evidence:e} of sites){
    const [,,seed,rx,rz]=s.site.split(':').map(Number);
    assert(seed===s.seed&&s.generator===generator&&settlementClassAtRegion(s.seed,rx,rz)==='village'&&
      matchesPrimarySettlementBiome(s.seed,rx,rz,'snow'),'Not an ordinary Snow Village');
    assert(s.servicePath==='ordinary'&&s.classification==='village'&&s.biome==='snow'&&s.turns===0);
    const scope={site:s.site,seed:s.seed,generator},plot={canonicalId:w.canonicalId,sourceVersion:w.sourceVersion,origin:s.origin,turns:0};
    const matches=opened.filter(r=>r.scope?.site===s.site);assert.equal(matches.length,1,'No single job record for this site');
    const [site]=matches,[pair,walk]=await Promise.all([read(e.bearing.artifactSha256),read(e.gameplay.artifactSha256)]);
    assert(walk.ok&&walk.manifestPin===s.runtimeDependenciesSha256,'Visual walk is not this sealed build');
    assert.deepEqual(pair.scope,scope);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
    assert.deepEqual([sha(pair.placement),sha(pair.paving)],[s.placementSha256,s.pavingSha256]);
    assert.deepEqual(openVillagePlacementStage(pair.paving,scope).stage.plots,[plot]);
    assert.deepEqual([site.schema,site.scope,site.plot,site.pairSha256,site.manifestPin,site.settingsSave,site.originClosed,site.errors],
      [siteSchema,scope,plot,e.bearing.artifactSha256,s.runtimeDependenciesSha256,'World edits verified and saved','ECONNREFUSED',[]],
      'Job record is not this pair, build and finished run');
    assert(site.saved?.ledgerSha256===site.cold?.ledgerSha256&&site.saved.workdaySha256===site.cold.workdaySha256,
      'Cold did not reopen the exact saved ledger and workday');
    const ledger=await read(site.saved.ledgerSha256),{parts,feeds}=checkLivestockFeedLedger(ledger,scope,plot,barn);
    checkLivestockFeedWorkday(await text(site.saved.workdaySha256),scope,plot,s.placementSha256,barn);
    result.push(site.saved.ledgerSha256,site.saved.workdaySha256);
    if(feeds.length){
      assert.equal(feeds.length,1,'One paid feed per proof');
      const rows=[site.saved.rosterSha256,site.cold.rosterSha256,...(site.preFeedRosterSha256?[site.preFeedRosterSha256]:[])];
      const [saved,cold,before]=await Promise.all(rows.map(text));
      fed.push({site:s.site,...checkLivestockFeeding({feed:feeds[0],parts,saved,cold,before})});
      result.push(...rows);
    }else assert(site.saved.rosterSha256===undefined&&site.preFeedRosterSha256===undefined,'Roster evidence without a stock feed receipt');
  }
  assert(fed.length>=1,'No site shows a real owned animal eating paid feed');
  return [...new Set(result)];
}
