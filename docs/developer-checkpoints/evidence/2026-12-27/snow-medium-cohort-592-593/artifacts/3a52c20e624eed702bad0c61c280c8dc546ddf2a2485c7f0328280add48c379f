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

export function createPlayerTreatment({ scope, actorId, source, observe, isPresent }) {
  const canTreat = state => !state.healthPending && state.health?.health > 0 &&
    state.health.health < state.health.healthMax && isPresent(state);
  const healthPlan = createPlayerHealthLifecyclePlan({ scope, resolveEvent(request, raw) {
    const state = JSON.parse(raw), target = observe();
    if (!target || !canTreat(state) || request.source !== source || request.actorId !== actorId ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const { health } = state;
    return { ...scope, actorId, sourceId: source, attemptId: request.attemptId, healthRevision: health.healthRevision,
      authorized: true, active: true, creative: false, claim: source + ':' + request.attemptId,
      kind: 'heal', activeMs: health.lastActiveMs, amount: health.healthMax - health.health, treatmentApproved: true };
  } });
  async function treat(owner) {
    const target = observe();
    if (!target) return { ok: false, reason: 'healer-unavailable' };
    const saved = await owner.read();
    if (!saved.ok) return saved;
    const state = JSON.parse(saved.state);
    if (!canTreat(state) || JSON.stringify(observe()) !== JSON.stringify(target))
      return { ok: false, reason: state.health && state.health.health === state.health.healthMax ? 'full-health' : 'healer-unavailable' };
    const request = { actorId, source, sourceRevision: state.health.healthRevision, attemptId: String(saved.revision + 1),
      expectedRevision: saved.revision, evidence: JSON.stringify(target) };
    const result = await owner.commit(request).catch(() => null);
    return result?.ok ? result : owner.recover(request);
  }
  return Object.freeze({ handles: key => key === source, plan: healthPlan, treat });
}
