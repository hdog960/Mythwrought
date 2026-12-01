// S66: bounded terminal group of original guarded GI2 transitions. All
// members preserve their original request, revision, loot claim and outcome.
// This is a pure staged plan, not an independent persistence authority.
import {gameplayTransition} from './gameplay-transactions.mjs';
const KIND='terminal-group-v1',SOURCE='mob:starter-lethal-hit',MAX=4;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const fail=reason=>({result:{ok:false,reason}});
const keys=['actorId','source','sourceRevision','attemptId','expectedRevision','evidence'];
export const MAX_TERMINAL_GROUP=MAX;
export function terminalGroupEvidence(groupId,attempts){
 if(!id(groupId)||!Array.isArray(attempts)||attempts.length<2||attempts.length>MAX||!attempts.every(id)||new Set(attempts).size!==attempts.length)throw Error('Invalid terminal group');
 return JSON.stringify({kind:KIND,id:groupId,attempts:[...attempts]});
}
export function isGroupedTerminalRequest(q){
 try{return q?.source===SOURCE&&JSON.parse(q.evidence)?.kind===KIND;}catch{return false;}
}
export function copyTerminalGroup(requests){
 try{
  if(!Array.isArray(requests)||requests.length<2||requests.length>MAX)return null;
  const first=requests[0],e=JSON.parse(first.evidence),attempts=requests.map(x=>x.attemptId);
  if(!exact(e,['kind','id','attempts'])||e.kind!==KIND||first.evidence!==terminalGroupEvidence(e.id,attempts)||
     !Number.isSafeInteger(first.expectedRevision)||first.expectedRevision<0)return null;
  if(!requests.every((q,i)=>exact(q,keys)&&q.source===SOURCE&&[q.actorId,q.sourceRevision,q.attemptId].every(id)&&q.actorId===first.actorId&&q.expectedRevision===first.expectedRevision+i&&Number.isSafeInteger(q.expectedRevision)&&q.evidence===first.evidence))return null;
  return Object.freeze(requests.map(q=>Object.freeze({...q})));
 }catch{return null;}
}
function terminalReceipt(receipt,q){
 try{
  const o=JSON.parse(receipt.outcome);
  return same(receipt.request,q)&&receipt.revision===q.expectedRevision+1&&o.kind==='starter-mob-defeat'&&o.actorId===q.actorId&&id(o.deathId)&&receipt.claim==='loot:'+o.deathId&&o.healthBefore>0&&o.healthAfter===0&&Number.isSafeInteger(o.inventoryRevision)&&o.inventoryRevision>0;
 }catch{return false;}
}
export function terminalGroupTransition(raw,requests,host,{recoverOnly=false,authorizeGroup,isCurrent}={}){
 try{
  const q=copyTerminalGroup(requests);
  if(!q||typeof isCurrent!=='function'||isCurrent()!==true)return fail('invalid-terminal-group');
  const snapshot=gameplayTransition(raw,{kind:'snapshot'},host).result;
  if(!snapshot.ok)return fail(snapshot.reason);
  const found=q.map(x=>gameplayTransition(raw,{kind:'recover',request:x},host).result);
  if(found.some(x=>!x.ok&&x.reason!=='not-committed'))return fail('terminal-group-conflict');
  if(found.every(x=>x.ok)){
   const receipts=found.map(x=>x.receipt);
   if(!receipts.every((r,i)=>terminalReceipt(r,q[i]))||new Set(receipts.map(x=>x.claim)).size!==q.length||isCurrent()!==true)return fail('terminal-group-receipt');
   // Exact member receipt recovery does not assert a historical atomic
   // grouping if an older independently admitted writer made the receipts.
   return {result:{ok:true,replayed:true,receipts,atomicPublication:false}};
  }
  if(found.some(x=>x.ok))return fail('terminal-group-partial');
  if(recoverOnly)return fail('not-committed');
  if(snapshot.revision!==q[0].expectedRevision)return fail('stale-revision');
  if(typeof authorizeGroup!=='function'||authorizeGroup(Object.freeze({scope:host.scope,requests:q,raw}),host)!==true||isCurrent()!==true)return fail('terminal-group-authority');
  let staged=raw;const receipts=[];
  for(const member of q){
   const step=gameplayTransition(staged,{kind:'commit',request:member},host);
   if(!step.result.ok||step.result.replayed!==false||typeof step.next!=='string'||!terminalReceipt(step.result.receipt,member)||isCurrent()!==true)return fail('terminal-group-member:'+String(step.result.reason??'invalid'));
   receipts.push(step.result.receipt);staged=step.next;
  }
  if(new Set(receipts.map(x=>x.claim)).size!==q.length||authorizeGroup(Object.freeze({scope:host.scope,requests:q,raw}),host)!==true||isCurrent()!==true)return fail('terminal-group-authority');
  return {next:staged,result:{ok:true,replayed:false,receipts,atomicPublication:true}};
 }catch{return fail('terminal-group-unavailable');}
}
