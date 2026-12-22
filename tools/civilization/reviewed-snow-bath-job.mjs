import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {originalSnowHearthWorkplaces} from '../../src/civilization/original-snow-hearth-workplaces.mjs';
import {settlementLandmarkId} from '../../src/civilization/settlement-identity.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=/^[0-9a-f]{64}$/;
// Exact source-bound, actual staffed bath workday and installed service custody.
// Caller selects no job by category alone. Each real site has its own job proof.
export async function verifyReviewedSnowBath({entry,prefab,sites,readArtifact}){
 assert(entry.role==='bath-attendant'&&entry.biome==='snow'&&entry.classes.length===1&&entry.classes[0]==='village');
 assert.equal(prefab.subject.role,entry.role);assert.equal(sites.length,2);assert.equal(typeof readArtifact,'function');
 const open=async p=>{assert.match(p,pin);const bytes=await readArtifact(p);assert.equal(sha(bytes),p);return JSON.parse(bytes)};
 const proof=await open(prefab.evidence.authoredRole.artifactSha256),native=await open(proof.archivedPhysicalSha256),n=native.results.find(r=>r.canonicalId===entry.canonicalId&&r.sourceVersion===entry.sourceVersion);
 assert(n?.state==='native-compatible'&&n.turns===0&&n.workday?.derivedFromOriginalRooms);
 const contract=originalSnowHearthWorkplaces.find(c=>c.canonicalId===entry.canonicalId&&c.sourceVersion===entry.sourceVersion&&c.occupation==='bath-attendant');
 assert(contract);assert.deepEqual(n.workday.nativeBinding,contract);assert.deepEqual(n.workday.route,contract.routeOffset);assert(n.workday.verifiedMovementTicks.every(v=>Number.isSafeInteger(v)&&v>0));
 const records=proof.reservedWitness?.staffedJobReports;assert(Array.isArray(records)&&records.length===2&&new Set(records).size===2);
 const reports=await Promise.all(records.map(open));
 for(const site of sites){
  const {scope:s}=site;
  assert(s.placementAuthority==='prestige'&&s.servicePath==='ordinary'&&s.classification==='village'&&s.turns===0);
  const r=reports.find(p=>p.scope.site===s.site);assert(r);
  const walk=await open(site.evidence.gameplay.artifactSha256);assert(walk.ok&&walk.manifestPin===s.runtimeDependenciesSha256&&walk.release===r.release);
  assert.deepEqual(r.scope,{site:s.site,seed:s.seed,generator:s.generator});assert.deepEqual(r.original,{canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,occupation:'bath-attendant'});
  assert.deepEqual(r.receipts,{placementSha256:s.placementSha256,pavedStageSha256:s.pavingSha256});assert.deepEqual(r.errors,[]);
  assert.equal(r.stage,'original Snow bath saved from Settings and recovered with its server stopped');
  const worker=r.bathWorkday,id=s.site+':'+contract.key+':bath-attendant',target=contract.routeOffset.at(-1).map((v,i)=>v+s.origin[i]);
  assert(worker.id===id&&worker.registrationRevision===1&&worker.placementRevision===1&&worker.intent===contract.intents.rest[contract.publicShift]&&worker.actor.grounded===true);
  assert(Math.hypot(worker.actor.position[0]-target[0],worker.actor.position[2]-target[2])<=.18&&Math.abs(worker.actor.position[1]-target[1])<=.025);
  const stance=r.bathStance,publicCell=contract.publicCell.map((v,i)=>v+s.origin[i]);assert(stance.onGround&&stance.creative===false&&stance.seed===s.seed&&Math.hypot(stance.x-publicCell[0]-.5,stance.z-publicCell[2]-.5)<=.18&&Math.abs(stance.feet-publicCell[1])<=.025);
  const cold=r.stoppedOrigin;assert(cold.originState==='ECONNREFUSED'&&cold.saveStatus==='World edits verified and saved'&&cold.sameWorker&&cold.samePlacement&&cold.exactLedger&&pin.test(cold.workdaySha256)&&cold.coldWorkdaySha256===cold.workdaySha256);
  assert(r.cold.exactLedger&&r.cold.exactReceipts&&r.cold.recoveredWorker===id&&r.cold.offline&&r.cold.glError===0&&r.cold.contextLost===false);
  assert.deepEqual(cold.landmark,{id:settlementLandmarkId(s.site,contract.key),kind:'institution',x:publicCell[0]+.5,y:publicCell[1],z:publicCell[2]+.5,label:contract.building});
 }
 return records;
}
