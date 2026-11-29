// SE3 candidate: review eligibility after an existing owner's committed consumption.
// This is an observation projection, NOT a receipt format, settlement or authentication.
import {validSurvivalState} from './state.mjs';
const int=(x,lo,hi)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi;
const id=x=>typeof x==='string'&&x.length>0&&x.length<=128;
const deny=reason=>Object.freeze({ok:false,reason});
export function planNourishmentRecovery(state,consumption,observed,policy,enabled=false){
 if(enabled!==true)return deny('disabled');
 const c=consumption,o=observed,p=policy;
 if(!validSurvivalState(state)||!c||c.ok!==true||c.kind!=='consumption'||c.reviewOnly!==true||!c.scope||!validSurvivalState(c.nextState)||!o||!p)return deny('invalid-input');
 if(!['worldId','profileId','actorId','sessionId','attemptId','sourceId'].every(k=>id(c.scope[k])&&o[k]===c.scope[k])||state.sessionId!==c.scope.sessionId||!int(c.scope.expectedRevision,0,Number.MAX_SAFE_INTEGER-1)||c.nextState.revision!==c.scope.expectedRevision+1||state.revision!==c.nextState.revision)return deny('identity-or-revision');
 if(o.consumptionCommitted!==true||o.readbackVerified!==true||o.sourceRevision!==c.sourceRevision||!id(c.sourceRevision)||o.descriptorRevision!==c.descriptorRevision||!id(c.descriptorRevision)||o.debitedUnits!==c.debit?.units||!int(o.debitedUnits,1,8)||o.recoveryReplayStatus!=='unused'||o.ownerDecision!=='eligible')return deny('unverified-or-replay');
 if(!['version','sessionId','revision','food','water','foodCarry','waterCarry','lastEndMs'].every(k=>state[k]===c.nextState[k])||!int(c.delta?.food,1,100000)||o.appliedFood!==c.delta.food||o.appliedWater!==c.delta.water||!int(c.delta.water,0,100000))return deny('no-verified-nourishment');
 if(o.active!==true||o.visible!==true||o.creative!==false||o.cancelled!==false||o.inCombat!==false||o.environmentKnown!==true)return deny('ineligible-context');
 if(p.version!==1||!id(p.revision)||o.policyRevision!==p.revision||!int(p.minFood,0,100000)||!int(p.minWater,0,100000)||state.food<p.minFood||state.water<p.minWater||!int(p.maxRecovery,1,100000)||!id(o.healthRevision)||!int(o.healthMax,1,100000)||!Number.isFinite(o.health)||o.health<=0||o.health>=o.healthMax)return deny('policy-or-deficit');
 return Object.freeze({ok:true,kind:'nourishment-recovery',reviewOnly:true,committed:false,scope:c.scope,healthRevision:o.healthRevision,policyRevision:p.revision,requestedRecovery:Math.min(p.maxRecovery,o.healthMax-o.health)});
}
