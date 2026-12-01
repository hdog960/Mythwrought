// S67 synchronous trusted transaction context for one actual companion frame.
// No single-request entry can activate this capability.
import {gameplayTransition} from './gameplay-transactions.mjs';
export const MULTI_SOURCE='mob:owned-multi-frame',CLAIM_SOURCE='mob:owned-multi-claim',MAX_COMPANION_CLAIMS=4;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),id=x=>typeof x==='string'&&/^[A-Za-z0-9:_-]{1,80}$/.test(x);
const fail=reason=>({result:{ok:false,reason}});
let active=null;
export function isCompanionGroupActive(scope,q){return active!==null&&same(active.scope,scope)&&same(active.request,q);}
function validFirst(q){try{const f=JSON.parse(q.evidence);return q.source===MULTI_SOURCE&&id(q.attemptId)&&f.action==='frame'&&f.attemptId===q.attemptId&&Number.isSafeInteger(q.expectedRevision)&&q.expectedRevision>=0;}catch{return false;}}
export function companionClaimRequest(first,index,reward){
 return {actorId:first.actorId,source:CLAIM_SOURCE,sourceRevision:first.sourceRevision,attemptId:first.attemptId+':claim:'+index,expectedRevision:first.expectedRevision+index,evidence:JSON.stringify({parent:first.attemptId,index,reward})};
}
function rewardsOf(receipt,q){
 const o=JSON.parse(receipt.outcome),rewards=o.rewards;
 if(!same(receipt.request,q)||receipt.revision!==q.expectedRevision+1||o.kind!=='owned-continuity'||o.action!=='frame'||o.health!==null||
    !Array.isArray(rewards)||rewards.length<2||rewards.length>MAX_COMPANION_CLAIMS||!same(o.reward,rewards[0])||
    receipt.claim!=='loot:'+rewards[0].deathId||new Set(rewards.map(r=>r.deathId)).size!==rewards.length||
    !rewards.every((r,i)=>r.kind==='starter-mob-loot'&&typeof r.deathId==='string'&&Number.isSafeInteger(r.inventoryRevision)&&(i===0||r.inventoryRevision===rewards[i-1].inventoryRevision+1)))throw Error('Invalid companion group');
 return rewards;
}
function correctTail(r,q,reward){return same(r.request,q)&&r.revision===q.expectedRevision+1&&r.claim==='loot:'+reward.deathId&&r.outcome===JSON.stringify(reward);}
export function companionGroupTransition(raw,request,host,{recoverOnly=false,isCurrent}={}){
 if(active!==null||!validFirst(request)||typeof isCurrent!=='function'||isCurrent()!==true)return fail('invalid-companion-group');
 const q=Object.freeze({...request});
 try{
  const prior=gameplayTransition(raw,{kind:'recover',request:q},host).result;
  if(prior.ok){
   const rewards=rewardsOf(prior.receipt,q),receipts=[prior.receipt];
   for(let i=1;i<rewards.length;i++){
    const tail=companionClaimRequest(q,i,rewards[i]),r=gameplayTransition(raw,{kind:'recover',request:tail},host).result;
    if(!r.ok||!correctTail(r.receipt,tail,rewards[i]))return fail('companion-group-partial');
    receipts.push(r.receipt);
   }
   return isCurrent()===true?{result:{ok:true,replayed:true,receipts}}:fail('owner-lease');
  }
  if(prior.reason!=='not-committed')return fail(prior.reason);
  if(recoverOnly)return fail('not-committed');
  const stage=(bytes,member)=>{active={scope:host.scope,request:member};try{return gameplayTransition(bytes,{kind:'commit',request:member},host);}finally{active=null;}};
  const first=stage(raw,q);if(!first.result.ok||first.result.replayed!==false)return fail(first.result.reason??'companion-frame-denied');
  const rewards=rewardsOf(first.result.receipt,q),receipts=[first.result.receipt];let staged=first.next;
  for(let i=1;i<rewards.length;i++){
   const tail=companionClaimRequest(q,i,rewards[i]),step=stage(staged,tail);
   if(!step.result.ok||step.result.replayed!==false||!correctTail(step.result.receipt,tail,rewards[i]))return fail(step.result.reason??'companion-claim-denied');
   staged=step.next;receipts.push(step.result.receipt);
  }
  return isCurrent()===true?{next:staged,result:{ok:true,replayed:false,receipts}}:fail('owner-lease');
 }catch{return fail('companion-group-unavailable');}finally{active=null;}
}
