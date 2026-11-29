// SE6: candidate consequence decision only; no health/status mutation or replay store.
const id=v=>typeof v==='string'&&v.length>0&&v.length<=128;
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const MAX=Number.MAX_SAFE_INTEGER;
const deny=reason=>Object.freeze({ok:false,reason});
// Observations and the policy must be supplied by the authorized host and health owner.
// A successful proposal never constitutes a committed consequence.
export function planSubmersionConsequence(a,o,p,enabled=false){
 if(enabled!==true)return deny('disabled');
 if(!a||!o||!p||!['worldId','profileId','actorId','sessionId','attemptId','geometryRevision','healthRevision','policyRevision','equipmentRevision'].every(k=>id(a[k])&&a[k]===o[k]))return deny('scope');
 if(o.active!==true||o.visible!==true||o.creative!==false||o.cancelled!==false||o.interrupted!==false||o.contactKnown!==true||o.continuous!==true||o.ownerDecision!=='eligible'||o.replayStatus!=='unused')return deny('ineligible');
 if(p.version!==1||p.kind!=='submersion'||p.revision!==a.policyRevision||!int(p.headThresholdPermille,1,1000)||!int(p.minContactMs,1,600000)||!int(p.cooldownMs,1,600000)||!int(p.maxAmount,1,100000))return deny('policy');
 if(!int(o.headImmersionPermille,0,1000)||o.headImmersionPermille<p.headThresholdPermille||!int(o.contactMs,p.minContactMs,600000)||!int(o.activeMs,o.contactMs,MAX))return deny('contact');
 if(!(o.lastConsequenceActiveMs===null||int(o.lastConsequenceActiveMs,0,o.activeMs))||(o.lastConsequenceActiveMs!==null&&o.activeMs-o.lastConsequenceActiveMs<p.cooldownMs))return deny('cooldown');
 if(o.protectionKnown!==true||!int(o.resistancePermille,0,1000)||!int(o.health,1,100000))return deny('protection-or-health');
 const amount=Math.min(o.health,Math.floor(p.maxAmount*(1000-o.resistancePermille)/1000));
 if(amount===0)return deny('protected');
 return Object.freeze({ok:true,kind:'submersion',reviewOnly:true,committed:false,scope:Object.freeze({...a}),requestedAmount:amount});
}
