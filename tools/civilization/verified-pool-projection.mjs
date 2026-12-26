import assert from 'node:assert/strict';import{trackedReceiptPair,readTrackedPoolReceipts}from'./read-tracked-pool-receipt.mjs';
const pin=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function identity(r){return [r.id??r.canonicalId??r.entry?.canonicalId??r.source,r.version??r.sourceVersion??r.entry?.sourceVersion??r.sourcePin];}
function proofPins(r){if(!r||!Number.isInteger(r.ordinarySitesVerified)||r.ordinarySitesVerified<1||r.admitted===true||r.cataloged===true||r.verifiedFunctional===false)return null;if(r.admitted!==false&&!(r.schema==='mythwrought.duet.job-ready-handoff.v1'&&r.cataloged===false))return null;const direct=[r.reportSha256??r.jobReportSha256,r.nativePairSha256??r.pairSha256,r.manifestSha256];if(r.verifiedFunctional===true&&direct.every(pin))return direct;if(r.schema==='mythwrought.dot-verified-job-ready.v1'&&r.verifiedOnPrivateMergedReceiver===true&&direct.every(pin))return direct;if(r.schema==='mythwrought.registered-school-one-site-job-proof.v1'&&r.verifiedFunctional===true&&r.sites?.length===1){const s=r.sites[0],e=s.evidence??{},p=[e.gameplay?.artifactSha256,e.bearing?.artifactSha256,s.scope?.runtimeDependenciesSha256];if(p.every(pin)&&e.road?.artifactSha256===p[1]&&e.settingsSave?.artifactSha256===p[0]&&e.offlineRecovery?.artifactSha256===p[0]&&p.every(x=>r.typedPins?.includes(x)))return p;}if(r.schema==='mythwrought.duet.job-ready-handoff.v1'&&r.status==='verified-job-ready-not-cataloged'&&r.cataloged===false&&r.evidence?.source===r.sourceVersion&&r.checks?.length>=3){const p=[r.evidence.report,r[trackedReceiptPair],r.evidence.manifest];if(p.every(pin))return p;}return null;}
const reservedStages=new Set(['catalog-in-progress','assigned-active']);const blockedStages=new Set(['assigned-blocked','assigned-parked']);
export function projectVerifiedPool(queue,admissions,readReceipt){
 const admitted=new Set(admissions.map(a=>a.canonicalId));assert.equal(admitted.size,queue.registry.approvedCount,'verified registry count mismatch');const ready=new Map(),backlog=new Map(),excluded=[],rows=new Map(queue.rows.map(r=>[r.id,r]));
 for(const [kind,list] of [['job',queue.eligibilityPool.workingJobCandidates],['worker-free',queue.eligibilityPool.workerFreeCandidates]])for(const c of list){
  if(admitted.has(c.id)||c.stage==='admitted')continue;const row=rows.get(c.id),e=c.evidence??{},r=c.verifiedReady===true&&e.receiptPath?readReceipt(e.receiptPath):null,p=proofPins(r),pins=[e.jobReportSha256,e.nativePairSha256,e.manifestSha256];
  const same=r&&identity(r).join('|')===[c.id,c.version].join('|')&&pin(c.version)&&e.sourceSeal===c.version;const proof=kind==='job'?c.eligibility==='job-verified':c.eligibility==='worker-free'&&r?.workerFree===true&&r?.verifiedFunctional===true;
  const valid=c.verifiedReady===true&&same&&proof&&p&&pins.every(pin)&&p.every((v,i)=>v===pins[i])&&row?.version===c.version&&row?.verifiedReady===true&&['job-ready','verified-ready','catalog-in-progress','assigned-active','assigned-blocked','assigned-parked'].includes(row.stage);
  if(valid){assert(!ready.has(c.id),'duplicate verified source '+c.id);const hold=row.catalogHold??(blockedStages.has(row.stage)?{reason:'Assigned blocked/parked; explicit placement clearance required before dispatch.'}:null)??(r.exteriorReviewPending===true&&!reservedStages.has(row.stage)?{reason:'Exact job verified; exterior review pending.'}:null);const lane=hold?'held':reservedStages.has(row.stage)?'active':'dispatchable';ready.set(c.id,{id:c.id,version:c.version,eligibility:c.eligibility,evidence:e,stage:row.stage,next:row.next??'Await an exact catalog assignment',placementHold:hold,lane});}
  else if(!ready.has(c.id)){backlog.set(c.id,{id:c.id,version:c.version,eligibility:c.eligibility,stage:c.stage,reason:c.reason??row?.next??'Missing verified exact source/functional receipt'});if(c.verifiedReady)excluded.push({id:c.id,reason:'Failed exact functional eligibility or pinned receipt check'});}}
 for(const id of ready.keys())backlog.delete(id);const entries=[...ready.values()],held=entries.filter(x=>x.lane==='held'),active=entries.filter(x=>x.lane==='active'),dispatchable=entries.filter(x=>x.lane==='dispatchable');assert.equal(entries.length,held.length+active.length+dispatchable.length);
 return{schema:'mythwrought.catalogable-pool.v1',registry:queue.registry,sourceQueueRevision:queue.revision,count:entries.length,remaining:queue.registry.alphaTarget-queue.registry.approvedCount,dispatchableCount:dispatchable.length,placementHeldCount:held.length,activeCount:active.length,entries,preparationBacklog:[...backlog.values()],excluded};}


// Same projection and policy, with one committed evidence index per invocation.
export function projectTrackedPool(queue,admissions,head){
  assert.equal(head,queue.registry.commit,'pool commit mismatch');
  assert.match(head,/^[a-f0-9]{40}$/);
  const {workingJobCandidates,workerFreeCandidates}=queue.eligibilityPool;
  const admitted=new Set(admissions.map(a=>a.canonicalId));
  const paths=[...workingJobCandidates,...workerFreeCandidates]
    .filter(c=>c.verifiedReady===true&&c.stage!=='admitted'&&!admitted.has(c.id))
    .map(c=>c.evidence?.receiptPath);
  const receipts=readTrackedPoolReceipts(head,paths);
  return projectVerifiedPool(queue,admissions,path=>receipts.get(path)??null);
}
