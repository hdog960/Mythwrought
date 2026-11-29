// SE1–SE3 pure decision layer. No transaction, persistence, XP or health authority.
import {ENDURANCE_V1,validSurvivalState} from './state.mjs';
const CAP=ENDURANCE_V1.capacity, MAX=Number.MAX_SAFE_INTEGER;
const int=(x,lo=0,hi=MAX)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi;
const id=x=>typeof x==='string'&&x.length>0&&x.length<=128;
const deny=reason=>Object.freeze({ok:false,reason});
// The host must supply authenticated observations; these checks are not authentication.
// Scope, attempt, durable replay and atomic commit remain the existing owner's responsibility.
function check(s,a,h,enabled){
  if(enabled!==true)return 'disabled';
  if(!validSurvivalState(s)||s.revision===MAX)return 'state';
  if(!a||!h||!['worldId','profileId','actorId','sessionId','attemptId','sourceId'].every(k=>id(a[k])&&a[k]===h[k])||a.sessionId!==s.sessionId||a.expectedRevision!==s.revision||h.expectedRevision!==s.revision)return 'identity-or-revision';
  if(h.active!==true||h.visible!==true||h.creative!==false||h.environmentKnown!==true||h.cancelled!==false||h.interrupted!==false)return 'inactive-or-interrupted';
  if(h.replayStatus!=='unused'||h.ownerDecision!=='eligible')return 'owner-denied-or-replay';
  if(!int(h.activeMs)||!int(h.cooldownMs,0,600000)||!(h.lastCommitActiveMs===null||int(h.lastCommitActiveMs,0,h.activeMs)))return 'clock';
  if(h.lastCommitActiveMs!==null&&h.activeMs-h.lastCommitActiveMs<h.cooldownMs)return 'cooldown';
  return null;
}
function scope(a){return Object.freeze({worldId:a.worldId,profileId:a.profileId,actorId:a.actorId,sessionId:a.sessionId,attemptId:a.attemptId,sourceId:a.sourceId,expectedRevision:a.expectedRevision});}
function proposal(a,kind,details){return Object.freeze({ok:true,version:1,kind,reviewOnly:true,committed:false,scope:scope(a),...details});}
// Descriptor is a reviewed mapping from a real item or liquid owner, not a new catalog.
export function planConsumption(s,a,h,descriptor,enabled=false){
  const reason=check(s,a,h,enabled); if(reason)return deny(reason);
  const d=descriptor;
  if(!d||d.version!==1||d.sourceId!==a.sourceId||!int(d.food,0,CAP)||!int(d.water,0,CAP)||d.food+d.water===0||h.descriptorRevision!==d.revision||!id(d.revision)||h.sourceRevision!==a.sourceRevision||!id(a.sourceRevision))return deny('mapping-or-source');
  if(d.kind==='item'){
    if(!/^artifice:consumable:[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(d.sourceId)||h.availableUnits<1||!int(h.availableUnits,1)||d.units!==1)return deny('item-unavailable');
  }else if(d.kind==='liquid'){
    if(d.liquidId!=='water'||h.safeToDrink!==true||h.sourceReachable!==true||d.food!==0||!int(d.units,1,8)||!int(h.availableUnits,d.units,8))return deny('unsafe-liquid');
  }else return deny('source-kind');
  const food=Math.min(CAP-s.food,d.food), water=Math.min(CAP-s.water,d.water);
  if(food+water===0)return deny('full');
  const nextState=Object.freeze({...s,revision:s.revision+1,food:s.food+food,water:s.water+water,foodCarry:s.food+food===CAP?0:s.foodCarry,waterCarry:s.water+water===CAP?0:s.waterCarry});
  return proposal(a,'consumption',{descriptorRevision:d.revision,sourceRevision:a.sourceRevision,debit:Object.freeze({kind:d.kind,sourceId:d.sourceId,units:d.units}),delta:Object.freeze({food,water}),nextState});
}
// Rest or nourishment only proposes bounded recovery to the existing health/status owner.
// Caller must verify the complete interval and commit the outcome through owner authority.
export function planRecovery(s,a,h,policy,enabled=false){
  const reason=check(s,a,h,enabled); if(reason)return deny(reason);
  const p=policy;
  if(!p||p.version!==1||!id(p.revision)||h.policyRevision!==p.revision||!int(p.maxRecovery,1,100000)||!int(p.minActiveMs,1,600000)||!int(h.completedActiveMs,p.minActiveMs,600000)||h.completedActiveMs>h.activeMs||h.safeRest!==true||h.inCombat!==false||h.continuous!==true)return deny('unsafe-or-incomplete-recovery');
  if(!id(h.healthRevision)||!int(h.healthMax,1,100000)||!int(h.health,0,h.healthMax)||h.health===0||h.health===h.healthMax)return deny('no-eligible-deficit');
  if(!int(p.minFood,0,CAP)||!int(p.minWater,0,CAP)||s.food<p.minFood||s.water<p.minWater)return deny('insufficient-nourishment');
  if(a.kind!=='rest')return deny('unsupported-recovery-source');
  return proposal(a,'ordinary-rest',{policyRevision:p.revision,healthRevision:h.healthRevision,requestedRecovery:Math.min(p.maxRecovery,h.healthMax-h.health),completedActiveMs:h.completedActiveMs});
}
