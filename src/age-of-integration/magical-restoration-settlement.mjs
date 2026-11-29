// GI2 composition of the actual Arcana catalyst and Survival's explicit health reducer.
// Owner-provided ports must be pure and inspect the same canonical aggregate.
// No acquisition, grant, spell rules, new health state, or live mounting here.
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const sameLifecycle=(a,b)=>['lastActiveMs','cooldownUntilMs'].every(k=>Object.hasOwn(a,k)===Object.hasOwn(b,k)&&Object.is(a[k],b[k]));
const ITEM='artifice:consumable:menders-sigil';
export function createMagicalRestorationPlan({scope,readState,resolveAttempt,reduceMagicalRestoration,applyRestoration,catalyst}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||![readState,resolveAttempt,reduceMagicalRestoration,applyRestoration].every(f=>typeof f==='function'))throw Error('Missing owner ports');
 if(catalyst?.id!==ITEM||catalyst.schemaVersion!==1||catalyst.cost?.quantity!==1||
    catalyst.cost.settlement!=='only-on-positive-committed-effect'||catalyst.candidateEffect?.kind!=='magical-restoration'||
    catalyst.candidateEffect.target!=='self'||catalyst.candidateEffect.noncombat!==true||catalyst.candidateEffect.requiresLivingDeficit!==true||
    !Number.isSafeInteger(catalyst.candidateEffect.maxHealthPoints)||catalyst.candidateEffect.maxHealthPoints<1||catalyst.candidateEffect.maxHealthPoints>20)throw Error('Unsupported owner catalyst');
 const identity=Object.freeze({...scope}),cap=catalyst.candidateEffect.maxHealthPoints,units=catalyst.cost.quantity;
 return(q,raw)=>{
  try{
   if(!q||q.source!==ITEM||![q.actorId,q.sourceRevision,q.attemptId].every(id)||typeof raw!=='string')return null;
   const b=readState(raw,q.actorId,ITEM);
   if(!b||!b.health||!id(b.health.healthRevision)||!id(b.inventoryRevision)||!Number.isSafeInteger(b.units)||b.units<units)return null;
   const v=resolveAttempt(q,raw);
   // Trusted owner must affirm real acquisition and current cast eligibility independently of a candidate descriptor.
   if(!v||v.acquisitionApproved!==true||v.generation!==identity.generation||v.inventoryRevision!==b.inventoryRevision||
      v.sourceRevision!==q.sourceRevision||v.availableUnits!==b.units||!id(v.claim))return null;
   const {proposal:p,context:c}=v;
   if(!p||!c||p.kind!=='magical-restoration'||p.target!=='self'||p.scope?.worldId!==identity.worldId||p.scope.profileId!==identity.profileId||
      p.scope.actorId!==q.actorId||p.scope.attemptId!==q.attemptId||p.scope.sourceId!==ITEM||
      c.sourceRevision!==q.sourceRevision||c.targetActorId!==q.actorId||c.maxRecovery>cap||p.requestedRecovery>cap)return null;
   const e=reduceMagicalRestoration(b.health,p,c,true);
   if(e?.ok!==true||e.kind!=='magical-restoration'||e.committed!==false||e.expectedHealthRevision!==b.health.healthRevision||
      e.healthBefore!==b.health.health||e.healthMax!==b.health.healthMax||!Number.isFinite(e.healthAfter)||e.healthAfter<=b.health.health||
      e.healthAfter>b.health.healthMax||e.appliedRecovery!==e.healthAfter-b.health.health||e.appliedRecovery>cap)return null;
   const next=applyRestoration(raw,Object.freeze({actorId:q.actorId,itemId:ITEM,units,expectedInventoryRevision:b.inventoryRevision,
      expectedHealthRevision:b.health.healthRevision,healthAfter:e.healthAfter}));
   if(typeof next!=='string'||next===raw)return null;
   const a=readState(next,q.actorId,ITEM);
   if(!a||!a.health||!id(a.health.healthRevision)||a.health.healthRevision===b.health.healthRevision||a.health.health!==e.healthAfter||
      a.health.healthMax!==b.health.healthMax||!sameLifecycle(a.health,b.health)||!id(a.inventoryRevision)||a.inventoryRevision===b.inventoryRevision||a.units!==b.units-units)return null;
   return {claim:v.claim,state:next,outcome:JSON.stringify({version:1,kind:'magical-restoration',itemId:ITEM,units,
      healthBefore:e.healthBefore,healthAfter:e.healthAfter,healthMax:e.healthMax,appliedRecovery:e.appliedRecovery,
      healthRevision:a.health.healthRevision,inventoryRevision:a.inventoryRevision,policyRevision:p.policyRevision,sourceRevision:q.sourceRevision})};
  }catch{return null;}
 };
}
