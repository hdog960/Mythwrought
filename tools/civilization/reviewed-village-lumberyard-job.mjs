// One installed site's job evidence for a registered Village lumberyard, recomputed from its saved files. Job readiness only: it approves no catalog entry.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {deliveryStockForPolicy} from '../../src/age-of-discovery/commerce-settlement.mjs';
import {villageLumberyards} from '../../src/civilization/original-village-lumberyards.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';import {physicalRegionAt} from '../../src/world-height.mjs';
import {checkKnownColdCustody} from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';
const sha=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex');
const receiver=['original-village-lumberyards','ordinary-village-lumberyard','ordinary-desert-village','ordinary-reviewed-general-store'];
/** ARTIFACTS holds the pins of pair, native, manifest, witness, report, ledger, workday, coldAudit, front, worker and coldWorker; READ_ARTIFACT returns the bytes of a pin. */
export async function verifyVillageLumberyardJob({canonicalId,sourceVersion,artifacts:a,readArtifact}){
  const wanted=villageLumberyards.find(c=>c.canonicalId===canonicalId&&c.sourceVersion===sourceVersion);assert.ok(wanted,'Not a registered Village yard');const {stockPolicyRevision:policy,occupation,key,intents:{rest:[atStock]}}=wanted;
  const read=async pin=>{assert.match(pin??'',/^[a-f0-9]{64}$/);const bytes=Buffer.from(await readArtifact(pin));assert.equal(sha(bytes),pin,'Wrong yard evidence');return bytes;},open=async pin=>JSON.parse(await read(pin));
  const source=await open(sourceVersion),supply=deliveryStockForPolicy(policy);assert.deepEqual([source.id,source.biome,source.type],[canonicalId,wanted.biome,'lumberyard']);assert.deepEqual(supply,{canonicalId,itemId:'artifice:material:splitwood-slat',capacity:8});
  // The signed placement, its road and the native report describe one site.
  const {placement,paving}=await open(a.pair),scope=villagePlacementStageScope(placement),pins=[sha(placement),sha(paving)];assert.ok(consecutiveVillageRoadStages(placement,paving,scope));const {stage}=openVillagePlacementStage(paving,scope),[plot]=stage.plots;
  assert.deepEqual([stage.plots.length,plot.canonicalId,plot.sourceVersion,plot.turns],[1,canonicalId,sourceVersion,0]);
  const native=await open(a.native),row=native.results.find(r=>r.canonicalId===canonicalId),{accepted}=row,{winner}=accepted.publicApproachCourse;
  assert.deepEqual([native.saveUnchanged,native.site.id,native.site.classification,native.site.biome,native.seed,native.generator,row.sourceVersion,row.state],[true,scope.site,wanted.classification,wanted.biome,scope.seed,scope.generator,sourceVersion,'native-placement']);
  assert.deepEqual([accepted.origin,accepted.turns,accepted.stageSha256,accepted.pavedStageSha256,accepted.publicApproachCourse.contractSha256],[plot.origin,0,...pins,wanted.placementContractSha256]);assert.ok(winner.forward.ok&&winner.reverse.ok&&accepted.interiors.courses.length===source.navigation.edges.length&&accepted.interiors.courses.every(c=>c.movementTicks.length===2&&c.movementTicks.every(t=>t>0)));
  // The installed run of exactly that pair in the sealed private build.
  const manifest=await open(a.manifest),witness=await open(a.witness),r=await open(a.report),{route,publicCell}=witness.route,place=(p,half)=>p.map((v,i)=>v+plot.origin[i]+(i===1?0:half));assert.deepEqual([route,publicCell],[wanted.route.map(p=>place(p,.5)),place(wanted.publicCell,0)]);for(const name of receiver)assert.match(manifest.assets['./src/civilization/'+name+'.mjs']??'',/^[a-f0-9]{64}$/);
  assert.deepEqual([witness.scope,witness.plot,r.scope,r.plot,r.expected,r.pairSha256,r.nativeSha256,r.manifestSha256],[scope,plot,scope,plot,pins,a.pair,a.native,a.manifest]);
  assert.deepEqual([r.candidateOnly,r.admitted,r.installed,r.verified,r.errors,r.settingsSave,r.originClosed],[true,false,true,true,[],'World edits verified and saved','ECONNREFUSED']);
  // A real worker at the authored freight stock, with a customer who walked there from the road.
  const id=scope.site+':'+key+':'+occupation,station=route.at(-1),worker=w=>assert.ok(w.id===id&&w.actor.grounded&&w.intent===atStock&&Math.hypot(w.actor.position[0]-station[0],w.actor.position[2]-station[2])<=.18),customer=p=>assert.ok(p.onGround&&!p.creative&&p.seed===scope.seed&&[p.x,p.z].map(Math.floor).join()===[publicCell[0],publicCell[2]].join());
  assert.ok(r.walkedIn>=winner.course.length);worker(r.warm.serving.w);customer(r.warm.serving.p);assert.ok(r.warm.serving.w.completedCycles>=1);worker(r.cold.restored);customer(r.cold.customer);assert.ok(r.cold.restored.restored===true);
  assert.ok(r.nextShift.off.available===false&&r.nextShift.off.w.id===id&&r.nextShift.off.w.completedCycles>r.nextShift.prior);
  // The saved ledger and workday, recomputed: one lot for each finished shift, and nothing else stocks the yard.
  const ledger=await read(a.ledger),workday=await read(a.workday),doc=JSON.parse(ledger),state=JSON.parse(doc.state),of=name=>doc.receipts.filter(x=>x.request.source===name).map(x=>JSON.parse(x.outcome)),paid=of('civ:commerce:action'),lots=of('civ:commerce:restock'),{terms}=state.merchantOffer;
  assert.deepEqual([terms.merchantId,terms.itemId,terms.stock,terms.stockCapacity,terms.stockPolicyRevision,terms.placementVersion,terms.currencyRef],[canonicalId,supply.itemId,0,8,policy,sourceVersion,'adventure:coin']);
  assert.deepEqual(paid.map(x=>[x.side,x.merchantId,x.itemId,x.quantity,x.totalUnits]),[['buy',canonicalId,supply.itemId,1,120],['sell',canonicalId,supply.itemId,1,80]]);assert.deepEqual([r.trades.map(t=>t.actual),r.firstPaid.receipts],[paid,paid]);
  assert.ok(lots.length>=2&&lots.length<=supply.capacity&&lots[0].cycle===1&&lots.every((x,n)=>x.merchantId===canonicalId&&x.itemId===supply.itemId&&x.quantity===x.cycle-(n?lots[n-1].cycle:0)));assert.deepEqual(r.restock,lots);const delivered=lots.at(-1).cycle;
  const {wallet,stock,lastSupplyCycle}=state.merchantAccount;assert.deepEqual([wallet,stock,lastSupplyCycle],[960,delivered,delivered]);
  const saved=JSON.parse(workday),day=JSON.parse(saved.payload);assert.deepEqual([saved.checksum,day.id,day.placement,r.saved.cycle],[saveFingerprint(saved.payload),id,pins[0],day.movement.completedCycles]);assert.ok(day.movement.completedCycles>=delivered);assert.deepEqual([r.saved.ledgerSha256,r.saved.workdaySha256,r.saved.ownership],[a.ledger,a.workday,pins]);
  // A separate offline start after the server had stopped.
  assert.deepEqual([r.cold.exactLedger,r.cold.exactWorkday,r.cold.fromServiceWorker,r.cold.glError,r.cold.contextLost],[true,true,true,0,false]);assert.ok(r.cold.startedMs>r.warm.closedMs&&r.cold.restored.completedCycles>=r.saved.cycle);checkKnownColdCustody(r.custody,await open(a.coldAudit));
  const depth=source.envelope.depth,regions=[...new Set(originalModuleStaticPlacements(source,sourceVersion).filter(({at})=>at[2]>=depth-Math.floor(depth/3)).map(({at})=>physicalRegionAt(...at.map((v,i)=>v+plot.origin[i])).key))].sort(),{witness:seen}=r.frontage;assert.deepEqual(r.frontage.required,regions);assert.ok(seen.ready&&seen.n>=4&&!seen.missing.length&&!seen.pending.length&&!seen.faults.length);
  assert.deepEqual([r.frontage.sha256,r.workerSha256,r.coldWorkerSha256],[a.front,a.worker,a.coldWorker]);for(const pin of [a.front,a.worker,a.coldWorker])assert.equal((await read(pin)).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  return {scope,plot,delivered,cycles:day.movement.completedCycles};
}
