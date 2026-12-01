// S67 synchronous trusted transaction context for one actual companion frame.
// No single-request entry can activate this capability.
import {gameplayTransition} from './gameplay-transactions.mjs';
export const MULTI_SOURCE='mob:owned-multi-frame',CLAIM_SOURCE='mob:owned-multi-claim',MAX_COMPANION_CLAIMS=4;
export const MIXED_SOURCE='mob:owned-mixed-frame',MAX_MIXED_CLAIMS=5;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),id=x=>typeof x==='string'&&/^[A-Za-z0-9:_-]{1,80}$/.test(x);
const fail=reason=>({result:{ok:false,reason}});
let active=null;
export function isCompanionGroupActive(scope,q){return active!==null&&same(active.scope,scope)&&same(active.request,q);}
function validFirst(q){try{const f=JSON.parse(q.evidence);return [MULTI_SOURCE,MIXED_SOURCE].includes(q.source)&&id(q.attemptId)&&f.action==='frame'&&f.attemptId===q.attemptId&&Number.isSafeInteger(q.expectedRevision)&&q.expectedRevision>=0;}catch{return false;}}
export function companionClaimRequest(first,index,reward){
 return {actorId:first.actorId,source:CLAIM_SOURCE,sourceRevision:first.sourceRevision,attemptId:first.attemptId+':claim:'+index,expectedRevision:first.expectedRevision+index,evidence:JSON.stringify({parent:first.attemptId,index,reward})};
}
export function mixedHealthClaimRequest(first,index,health,sequence){
 return {actorId:first.actorId,source:CLAIM_SOURCE,sourceRevision:first.sourceRevision,attemptId:first.attemptId+':claim:'+index,expectedRevision:first.expectedRevision+index,evidence:JSON.stringify({parent:first.attemptId,index,health,sequence})};
}
function rewardsOf(receipt,q){
 const o=JSON.parse(receipt.outcome),rewards=o.rewards;
 if(!same(receipt.request,q)||receipt.revision!==q.expectedRevision+1||o.kind!=='owned-continuity'||o.action!=='frame'||(q.source===MULTI_SOURCE?o.health!==null:!validHealth(o.health,q))||
    !Array.isArray(rewards)||rewards.length<2||rewards.length>MAX_COMPANION_CLAIMS||!same(o.reward,rewards[0])||
    receipt.claim!=='loot:'+rewards[0].deathId||new Set(rewards.map(r=>r.deathId)).size!==rewards.length||
    !rewards.every((r,i)=>r.kind==='starter-mob-loot'&&typeof r.deathId==='string'&&Number.isSafeInteger(r.inventoryRevision)&&(i===0||r.inventoryRevision===rewards[i-1].inventoryRevision+1)))throw Error('Invalid companion group');
 return rewards;
}
function validHealth(h,q){
 return h?.version===1&&h.kind==='damage'&&Number.isFinite(h.healthBefore)&&Number.isFinite(h.healthAfter)&&h.healthBefore>h.healthAfter&&h.healthAfter>=0&&h.healthBefore<=h.healthMax&&h.healthRevision==='health:'+String(q.expectedRevision+1)&&h.down===(h.healthAfter===0)&&Number.isSafeInteger(h.cooldownUntilMs);
}
function tailMembers(receipt,q,rewards){
 const o=JSON.parse(receipt.outcome),members=rewards.slice(1).map((r,i)=>({q:companionClaimRequest(q,i+1,r),claim:'loot:'+r.deathId,outcome:JSON.stringify(r)}));
 if(q.source===MIXED_SOURCE)members.push({q:mixedHealthClaimRequest(q,rewards.length,o.health,o.sequence),claim:'mob:owned-continuity:'+o.sequence,outcome:JSON.stringify(o.health)});
 return members;
}
function correctMember(r,m){return same(r.request,m.q)&&r.revision===m.q.expectedRevision+1&&r.claim===m.claim&&r.outcome===m.outcome;}
function correctTail(r,q,reward){return same(r.request,q)&&r.revision===q.expectedRevision+1&&r.claim==='loot:'+reward.deathId&&r.outcome===JSON.stringify(reward);}
export function companionGroupTransition(raw,request,host,{recoverOnly=false,isCurrent}={}){
 if(active!==null||!validFirst(request)||typeof isCurrent!=='function'||isCurrent()!==true)return fail('invalid-companion-group');
 const q=Object.freeze({...request});
 try{
  const prior=gameplayTransition(raw,{kind:'recover',request:q},host).result;
  if(prior.ok){
   const rewards=rewardsOf(prior.receipt,q),receipts=[prior.receipt];
   for(const m of tailMembers(prior.receipt,q,rewards)){
    const r=gameplayTransition(raw,{kind:'recover',request:m.q},host).result;
    if(!r.ok||!correctMember(r.receipt,m))return fail('companion-group-partial');
    receipts.push(r.receipt);
   }
   return isCurrent()===true?{result:{ok:true,replayed:true,receipts}}:fail('owner-lease');
  }
  if(prior.reason!=='not-committed')return fail(prior.reason);
  if(recoverOnly)return fail('not-committed');
  const stage=(bytes,member)=>{active={scope:host.scope,request:member};try{return gameplayTransition(bytes,{kind:'commit',request:member},host);}finally{active=null;}};
  const first=stage(raw,q);if(!first.result.ok||first.result.replayed!==false)return fail(first.result.reason??'companion-frame-denied');
  const rewards=rewardsOf(first.result.receipt,q),receipts=[first.result.receipt];let staged=first.next;
  for(const m of tailMembers(first.result.receipt,q,rewards)){
   const step=stage(staged,m.q);
   if(!step.result.ok||step.result.replayed!==false||!correctMember(step.result.receipt,m))return fail(step.result.reason??'companion-claim-denied');
   staged=step.next;receipts.push(step.result.receipt);
  }
  return isCurrent()===true?{next:staged,result:{ok:true,replayed:false,receipts}}:fail('owner-lease');
 }catch{return fail('companion-group-unavailable');}finally{active=null;}
}
