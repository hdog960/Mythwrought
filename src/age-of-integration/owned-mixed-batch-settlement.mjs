// S64: isolated owner-side admission/recovery for the bounded batch route.
// No new receipt, no storage writer, no timer, no implicit resubmission.
import {gameplayTransition} from './gameplay-transactions.mjs';
import {BATCH_SOURCE} from './canonical-owned-mixed.mjs';
import {MULTI_SOURCE,MIXED_SOURCE} from './mixed-group-transition.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),nat=x=>Number.isSafeInteger(x)&&x>=0;
const sources=new Set(['mob:private-continuity','mob:owned-continuity',BATCH_SOURCE,MULTI_SOURCE,MIXED_SOURCE,'mob:motion-checkpoint','mob:residency-checkpoint']);
const deny=(status,reason)=>Object.freeze({status,reason,consumed:0,playEffect:false});
const policyFields=['maxCheckpoints','minRevisionGap','reserveReceipts','reserveBytes'];
function validated(snapshot,host){
 if(!snapshot?.ok||typeof snapshot.raw!=='string')return null;
 const r=gameplayTransition(snapshot.raw,{kind:'read'},host).result;
 if(!r.ok||r.revision!==snapshot.revision)return null;
 return {aggregate:JSON.parse(snapshot.raw),state:JSON.parse(r.state),raw:snapshot.raw,revision:r.revision};
}
export function readOwnedBatchBudget(snapshot,host){
 try{
  const v=validated(snapshot,host);if(!v)return null;
  const {aggregate:a,state:s,raw,revision}=v,p=s.simulationPolicy,l=p?.limits;
  const proof=a.receipts.filter(r=>r.claim==='mob:simulation-policy-admitted');
  if(p?.version!==1||!l||Object.keys(l).length!==4||!policyFields.every(k=>Object.hasOwn(l,k)&&nat(l[k]))||
     l.maxCheckpoints<1||l.maxCheckpoints>512||l.minRevisionGap<1||l.minRevisionGap>2048||
     l.reserveReceipts<3||l.reserveReceipts>=2048||l.reserveBytes<1000000||l.reserveBytes>=2097152||
     proof.length!==1||proof[0].request.source!=='mob:simulation-policy'||proof[0].request.evidence!==JSON.stringify(p)||
     proof[0].outcome!==JSON.stringify({kind:'simulation-policy-admitted',policy:p}))return null;
  const prior=a.receipts.filter(r=>sources.has(r.request.source));
  const extended=a.version===2&&a.acknowledgments.every(x=>x.through>=2048);
  const receiptCap=extended?4096:2048,byteCap=extended?4194304:2097152;
  const count=Math.max(0,Math.min(l.maxCheckpoints-prior.length,receiptCap-l.reserveReceipts-revision));
  const bytes=Math.max(0,byteCap-l.reserveBytes-raw.length);
  const pending=s.healthPending!=null||s.adventure?.pendingTrade!=null||s.divinityPending!=null||s.attackPending!=null;
  const gap=prior.length?Math.max(0,l.minRevisionGap-(revision+1-prior.at(-1).revision)):0;
  return Object.freeze({revision,used:prior.length,remainingByCount:count,byteHeadroom:bytes,revisionGap:gap,pending,canAttempt:count>0&&bytes>0&&!pending&&gap===0&&s.ownedContinuity!=null});
 }catch{return null;}
}
function evidence(q){
 try{
  if(q?.source!==BATCH_SOURCE||!nat(q.expectedRevision)||typeof q.evidence!=='string'||q.evidence.length>16384)return null;
  const f=JSON.parse(q.evidence);
  if(f.actorId!==q.actorId||f.attemptId!==q.attemptId||f.sourceRevision!==q.sourceRevision||
     !nat(f.startSequence)||f.startSequence<1||!Array.isArray(f.frames)||f.frames.length<2||f.frames.length>60)return null;
  return f;
 }catch{return null;}
}
function recover(snapshot,host,q,f,reply){
 const v=validated(snapshot,host);if(!v)return deny('unresolved','snapshot');
 const result=gameplayTransition(v.raw,{kind:'recover',request:q},host).result;
 if(!result.ok)return deny(result.reason==='not-committed'?'not-committed':'unresolved',result.reason);
 try{
  const receipt=result.receipt,o=JSON.parse(receipt.outcome),end=f.startSequence+f.frames.length-1;
  if(receipt.revision!==q.expectedRevision+1||!same(receipt.request,q)||o.kind!=='owned-frame-batch'||
     o.firstSequence!==f.startSequence||o.lastSequence!==end||o.frames!==f.frames.length||
     receipt.claim!==(o.reward===null?'mob:owned-continuity:'+end:'loot:'+o.reward.deathId)||
     (v.revision===receipt.revision&&(v.state.ownedContinuity?.[1]?.[4]!==end||JSON.parse(v.state.roster).checksum!==o.rosterChecksum)))return deny('unresolved','receipt');
  const fresh=reply?.ok===true&&reply.replayed===false&&same(reply.receipt,receipt)&&v.revision===receipt.revision;
  // Consumer may project receipt; this driver never dispatches effects.
  return Object.freeze({status:'committed',consumed:o.frames,firstSequence:o.firstSequence,lastSequence:o.lastSequence,receipt,fresh,playEffect:false});
 }catch{return deny('unresolved','receipt');}
}
export async function settleOwnedBatch({transactions,host,request,isCurrent,verifyRequest,recoveryOnly=false}={}){
 const f=evidence(request);
 if(!f||typeof transactions?.snapshot!=='function'||(!recoveryOnly&&typeof transactions.commit!=='function')||
    typeof isCurrent!=='function'||typeof verifyRequest!=='function')return deny('unresolved','ports');
 const q=Object.freeze({...request});
 try{
  if(isCurrent()!==true)return deny('unresolved','lease');
  const before=await transactions.snapshot();if(isCurrent()!==true)return deny('unresolved','lease');
  const prior=recover(before,host,q,f,null);
  if(prior.status==='committed'||prior.status!=='not-committed'||recoveryOnly)return prior;
  const budget=readOwnedBatchBudget(before,host);
  if(!budget||budget.revision!==q.expectedRevision)return deny('denied','stale-or-policy');
  if(!budget.canAttempt)return deny('denied','budget-or-pending');
  if(verifyRequest(q,before.raw)!==true||isCurrent()!==true)return deny('denied','authority');
  let reply;try{reply=await transactions.commit(q);}catch{/* unknown: exact receipt recovery only */}
  if(isCurrent()!==true)return deny('unresolved','lease');
  const after=await transactions.snapshot();if(isCurrent()!==true)return deny('unresolved','lease');
  const result=recover(after,host,q,f,reply);
  if(result.status==='committed'||result.status!=='not-committed')return result;
  if(reply?.ok===false)return deny('denied',reply.reason??'owner-denied');
  return deny('unresolved','no-confirmed-receipt');
 }catch{return deny('unresolved','unavailable');}
}

 // Finite planning horizon only; archive representation may use more than
 // the logical aggregate. Never infer capacity from a receipt count alone.
 export function readOwnedArchiveBudget(snapshot,host,status){
  try{
   const v=validated(snapshot,host),b=readOwnedBatchBudget(snapshot,host);
   if(!v||!b||status?.ok!==true||status.revision!==v.revision||status.logicalChars!==v.raw.length||
      !nat(status.storedChars)||status.storedChars<v.raw.length)return null;
   const a=v.aggregate,l=v.state.simulationPolicy.limits,extended=a.version===2&&a.acknowledgments.every(x=>x.through>=2048);
   const receiptHeadroom=Math.max(0,(extended?4096:2048)-l.reserveReceipts-v.revision);
   const archiveByteHeadroom=Math.max(0,(extended?4194304:2097152)-l.reserveBytes-status.storedChars);
   const bytes=Math.min(b.byteHeadroom,archiveByteHeadroom);
   return Object.freeze({...b,byteHeadroom:bytes,receiptHeadroom,archiveByteHeadroom,
    maximumQuietFrames:b.remainingByCount*60,maximumQuietSeconds:b.remainingByCount*6,
    canAttempt:b.canAttempt&&bytes>0,canAttemptCompanionGroup:b.canAttempt&&bytes>0&&receiptHeadroom>=4,
    canAttemptMixedGroup:b.canAttempt&&bytes>0&&receiptHeadroom>=5,retention:'all-exact-receipts',finite:true});
  }catch{return null;}
 }
