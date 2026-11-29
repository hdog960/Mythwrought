// GI2 ordinary-rest composition with the canonical Survival health owner.
// Trusted owner ports are pure; state is decoded from the same aggregate bytes.
// No health store, magical restoration, inventory debit or runtime mounting.
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const sameLifecycle=(a,b)=>['lastActiveMs','cooldownUntilMs'].every(k=>Object.hasOwn(a,k)===Object.hasOwn(b,k)&&Object.is(a[k],b[k]));
const sameSurvival=(a,b)=>a&&b&&['version','sessionId','revision','food','water','foodCarry','waterCarry','lastEndMs'].every(k=>a[k]===b[k]);
export function createOrdinaryRestPlan({scope,readState,resolveAttempt,planRecovery,reduceOrdinaryRecovery,validSurvivalState,applyRecovery}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||![readState,resolveAttempt,planRecovery,reduceOrdinaryRecovery,validSurvivalState,applyRecovery].every(f=>typeof f==='function'))throw Error('Missing owner ports');
 const identity=Object.freeze({...scope});
 return (q,raw)=>{
  try{
   if(!q||![q.actorId,q.source,q.sourceRevision,q.attemptId].every(id)||typeof raw!=='string')return null;
   const b=readState(raw,q.actorId);
   if(!b||validSurvivalState(b.survival)!==true||!b.health||!id(b.health.healthRevision))return null;
   const v=resolveAttempt(q,raw);
   if(!v||v.generation!==identity.generation||!id(v.claim))return null;
   const {action,host,policy}=v;
   if(!action||!host||!policy||action.kind!=='rest'||action.worldId!==identity.worldId||action.profileId!==identity.profileId||
     action.actorId!==q.actorId||action.attemptId!==q.attemptId||action.sourceId!==q.source||action.sourceRevision!==q.sourceRevision||
     host.sourceRevision!==q.sourceRevision||action.expectedRevision!==b.survival.revision||
     host.health!==b.health.health||host.healthMax!==b.health.healthMax||host.healthRevision!==b.health.healthRevision||host.maxRecovery!==policy.maxRecovery)return null;
   const p=planRecovery(b.survival,action,host,policy,true);
   if(p?.ok!==true||p.kind!=='ordinary-rest'||p.reviewOnly!==true||p.committed!==false)return null;
   const effect=reduceOrdinaryRecovery(b.health,p,host,true);
   if(effect?.ok!==true||effect.kind!=='ordinary-rest'||effect.committed!==false||effect.expectedHealthRevision!==b.health.healthRevision||
      effect.healthBefore!==b.health.health||effect.healthMax!==b.health.healthMax||!Number.isFinite(effect.healthAfter)||
      effect.healthAfter<=b.health.health||effect.healthAfter>b.health.healthMax||effect.appliedRecovery!==effect.healthAfter-b.health.health)return null;
   const next=applyRecovery(raw,Object.freeze({actorId:q.actorId,expectedHealthRevision:b.health.healthRevision,
      expectedSurvivalRevision:b.survival.revision,healthAfter:effect.healthAfter}));
   if(typeof next!=='string'||next===raw)return null;
   const a=readState(next,q.actorId);
   if(!a||!a.health||!id(a.health.healthRevision)||a.health.healthRevision===b.health.healthRevision||
      a.health.health!==effect.healthAfter||a.health.healthMax!==b.health.healthMax||!sameLifecycle(a.health,b.health)||validSurvivalState(a.survival)!==true||!sameSurvival(a.survival,b.survival))return null;
   return {claim:v.claim,state:next,outcome:JSON.stringify({version:1,kind:'ordinary-rest',healthBefore:effect.healthBefore,healthAfter:effect.healthAfter,
     healthMax:effect.healthMax,appliedRecovery:effect.appliedRecovery,healthRevision:a.health.healthRevision,policyRevision:p.policyRevision,
     completedActiveMs:p.completedActiveMs,sessionId:b.survival.sessionId})};
  }catch{return null;}
 };
}
