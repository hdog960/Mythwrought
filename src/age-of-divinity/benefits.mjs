import {divinity} from './covenants.mjs';
import {covenantPolicies} from './policies.mjs';
import {religionSettlement} from './settlement.mjs';
function makeBenefits(divinity,policies,settlement){
 const copy=x=>JSON.parse(JSON.stringify(x)),token=x=>typeof x==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
 // Direction and applicability are explicit. No universal damage, XP,
 // item drop or movement multiplier; no second ability or inventory engine.
 const definitions=[
 ["forge-cost","reduce","forge"],["forge-quality","increase","forge"],
 ["animal-care-cost","reduce","animal-care"],["cultivation-yield","increase","cultivation"],
 ["stealth-noise","reduce","stealth"],["secret-clue-range","increase","secret-search"],
 ["magic-cost","reduce","magic"],["celestial-clue-range","increase","celestial-search"],
 ["guard-cost","reduce","guard"],["guard-stagger-resistance","increase","guard"],
 ["mining-cost","reduce","mining"],["underground-hazard-resistance","increase","underground-hazard"],
 ["fishing-cost","reduce","fishing"],["water-restoration-efficiency","increase","water-restoration"],
 ["travel-endurance-cost","reduce","travel"],["landmark-clue-range","increase","landmark-search"]];
 const metrics=new Map(definitions.map(([id,direction,context])=>[id,{direction,context}]));
 function quote(state,request,host){
  try{
   const st=settlement.validate(state),record=st.core.records.find(r=>r.id===st.core.active),policy=policies.catalog.find(p=>p.covenant===st.core.active);
   if(!record||!policy||!request||request.scope!==st.core.scope||request.covenant!==record.id||request.joinEpoch!==record.joins||!token(request.metric)||!token(request.sourceRevision)||!token(request.target)||!Number.isSafeInteger(request.baseUnits)||request.baseUnits<1||request.baseUnits>1e8||!Number.isSafeInteger(request.minimumUnits)||request.minimumUnits<0||request.minimumUnits>request.baseUnits||!Number.isSafeInteger(request.maximumUnits)||request.maximumUnits<request.baseUnits||request.maximumUnits>1e8)return null;
   const rank=divinity.rank(record.devotion).index,benefit=policy.benefits[rank].find(b=>b.metric===request.metric),def=metrics.get(request.metric);
   if(!benefit||!def||request.context!==def.context||host.verifyBenefit(copy(request),copy(st),copy(def))!==true)return null;
   // Round the absolute change down, so tiny discrete quantities never
   // receive free resources or an exaggerated reduction. Preserve host bounds.
   const delta=Math.floor(request.baseUnits*benefit.basisPoints/10000);
   const units=def.direction==="reduce"?Math.max(1,request.minimumUnits,request.baseUnits-delta):Math.min(request.maximumUnits,request.baseUnits+delta);
   return {metric:request.metric,covenant:record.id,joinEpoch:record.joins,sourceRevision:request.sourceRevision,target:request.target,baseUnits:request.baseUnits,units,basisPoints:benefit.basisPoints,requiresOwnerCommit:true};
  }catch{return null}
 }
 function prayerQuote(state,request,host){
  try{
   const st=settlement.validate(state),record=st.core.records.find(r=>r.id===st.core.active),policy=policies.catalog.find(p=>p.covenant===st.core.active);
   if(!record||!policy||!request||request.scope!==st.core.scope||request.covenant!==record.id||request.joinEpoch!==record.joins||!token(request.sourceRevision)||!token(request.canonicalAbilityId)||request.prayerId!==policy.prayer.id||host.verifyPrayer(copy(request),copy(st))!==true)return null;
   const step=settlement.transition(st,{...request,kind:"prayer",abilityAuthorized:true,contextEligible:true});
   return {effect:step.effect,readyAt:step.next.prayerReadyAt,sourceRevision:request.sourceRevision,requiresOwnerCommit:true};
  }catch{return null}
 }
 return {quote,prayerQuote};
}
export const religionBenefits=makeBenefits(divinity,covenantPolicies,religionSettlement);
