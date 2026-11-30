import {covenantPolicies} from './policies.mjs';
import {religionBenefits} from './benefits.mjs';
function makeComposition(policies,benefits){
 const copy=x=>JSON.parse(JSON.stringify(x)),token=x=>typeof x==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x),int=x=>Number.isSafeInteger(x)&&x>=0&&x<=100000000;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 // Only a canonical owner may compute the existing equipment/skill/status
 // baseline and approve a metric-specific total floor/ceiling.
 function compose(state,request,host){
  try{
   const r=copy(request),st=copy(state),baseline=copy(host.readBaseline(copy(r),copy(st)));
   if(!baseline||baseline.scope!==r.scope||baseline.metric!==r.metric||baseline.context!==r.context||baseline.target!==r.target||baseline.sourceRevision!==r.sourceRevision||!token(baseline.equipmentRevision)||!token(baseline.skillRevision)||!token(baseline.statusRevision)||!int(baseline.intrinsicUnits)||baseline.intrinsicUnits<1||!int(baseline.units)||baseline.units<1||!int(baseline.minimumUnits)||!int(baseline.maximumUnits)||baseline.minimumUnits>baseline.units||baseline.maximumUnits<baseline.units||baseline.religionApplied!==false||host.verifyBaseline(copy(baseline),copy(r),copy(st))!==true)return null;
   // Quote against the already adjusted baseline, but bound the additional
   // religious change by the unmodified intrinsic value as well.
   const q=benefits.quote(st,{...r,baseUnits:baseline.units,minimumUnits:baseline.minimumUnits,maximumUnits:baseline.maximumUnits},host);
   if(!q)return null;
   const cap=Math.floor(baseline.intrinsicUnits*q.basisPoints/10000);
   const units=q.units<baseline.units?Math.max(q.units,baseline.units-cap):Math.min(q.units,baseline.units+cap);
   if(!same(host.readBaseline(copy(r),copy(st)),baseline)||host.verifyComposition(copy(baseline),{...q,units},copy(st))!==true)return null;
   return {...q,units,intrinsicUnits:baseline.intrinsicUnits,equipmentRevision:baseline.equipmentRevision,skillRevision:baseline.skillRevision,statusRevision:baseline.statusRevision,requiresOwnerCommit:true};
  }catch{return null}
 }
 // Original religious design intent, not assigned canonical effect IDs.
 const rows=[
 ["heat-exposure","reduce",1500,"hazard"],
 ["living-restoration","increase",1200,"restoration"],
 ["stealth-noise","reduce",1800,"stealth"],
 ["spell-cost","reduce",1200,"magic"],
 ["guard-stagger","reduce",1600,"guard"],
 ["deep-hazard","reduce",1500,"underground"],
 ["water-restoration","increase",1200,"aquatic"],
 ["landmark-clue-range","increase",1800,"exploration"]];
 const prayers=Object.freeze(policies.catalog.map((p,i)=>Object.freeze({covenant:p.covenant,prayerId:p.prayer.id,metric:rows[i][0],direction:rows[i][1],basisPoints:rows[i][2],context:rows[i][3],durationSeconds:p.prayer.durationSeconds,costUnits:p.prayer.costUnits,cooldownSeconds:p.prayer.cooldownSeconds,target:"self",stacking:"exclusive",status:"pending-owner-mapping"})));
 function prayer(state,request,host){
  try{
   const r=copy(request),st=copy(state),p=prayers.find(x=>x.prayerId===r.prayerId&&x.covenant===r.covenant);
   if(!p||r.context!==p.context||r.targetActorId!==r.actorId||!token(r.actorId)||!token(r.sourceRevision))return null;
   const m=copy(host.readPrayerMapping(copy(p),copy(r)));
   if(!m||m.status!=="approved"||m.prayerId!==p.prayerId||m.covenant!==p.covenant||!token(m.revision)||m.abilityId!==r.canonicalAbilityId||!token(m.effectId)||!["mana","stamina"].includes(m.resource)||m.metric!==p.metric||m.direction!==p.direction||m.basisPoints!==p.basisPoints||m.durationSeconds!==p.durationSeconds||m.stacking!==p.stacking||host.verifyPrayerMapping(copy(m),copy(p),copy(r),copy(st))!==true)return null;
   const d=copy(host.readAbility(m.abilityId));
   if(!d||d.id!==m.abilityId||d.type!=="ability"&&d.type!=="spell"||d.delivery!=="self"||d.damage.length!==0||d.critical!==false||d.timing.cooldownMs!==p.cooldownSeconds*1000||d.cost[m.resource]!==p.costUnits||d.cost[m.resource==="mana"?"stamina":"mana"]!==0||d.effects.length!==1||d.effects[0]!==m.effectId||host.verifyCanonicalEffect(copy(m),copy(d),copy(st),copy(r))!==true)return null;
   const q=benefits.prayerQuote(st,r,host);
   if(!q||!same(host.readPrayerMapping(copy(p),copy(r)),m)||!same(host.readAbility(m.abilityId),d))return null;
   return {...q,profile:p,mappingRevision:m.revision,canonicalEffectId:m.effectId,resource:m.resource,requiresOwnerCommit:true};
  }catch{return null}
 }
 return {compose,prayer,prayers};
}
export const religionComposition=makeComposition(covenantPolicies,religionBenefits);
