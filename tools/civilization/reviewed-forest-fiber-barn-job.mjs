import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { originalFiberBarns } from '../../src/civilization/original-fiber-barns.mjs';
import { barnProductionForStockPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { openVillagePlacementStage, consecutiveVillageRoadStages, readVillageCohortPlacements } from '../../src/civilization/placement-stage.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o));
export const reviewedForestFiberBarn=Object.freeze({canonicalId:'r1:farm-barn:enchanted-forest:large:001',sourceVersion:'f832eecbb32a04eeaf92222c3199e81fb1a549216fb604740ec10385edd435a0',placementContractSha256:'6cae4b04fdd45ca8526647969a9aae6ea5037beb8836207381f86f92a2064d60',nativeRoleSha256:'569dd99e77136295e0cba36729b7111a25223481e03607b3d991121065cff96d'});
const rows=Object.freeze([
  {seed:167826651,region:[-3,-4],origin:[-1886,8,-2770],pair:'7c802a592503b3374f561e701f7b4a93abdba03d1de3c551ce72f09d526709fe',placement:'c5c6b520e5df3d52ed8169b43699a9d4c359637b92de8212322ab8095d2260b0',paving:'15ba75e04ac334e420f69b41d31171d96b8ddff7708e2311feedb2a99a736b3e',manifest:'1fe76d0fd7955c58d530b672989894cd26a2e0afcddee651d9b085932fd4d946',warm:'f6c9997460f8d34397f7bdee05692cd9aa34acc9c060b71eca6b83c520129d3a',cold:'ee69dc0fb37282bf5f70998b9ce58d5aaed137dedfd4bf1d78416a163c6e5cc2',ledger:'9e754a4953833e280e2a250e731aab80a1998bddf96efa18ef719bab9cffefe8'},
  {seed:17666723,region:[-3,1],origin:[-1927,11,1073],pair:'e41f7a491a5a78d6691184fb5c24723bae97ff191adfadd3015003ea4456b13a',placement:'9251deef54835bb9209bcd1c70cef7a81846dce3358c2136917e083b34ef6d09',paving:'5728f418c84d686eea0fdb80c655ce18360c057bbee770021bd761a862d5ca3f',manifest:'f1ef5657e77d7dd2cac831dbbb587a0109b40d01fb5f1f1a0f0fdcb68d9e59b5',warm:'9fc0a7ef2ce01155f530d9456aded8a554f78005498a96ac3dd2deaf750c3cf3',cold:'9fc0a7ef2ce01155f530d9456aded8a554f78005498a96ac3dd2deaf750c3cf3',ledger:'2483f2642394e95f0573157332324c0a2b2b85086d061755c913b6aa2364aa9b'}
]);
export const reviewedForestFiberSitePins=()=>structuredClone(rows);
function exactWorker(worker,scope,plot,contract){
  assert.deepEqual([worker?.id,worker?.registrationRevision,worker?.placementRevision,worker?.intent,worker?.completedCycles,worker?.actor?.grounded],[scope.site+':briarhall:barn-worker',1,1,contract.intents.rest[contract.publicShift],1,true]);
  const target=contract.routeOffset.at(-1).map((v,i)=>v+plot.origin[i]);
  assert(Math.hypot(worker.actor.position[0]-target[0],worker.actor.position[2]-target[2])<=.18&&Math.abs(worker.actor.position[1]-target[1])<=.025,'Worker not grounded at authored stock station');
}
/** A narrow stock Forest Town barn verifier. Detached plans alone never confer admission. */
export async function verifyReviewedForestFiberBarn({entry,prefab,sites,readArtifact}){
  const src=reviewedForestFiberBarn;
  assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes,hash(entry.placement)],[src.canonicalId,src.sourceVersion,'enchanted-forest','barn-worker',['town'],src.placementContractSha256]);
  assert.deepEqual(entry.source,{path:'src/building-pool/roadmap-1b/m2-community-expansion.mjs',blob:'1f18ecec08d88ce76080f0d70ad113a17044f31d'});
  assert.equal(prefab.subject.role,entry.role);assert.equal(prefab.evidence.authoredRole.artifactSha256,src.nativeRoleSha256);
  assert.equal(sites.length,2);assert.equal(new Set(sites.map(s=>s.scope.seed)).size,2);assert.equal(typeof readArtifact,'function');
  const bytes=async pin=>{const raw=await readArtifact(pin);assert(raw&&sha(raw)===pin,'Exact reviewed artifact pin differs: '+pin);return Buffer.from(raw);};
  const read=async pin=>JSON.parse(await bytes(pin));
  const native=JSON.parse(gunzipSync(await bytes(src.nativeRoleSha256))),n=native.results.find(r=>r.canonicalId===src.canonicalId&&r.sourceVersion===src.sourceVersion);
  const contract=originalFiberBarns.find(c=>c.canonicalId===src.canonicalId&&c.sourceVersion===src.sourceVersion&&c.occupation==='barn-worker');
  assert(contract);assert.deepEqual([n.state,n.turns,n.workday.activity,n.workday.occupation,n.workday.liveCoverage,n.workday.route,n.workday.visitor.cell,n.workday.verifiedMovementTicks,n.fixtureOverrides],['native-compatible',0,'fiber curing','barn-worker',true,contract.routeOffset,contract.publicCell,[622,622],[]]);
  const item='artifice:material:plant-fiber',merchantId=src.canonicalId;
  assert.deepEqual(barnProductionForStockPolicy(contract.stockPolicyRevision),{canonicalId:merchantId,itemId:item,capacity:8});
  const result=[];
  for(const pin of rows){
    const scope={site:['civ','surface-v1',pin.seed,...pin.region].join(':'),seed:pin.seed,generator:'mythwrought-world-ascension-v120'},plot={canonicalId:merchantId,sourceVersion:src.sourceVersion,origin:pin.origin,turns:0};
    const site=sites.find(s=>s.scope.site===scope.site);assert(site,'Missing independent reviewed Town site');const s=site.scope,e=site.evidence;
    assert.deepEqual([s.site,s.seed,s.generator,s.classification,s.biome,s.origin,s.turns,s.placementAuthority,s.servicePath,s.placementSha256,s.pavingSha256,s.runtimeDependenciesSha256],[scope.site,scope.seed,scope.generator,'town','enchanted-forest',plot.origin,0,'ordinary','ordinary',pin.placement,pin.paving,pin.manifest]);
    assert.deepEqual([e.bearing.artifactSha256,e.road.artifactSha256,e.gameplay.artifactSha256,e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256],[pin.pair,pin.pair,pin.warm,pin.warm,pin.cold]);
    const [pair,warm,cold,ledger]=await Promise.all([read(pin.pair),read(pin.warm),read(pin.cold),read(pin.ledger)]);
    assert.deepEqual(pair.scope,scope);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));assert.deepEqual([sha(pair.placement),sha(pair.paving)],[pin.placement,pin.paving]);
    const stage=openVillagePlacementStage(pair.paving,scope).stage;assert.deepEqual(stage.plots,[plot]);assert(stage.road.length>=2);
    const expectedHeld={receipt:{placementSha256:pin.placement,pavedStageSha256:pin.paving,plots:[plot]},physical:stage.road.map(()=>71),owners:Object.fromEntries(Object.entries(stage.staged).map(([k,v])=>[k,hash(v)]))};
    assert.deepEqual([warm.scope,warm.plot,warm.manifest,warm.nativePin,warm.placementSha256,warm.pavingSha256,warm.errors,warm.candidateOnly,warm.admitted],[scope,plot,pin.manifest,pin.pair,pin.placement,pin.paving,[],true,false]);
    assert.deepEqual(warm.held,expectedHeld);assert.deepEqual(warm.warm.held,expectedHeld);assert(warm.steps.some(x=>x.msg==='normal Settings Save verified')&&warm.steps.some(x=>x.msg==='real Plant Fiber restock and paid UI purchase verified'));assert.equal(warm.originClosed,'ECONNREFUSED');
    exactWorker(warm.barnWorkday,scope,plot,contract);const publicCell=contract.publicCell.map((v,i)=>v+plot.origin[i]),stance=warm.barnStance;assert(stance.onGround&&stance.creative===false&&stance.seed===scope.seed&&Math.hypot(stance.x-publicCell[0]-.5,stance.z-publicCell[2]-.5)<=.18&&Math.abs(stance.feet-publicCell[1])<=.025);
    const f=warm.fiber;assert.deepEqual(f.restock,{kind:'adventure-merchant-restock',merchantId,itemId:item,cycle:1,quantity:1});assert.deepEqual(f.account,{wallet:880,funds:1120,stock:0,revision:2,lastSupplyCycle:1});assert.equal(f.inventory.stock[item],1);assert.equal(f.paidLedgerSha256,pin.ledger);assert.equal(warm.warm.ledgerSha256,pin.ledger);
    assert.deepEqual(JSON.parse(ledger.scope),['world:'+scope.seed+':'+scope.site,scope.generator,'combined-civ-placement-v1']);const state=JSON.parse(ledger.state);assert.deepEqual(state.merchantAccount,f.account);assert.deepEqual(state.inventory,f.inventory);assert.deepEqual([state.merchantOffer.terms.merchantId,state.merchantOffer.terms.placementVersion,state.merchantOffer.terms.stockPolicyRevision,state.merchantOffer.terms.itemId],[merchantId,src.sourceVersion,contract.stockPolicyRevision,item]);
    const place=ledger.receipts.find(r=>r.request.source==='civ:placement');assert.deepEqual(readVillageCohortPlacements(place.request.evidence,place.outcome),[plot]);const restock=ledger.receipts.find(r=>r.request.source==='civ:commerce:restock'),buy=ledger.receipts.find(r=>r.request.source==='civ:commerce:action');assert(restock&&buy&&buy.revision>restock.revision);assert.equal(ledger.receipts.filter(r=>r.request.source==='civ:commerce:action').length,1);assert.deepEqual(JSON.parse(restock.outcome),f.restock);assert.deepEqual(JSON.parse(buy.outcome),f.purchase);const req=JSON.parse(buy.request.evidence);assert.deepEqual([req.scope.worldId,req.scope.profileId,req.merchantId,req.itemId,req.side,req.quantity,req.expectedStockPolicyRevision,req.expectedTotalUnits],['world:'+scope.seed+':'+scope.site,scope.generator,merchantId,item,'buy',1,contract.stockPolicyRevision,120]);assert.deepEqual([f.purchase.kind,f.purchase.merchantId,f.purchase.itemId,f.purchase.side,f.purchase.quantity,f.purchase.currencyRef,f.purchase.totalUnits],['adventure-trade',merchantId,item,'buy',1,'adventure:coin',120]);
    assert.deepEqual([cold.scope,cold.plot,cold.manifest,cold.ok,cold.installed,cold.admitted,cold.originClosed],[scope,plot,pin.manifest,true,true,false,'ECONNREFUSED']);assert.deepEqual(cold.warm.held,expectedHeld);assert.equal(cold.warm.ledgerSha256,pin.ledger);assert.equal(cold.warm.workdaySha256,warm.warm.workdaySha256);if(pin.cold!==pin.warm){assert.equal(cold.paidReportSha256,pin.warm);assert.deepEqual(cold.coldInitial.held,expectedHeld);assert.equal(cold.coldInitial.ledgerSha256,pin.ledger);assert.equal(cold.coldInitial.workdaySha256,warm.warm.workdaySha256);}
    assert(cold.cold.exactOwners&&cold.cold.exactLedger&&cold.cold.exactInitialWorkday&&cold.cold.offline&&cold.cold.glError===0&&cold.cold.contextLost===false);exactWorker(cold.cold.worker,scope,plot,contract);assert(cold.cold.worker.restored);const warmLaunch=warm.custody.launches.find(r=>r.label==='warm'),coldLaunch=cold.custody.launches.find(r=>r.label==='cold');assert(warmLaunch.closedMs<coldLaunch.startedMs&&coldLaunch.closedMs>coldLaunch.startedMs&&coldLaunch.responses.some(r=>r.status===200&&r.serviceWorker&&r.url===cold.custody.origin+'/?alpha-preview'));assert.equal(warm.custody.origin,cold.custody.origin);
    result.push(pin.warm,pin.cold,pin.ledger);
  }
  return [...new Set(result)];
}
