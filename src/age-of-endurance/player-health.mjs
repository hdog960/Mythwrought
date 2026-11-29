// Canonical health owner decision; operates on supplied existing health, never creates a store.
// Legacy live-game.mjs uses finite fractional damage, max 100, .7s damage and 2s revival cooldowns.
export const LEGACY_PLAYER_MAX=100;
const deny=reason=>Object.freeze({ok:false,reason});
const id=x=>typeof x==='string'&&x.length>0&&x.length<=128;
// Owner-authenticated GI2 host supplies fresh canonical health and verified rest/nourishment proposal.
// This pure mutation must run in the same atomic settlement; no writes, receipts or replay store here.
function reduceRecovery(current,proposal,context,enabled,allowedKinds){
 if(enabled!==true)return deny('disabled');
 if(!current||!proposal||!context||proposal.ok!==true||proposal.reviewOnly!==true||proposal.committed!==false||!allowedKinds.includes(proposal.kind))return deny('proposal');
 if(!Number.isFinite(current.health)||!Number.isSafeInteger(current.healthMax)||current.healthMax<1||current.healthMax>100000||current.health<=0||current.health>=current.healthMax||!id(current.healthRevision)||proposal.healthRevision!==current.healthRevision||context.healthRevision!==current.healthRevision)return deny('health-or-revision');
 if(!proposal.scope||!['worldId','profileId','actorId','sessionId','attemptId','sourceId'].every(k=>id(proposal.scope[k])&&proposal.scope[k]===context[k]))return deny('scope');
 if(context.active!==true||context.visible!==true||context.creative!==false||context.inCombat!==false||context.ownerDecision!=='eligible'||context.replayStatus!=='unused'||context.cancelled!==false)return deny('context');
 if(!id(proposal.policyRevision)||proposal.policyRevision!==context.policyRevision||!Number.isSafeInteger(context.maxRecovery)||context.maxRecovery<1||context.maxRecovery>100000||!Number.isFinite(proposal.requestedRecovery)||proposal.requestedRecovery<=0||proposal.requestedRecovery>context.maxRecovery)return deny('policy');
 const health=Math.min(current.healthMax,current.health+proposal.requestedRecovery);
 if(health<=current.health)return deny('no-effect');
 return Object.freeze({ok:true,kind:proposal.kind,healthBefore:current.health,healthAfter:health,healthMax:current.healthMax,expectedHealthRevision:current.healthRevision,appliedRecovery:health-current.health,committed:false});
}

export function reduceOrdinaryRecovery(current,proposal,context,enabled=false){
 return reduceRecovery(current,proposal,context,enabled,['ordinary-rest','nourishment-recovery']);
}
// Magic owns the effect/cost policy; GI2 authenticates and settles the single aggregate.
// This explicit entry cannot grant an item, cast a spell, or issue a receipt.
export function reduceMagicalRestoration(current,proposal,context,enabled=false){
 if(enabled!==true)return deny('disabled');
 if(!proposal||!context||proposal.kind!=='magical-restoration'||proposal.scope?.sourceId!=='artifice:consumable:menders-sigil'||proposal.target!=='self'||context.target!=='self'||context.targetActorId!==context.actorId||context.interrupted!==false||context.hostileEngagement!==false||context.magicOwnerDecision!=='eligible'||context.maxRecovery>20)return deny('magic-policy');
 return reduceRecovery(current,proposal,context,true,['magical-restoration']);
}
