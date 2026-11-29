// MA3 proposal for the actual Survival #539 magical reducer. No health mutation,
// inventory debit, approval flags, persistence or receipt is created here.
import {MENDERS_SIGIL} from './restoration-catalyst.mjs';
const keys=['worldId','profileId','actorId','sessionId','attemptId','sourceId'];
const id=x=>typeof x==='string'&&x.length>0&&x.length<=128;
const deny=reason=>Object.freeze({ok:false,reason,committed:false,eligibleForXp:false});
export function prepareMendersSigilProposal(current,context,enabled=false){
 if(enabled!==true)return deny('disabled');
 if(!current||!context||context.sourceId!==MENDERS_SIGIL.id||context.target!=='self'||
    context.targetActorId!==context.actorId||!keys.every(k=>id(context[k])))return deny('scope');
 if(context.active!==true||context.visible!==true||context.creative!==false||context.inCombat!==false||
    context.interrupted!==false||context.hostileEngagement!==false||context.cancelled!==false||
    context.ownerDecision!=='eligible'||context.magicOwnerDecision!=='eligible'||context.replayStatus!=='unused')return deny('context');
 if(!Number.isFinite(current.health)||!Number.isSafeInteger(current.healthMax)||current.healthMax<1||
    current.healthMax>100000||current.health<=0||current.health>=current.healthMax||
    !id(current.healthRevision)||current.healthRevision!==context.healthRevision)return deny('health-or-revision');
 if(!id(context.policyRevision)||!Number.isSafeInteger(context.maxRecovery)||context.maxRecovery<1||
    context.maxRecovery>MENDERS_SIGIL.candidateEffect.maxHealthPoints)return deny('policy');
 const requestedRecovery=Math.min(current.healthMax-current.health,context.maxRecovery);
 if(!Number.isFinite(requestedRecovery)||requestedRecovery<=0)return deny('no-effect');
 return Object.freeze({ok:true,kind:MENDERS_SIGIL.candidateEffect.kind,reviewOnly:true,
  committed:false,eligibleForXp:false,target:'self',scope:Object.freeze(Object.fromEntries(keys.map(k=>[k,context[k]]))),
  healthRevision:current.healthRevision,policyRevision:context.policyRevision,requestedRecovery});
}
