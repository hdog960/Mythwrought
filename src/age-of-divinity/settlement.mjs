import {divinity} from './covenants.mjs';
import {covenantPolicies} from './policies.mjs';
// Candidate v2, not live-mounted; no standalone store or effect engine.
function makeSettlement(divinity,policies){
 const WINDOW=600,CAP=60,token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v),int=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const need=(v,msg)=>{if(!v)throw Error(msg)};
 const catalog=new Map(policies.catalog.map(p=>[p.covenant,p]));
 const rewards=new Map(policies.catalog.flatMap(p=>p.rewards.map(r=>[r.id,{...r,covenant:p.covenant}])));
 function validate(s){
  need(s?.version===2,"religion version");
  const core=divinity.snapshot(s.core);
  need(int(s.lastTick)&&int(s.prayerReadyAt)&&Array.isArray(s.recent)&&s.recent.length<=CAP&&Array.isArray(s.claimed)&&s.claimed.length<=rewards.size,"religion bounds");
  const targets=new Set();let sum=0,last=-1;
  const recent=s.recent.map(e=>{
   need(e&&catalog.has(e.covenant)&&core.records.some(r=>r.id===e.covenant&&r.joins>0)&&int(e.tick)&&e.tick<=s.lastTick&&s.lastTick-e.tick<WINDOW&&e.tick>=last&&token(e.target)&&int(e.points,1,CAP)&&!targets.has(e.target),"invalid rolling history");
   last=e.tick;targets.add(e.target);sum+=e.points;return {covenant:e.covenant,tick:e.tick,target:e.target,points:e.points};
  });
  need(sum<=CAP&&new Set(s.claimed).size===s.claimed.length&&s.claimed.every(id=>{const r=rewards.get(id);return r&&core.records.some(x=>x.id===r.covenant&&divinity.rank(x.devotion).index>=r.rank)}),"invalid claim or budget");
  return {version:2,core,lastTick:s.lastTick,prayerReadyAt:s.prayerReadyAt,recent,claimed:[...s.claimed]};
 }
 function initial(scope){return validate({version:2,core:divinity.initial(scope),lastTick:0,prayerReadyAt:0,recent:[],claimed:[]})}
 function current(s){const record=s.core.records.find(r=>r.id===s.core.active),policy=catalog.get(s.core.active);return {record,policy,rank:record?divinity.rank(record.devotion).index:-1}}
 function roll(s,tick){need(int(tick)&&tick>=s.lastTick,"clock regression");return {...s,lastTick:tick,recent:s.recent.filter(e=>tick-e.tick<WINDOW)}}
 function points(s,target,wanted){if(s.recent.some(e=>e.target===target))return 0;const record=current(s).record;return record?Math.max(0,Math.min(wanted,CAP-s.recent.reduce((n,e)=>n+e.points,0),2000-record.devotion)):0}
 function award(s,target,n){need(n>0,"zero award");const id=s.core.active;return validate({...s,core:divinity.snapshot({...s.core,records:s.core.records.map(r=>r.id===id?{...r,devotion:r.devotion+n}:r)}),recent:[...s.recent,{covenant:id,tick:s.lastTick,target,points:n}]})}
 // The caller is the canonical owner. Resolved facts are not player evidence;
 // they must be derived from the authenticated current aggregate and real producers.
 function transition(state,event){
  let s=validate(state);need(event&&event.scope===s.core.scope&&int(event.tick)&&event.tick>=s.lastTick,"scope/time");
  s=roll(s,event.tick);const {record,policy,rank}=current(s);
  const out=(next,effect,reason,credited=0)=>({next:validate(next),effect,reason,credited});
  if(event.kind==="discover"){
   need(event.committed===true,"discovery not committed");
   const r=divinity.discover(s.core,event,()=>({channel:"discovery",scope:event.scope,sequence:event.sequence,covenant:event.covenant,kind:event.discoveryKind}));
   need(r.changed,"discovery rejected");return out({...s,core:r.state},null,r.reason);
  }
  if(event.kind==="switch"){
   need(event.pendingSettled===true,"pending receipt fence");
   const r=divinity.allegiance(s.core,event.covenant);need(r.changed,"switch denied");return out({...s,core:r.state},null,"allegiance");
  }
  if(event.kind==="activity"){
   need(event.committed===true&&catalog.has(event.covenant)&&catalog.get(event.covenant).activities.includes(event.activity)&&token(event.target)&&int(event.quality,1,3)&&int(event.joinEpoch,1)&&event.sequence===s.core.cursors.activity+1&&int(event.sequence,1),"activity proof");
   s={...s,core:divinity.snapshot({...s.core,cursors:{...s.core.cursors,activity:event.sequence}})};
   if(!record||event.covenant!==s.core.active||event.joinEpoch!==record.joins)return out(s,null,"inactive-or-old-allegiance");
   if(["secret-discovery","celestial-discovery","underground-discovery","region-discovery","landmark-discovery"].includes(event.activity)&&event.firstDiscovery!==true)return out(s,null,"not-first-discovery");
   const n=points(s,event.target,[0,4,10,20][event.quality]);
   return n?out(award(s,event.target,n),null,"devotion",n):out(s,null,"rolling-cap-or-repeat");
  }
  need(record&&policy&&event.covenant===s.core.active&&event.joinEpoch===record.joins,"active allegiance");
  if(event.kind==="offer"){
   const o=policy.offering;need(rank>=o.rank&&event.siteAuthorized===true&&event.category===o.category&&token(event.itemId)&&token(event.target)&&int(event.quality,o.minimumQuality,3)&&event.quantity===o.quantity&&int(event.ownedQuantity,o.quantity),"offering eligibility");
   // No partial-price offerings: refuse before inventory consumption when the
   // full devotion value cannot be credited.
   const n=points(s,event.target,o.devotion);need(n===o.devotion,"offering budget");
   return out(award(s,event.target,n),{kind:"consume-item",itemId:event.itemId,quantity:o.quantity},"offering",n);
  }
  if(event.kind==="reward"){
   const r=rewards.get(event.rewardId);
   need(r&&r.covenant===s.core.active&&rank>=r.rank&&!s.claimed.includes(r.id)&&token(event.canonicalRewardId)&&event.rewardAuthorized===true,"reward eligibility");
   if(r.type==="item-candidate")need(event.trialCompleted===true,"sacred trial required");
   return out({...s,claimed:[...s.claimed,r.id]},{kind:"grant-reward",rewardType:r.type,rewardId:event.canonicalRewardId,policyId:r.id},"reward");
  }
  if(event.kind==="prayer"){
   const p=policy.prayer;need(rank>=p.rank&&event.prayerId===p.id&&token(event.canonicalAbilityId)&&event.abilityAuthorized===true&&event.contextEligible===true&&int(event.availableCost,p.costUnits)&&s.lastTick>=s.prayerReadyAt&&s.lastTick<=Number.MAX_SAFE_INTEGER-p.cooldownSeconds,"prayer eligibility");
   // A single player-wide cooldown survives faith switching. The canonical
   // ability engine owns cost, duration, actual effect and cancellation.
   return out({...s,prayerReadyAt:s.lastTick+p.cooldownSeconds},{kind:"activate-ability",abilityId:event.canonicalAbilityId,costUnits:p.costUnits,durationSeconds:p.durationSeconds},"prayer");
  }
  throw Error("unknown religion event");
 }
 // Candidate GI2 host.plan adapter. No I/O or second store. The owner must
 // compose and validate actual inventory/ability/reward effects on the same
 // aggregate, returning null on any denial. GI2 commits both or neither.
 function plan(request,raw,owner){
  try{
   need(request?.source==="divinity"&&token(request.actorId)&&int(request.expectedRevision)&&typeof raw==="string"&&raw.length<=65536&&[owner?.resolve,owner?.applyEffect,owner?.validateState].every(f=>typeof f==="function")&&owner.validateState(raw)===true,"owner");
   const aggregate=JSON.parse(raw),state=validate(aggregate.divinity);
   const event=owner.resolve(Object.freeze({...request}),raw);
   need(event&&event.actorId===request.actorId&&event.expectedRevision===request.expectedRevision&&token(event.claim),"event authority");
   const step=transition(state,event);
   const effect=step.effect?owner.applyEffect(JSON.stringify(step.effect),raw):raw;
   need(typeof effect==="string"&&effect.length<=65536&&owner.validateState(effect)===true,"effect denied");
   const updated=JSON.parse(effect);
   need(JSON.stringify(updated.divinity)===JSON.stringify(aggregate.divinity),"owner changed religion state");
   const next=JSON.stringify({...updated,divinity:step.next});
   need(next.length<=65536&&owner.validateState(next)===true,"aggregate invalid");
   return {claim:event.claim,state:next,outcome:JSON.stringify({kind:event.kind,reason:step.reason,credited:step.credited})};
  }catch{return null}
 }
 return {WINDOW,CAP,initial,validate,transition,plan};
}
export const religionSettlement=makeSettlement(divinity,covenantPolicies);
