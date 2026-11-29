// Harvest-side review translation for GI2 core blob87743e2363e36d5d0b1234bca31156ec46fb714b.
// No storage, award, claim allocation, or transaction execution. Host provides trusted evidence.
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const keys=['actorId','source','sourceRevision','attemptId','expectedRevision','evidence'];
const outcomes={fishing:'catch-request',foraging:'harvest-request',excavation:'extraction-request',woodcutting:'timber-request',mining:'mining-request'};
const deny=reason=>Object.freeze({ok:false,reason});
export function prepareHarvestGIRequest(h,scope,e){
 if(!h||h.version!=='harvest-activity-v1'||!['world','profile','actor','source','attempt'].every(k=>id(h[k]))||
    !Object.hasOwn(outcomes,h.kind)||h.outcome!==outcomes[h.kind]||!nat(h.expectedRevision)||
    !Array.isArray(h.cell)||h.cell.length!==3||!h.cell.every(Number.isSafeInteger)||h.cell[1]<-210||h.cell[1]>256)return deny('invalid-harvest-request');
 if(!exact(scope,['worldId','profileId','generation'])||!Object.values(scope).every(id)||
    scope.worldId!==h.world||scope.profileId!==h.profile)return deny('scope-mismatch');
 if(!e||e.authorized!==true||e.generation!==scope.generation||e.actorId!==h.actor||e.source!==h.source||
    e.sourceRevision!==h.expectedRevision||e.attemptId!==h.attempt||!nat(e.aggregateRevision)||
    typeof e.bytes!=='string'||!e.bytes.length||e.bytes.length>64000)return deny('owner-evidence-unavailable');
 const evidence=JSON.stringify({version:h.version,kind:h.kind,outcome:h.outcome,cell:[...h.cell],generation:scope.generation,ownerEvidence:e.bytes});
 if(evidence.length>65536)return deny('evidence-capacity');
 return Object.freeze({ok:true,reviewOnly:true,scope:Object.freeze({...scope}),request:Object.freeze({
   actorId:h.actor,source:h.source,sourceRevision:String(h.expectedRevision),attemptId:h.attempt,expectedRevision:e.aggregateRevision,evidence})});
}
export function matchHarvestGIReceipt(prepared,result){
 const q=prepared?.request,r=result?.receipt;
 if(prepared?.ok!==true||!exact(q,keys)||!keys.slice(0,4).every(k=>id(q[k]))||!nat(q.expectedRevision)||typeof q.evidence!=='string'||
    result?.ok!==true||typeof result.replayed!=='boolean'||!r||!exact(r.request,keys)||
    !keys.every(k=>Object.is(q[k],r.request[k]))||!Number.isSafeInteger(r.revision)||r.revision!==q.expectedRevision+1||
    !id(r.claim)||typeof r.outcome!=='string'||r.outcome.length>65536)return deny('unconfirmed-receipt');
 return Object.freeze({ok:true,receiptMatched:true,reviewOnly:true,eligibleForXp:false,replayed:result.replayed,revision:r.revision,claim:r.claim,outcome:r.outcome});
}
