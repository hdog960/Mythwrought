// AU2 canonical damage/revival plan for the existing Gameplay aggregate.
// Owner resolves the event and monotonic active time; never trust request evidence for damage.
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER-2000;
const valid=h=>h&&Number.isFinite(h.health)&&Number.isSafeInteger(h.healthMax)&&h.healthMax>=1&&h.healthMax<=100000&&h.health>=0&&h.health<=h.healthMax&&id(h.healthRevision)&&time(h.lastActiveMs)&&time(h.cooldownUntilMs);
export function createPlayerHealthLifecyclePlan({scope,resolveEvent}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||typeof resolveEvent!=='function')throw Error('Missing health owner');
 const identity=Object.freeze({...scope});
 return (q,raw)=>{
  try{
   if(!q||![q.actorId,q.source,q.sourceRevision,q.attemptId].every(id)||typeof raw!=='string')return null;
   const state=JSON.parse(raw),h=state.health;
   if(!valid(h)||q.sourceRevision!==h.healthRevision)return null;
   const event=resolveEvent(q,raw);
   if(!event||!['worldId','profileId','generation'].every(k=>event[k]===identity[k])||
      event.actorId!==q.actorId||event.sourceId!==q.source||event.attemptId!==q.attemptId||
      event.healthRevision!==h.healthRevision||event.authorized!==true||event.active!==true||
      event.creative!==false||!id(event.claim)||!time(event.activeMs)||event.activeMs<h.lastActiveMs)return null;
   let after,delay;
   if(event.kind==='damage'){
    if(h.health<=0||event.activeMs<h.cooldownUntilMs||!Number.isFinite(event.amount)||event.amount<=0)return null;
    after=Math.max(0,h.health-event.amount);delay=700;
   }else if(event.kind==='revive'){
    if(h.health!==0||event.respawnApproved!==true)return null;
    after=h.healthMax;delay=2000;
   }else if(event.kind==='heal'){
    if(h.health<=0||h.health>=h.healthMax||event.treatmentApproved!==true||
       !Number.isFinite(event.amount)||event.amount<=0)return null;
    after=Math.min(h.healthMax,h.health+event.amount);
    delay=Math.max(0,h.cooldownUntilMs-event.activeMs);
   }else return null;
   const nextRevision='health:'+String(q.expectedRevision+1);
   if(!id(nextRevision)||nextRevision===h.healthRevision||!time(event.activeMs+delay))return null;
   const health={...h,health:after,healthRevision:nextRevision,lastActiveMs:event.activeMs,cooldownUntilMs:event.activeMs+delay};
   return {claim:event.claim,state:JSON.stringify({...state,health}),outcome:JSON.stringify({version:1,kind:event.kind,healthBefore:h.health,healthAfter:after,healthMax:h.healthMax,healthRevision:nextRevision,cooldownUntilMs:health.cooldownUntilMs,down:after===0})};
  }catch{return null;}
 };
}
