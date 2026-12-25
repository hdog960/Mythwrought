import assert from 'node:assert/strict';
const pin=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function identity(r){return [r.id??r.canonicalId??r.entry?.canonicalId??r.source,r.version??r.sourceVersion??r.entry?.sourceVersion??r.sourcePin];}
export function projectVerifiedPool(queue,admissions,readReceipt){
  const admitted=new Set(admissions.map(a=>a.canonicalId));assert.equal(admitted.size,queue.registry.approvedCount,'verified registry count mismatch');
  const ready=new Map(),backlog=new Map(),excluded=[];
  const rows=new Map(queue.rows.map(r=>[r.id,r]));
  for(const [kind,list] of [['job',queue.eligibilityPool.workingJobCandidates],['worker-free',queue.eligibilityPool.workerFreeCandidates]])for(const c of list){
    if(admitted.has(c.id)||c.stage==='admitted')continue;
    const row=rows.get(c.id),e=c.evidence??{},r=c.verifiedReady===true&&e.receiptPath?readReceipt(e.receiptPath):null;
    const same=r&&identity(r).join('|')===[c.id,c.version].join('|')&&pin(c.version)&&e.sourceSeal===c.version;
    const proof=kind==='job' ? c.eligibility==='job-verified'&&r?.ordinarySitesVerified>=1&&r.admitted!==true&&r.cataloged!==true&&(r.verifiedFunctional===true||r.status==='verified-job-ready-not-cataloged'||typeof r.job==='string') : c.eligibility==='worker-free'&&r?.workerFree===true&&r?.verifiedFunctional===true&&r?.ordinarySitesVerified>=1&&r.admitted!==true;
    const valid=c.verifiedReady===true&&same&&proof&&row?.version===c.version&&row?.verifiedReady===true&&['job-ready','verified-ready','catalog-in-progress','assigned-active','assigned-blocked','assigned-parked'].includes(row.stage)&&pin(e.jobReportSha256)&&pin(e.nativePairSha256)&&pin(e.manifestSha256);
    if(valid){assert(!ready.has(c.id),'duplicate verified source '+c.id);ready.set(c.id,{id:c.id,version:c.version,eligibility:c.eligibility,evidence:e,stage:row.stage,next:row.next??'Await an exact catalog assignment',placementHold:row.catalogHold??null});}
    else if(!ready.has(c.id)){backlog.set(c.id,{id:c.id,version:c.version,eligibility:c.eligibility,stage:c.stage,reason:c.reason??row?.next??'Missing verified exact source/functional receipt'});if(c.verifiedReady)excluded.push({id:c.id,reason:'Failed exact functional eligibility or pinned receipt check'});}
  }
  for(const id of ready.keys())backlog.delete(id);
  const entries=[...ready.values()],held=entries.filter(x=>x.placementHold),dispatchable=entries.filter(x=>!x.placementHold&&x.stage!=='catalog-in-progress');
  return {schema:'mythwrought.catalogable-pool.v1',registry:queue.registry,sourceQueueRevision:queue.revision,count:entries.length,remaining:queue.registry.alphaTarget-queue.registry.approvedCount,dispatchableCount:dispatchable.length,placementHeldCount:held.length,activeCount:entries.filter(x=>x.stage==='catalog-in-progress').length,entries,preparationBacklog:[...backlog.values()],excluded};
}
