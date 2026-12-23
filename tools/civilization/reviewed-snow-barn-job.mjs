import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {originalSnowHearthWorkplaces} from '../../src/civilization/original-snow-hearth-workplaces.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'), pin=/^[a-f0-9]{64}$/;
export async function verifyReviewedSnowBarn({entry,prefab,sites,readArtifact}){
 assert(entry.role==='barn-worker'&&entry.biome==='snow'&&entry.classes.length===1&&entry.classes[0]==='village');
 assert.equal(prefab.subject.role,entry.role);assert.equal(sites.length,2);
 const open=async p=>{assert.match(p,pin);const bytes=await readArtifact(p);assert.equal(sha(bytes),p);return JSON.parse(bytes)};
 const proof=await open(prefab.evidence.authoredRole.artifactSha256),native=await open(proof.archivedPhysicalSha256),n=native.results.find(r=>r.canonicalId===entry.canonicalId&&r.sourceVersion===entry.sourceVersion);
 assert(n?.state==='native-compatible'&&n.turns===0&&n.workday?.derivedFromOriginalRooms);
 const contract=originalSnowHearthWorkplaces.find(c=>c.canonicalId===entry.canonicalId&&c.sourceVersion===entry.sourceVersion&&c.occupation==='barn-worker');
 assert(contract);const {stockPolicyRevision,...nativeContract}=contract;assert.equal(stockPolicyRevision,'adventure:ad6:'+contract.key+'-grain-v1');assert.deepEqual(n.workday.nativeBinding,nativeContract);assert.deepEqual(n.workday.route,contract.routeOffset);assert.equal(n.workday.verifiedMovementTicks.length,2);assert(n.workday.verifiedMovementTicks.every(v=>Number.isSafeInteger(v)&&v>0));
 const records=proof.reservedWitness?.staffedJobReports;assert(Array.isArray(records)&&records.length===2&&new Set(records).size===2);
 const reports=await Promise.all(records.map(open));
 for(const {scope:s,evidence} of sites){
  assert(s.placementAuthority==='prestige'&&s.servicePath==='ordinary'&&s.classification==='village'&&s.turns===0);
  const r=reports.find(p=>p.scope.site===s.site);assert(r);
  const walk=await open(evidence.gameplay.artifactSha256);assert(walk.ok&&walk.manifestPin===s.runtimeDependenciesSha256&&walk.release===r.release);
  assert.deepEqual(r.scope,{site:s.site,seed:s.seed,generator:s.generator});assert.deepEqual(r.original,{canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,occupation:'barn-worker'});
  assert.deepEqual(r.receipts,{placementSha256:s.placementSha256,pavedStageSha256:s.pavingSha256});assert.deepEqual(r.errors,[]);
  assert.equal(r.stage,'ordinary Whitehook staffed grain purchase saved from Settings and recovered with its server stopped');
  const worker=r.barnWorkday,id=s.site+':'+contract.key+':barn-worker',target=contract.routeOffset.at(-1).map((v,i)=>v+s.origin[i]);
  assert(worker.id===id&&worker.registrationRevision===1&&worker.placementRevision===1&&worker.intent===contract.intents.rest[contract.publicShift]&&worker.actor.grounded===true&&worker.completedCycles===1);
  assert(Math.hypot(worker.actor.position[0]-target[0],worker.actor.position[2]-target[2])<=.18&&Math.abs(worker.actor.position[1]-target[1])<=.025);
  const stance=r.barnStance,publicCell=contract.publicCell.map((v,i)=>v+s.origin[i]);assert(stance.onGround&&stance.creative===false&&stance.seed===s.seed&&Math.hypot(stance.x-publicCell[0]-.5,stance.z-publicCell[2]-.5)<=.18&&Math.abs(stance.feet-publicCell[1])<=.025);
  const item='artifice:material:threshed-grain',merchantId=entry.canonicalId,grain=r.grain;
  assert.deepEqual(grain.restock,{kind:'adventure-merchant-restock',merchantId,itemId:item,cycle:worker.completedCycles,quantity:1});
  assert.deepEqual(grain.account,{wallet:880,funds:1120,stock:0,revision:2,lastSupplyCycle:1});
  assert.equal(grain.inventory.stock[item],1);
  const buy=JSON.parse(grain.purchase.outcome),request=JSON.parse(grain.purchase.request.evidence);
  assert(buy.kind==='adventure-trade'&&buy.merchantId===merchantId&&buy.itemId===item&&buy.side==='buy'&&buy.quantity===1&&buy.currencyRef==='adventure:coin'&&buy.totalUnits===120);
  assert(request.merchantId===merchantId&&request.itemId===item&&request.side==='buy'&&request.quantity===1&&request.expectedTotalUnits===120&&request.expectedStockPolicyRevision===stockPolicyRevision);
  assert.equal(request.scope.worldId,'world:'+s.seed+':'+s.site);assert.equal(request.scope.profileId,s.generator);assert(pin.test(r.paidLedgerSha256));
  const cold=r.stoppedOrigin;assert(cold.originState==='ECONNREFUSED'&&cold.saveStatus==='World edits verified and saved'&&cold.sameWorker&&cold.samePlacement&&cold.exactLedger&&pin.test(cold.workdaySha256)&&cold.coldWorkdaySha256===cold.workdaySha256);
  assert(r.cold.exactLedger&&r.cold.exactReceipts&&r.cold.recoveredWorker===id&&r.cold.offline&&r.cold.glError===0&&r.cold.contextLost===false);
 }
 return records;
}
