import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {sacredTrials} from '../src/age-of-divinity/trials-discovery.mjs';
import {religionBenefits} from '../src/age-of-divinity/benefits.mjs';
function qualify(api,divinity,policies,settlement,trials,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 const scope="balance:fixture",host={verifyBenefit:()=>true,verifyPrayer:()=>true},results=[];
 const deny=(state,event)=>{try{settlement.transition(state,event);return false}catch{return true}};
 const common=(state,covenant,tick)=>({scope,covenant,tick,joinEpoch:state.core.records.find(r=>r.id===covenant)?.joins??1});
 const contexts=[["forge","forge"],["animal-care","cultivation"],["stealth","secret-search"],["magic","celestial-search"],["guard","guard"],["mining","underground-hazard"],["fishing","water-restoration"],["travel","landmark-search"]];
 for(let i=0;i<policies.catalog.length;i++){
  const policy=policies.catalog[i],covenant=policy.covenant,other=policies.catalog[(i+1)%8].covenant;
  let st=settlement.initial(scope),tick=0,seq=0,actions=0,history=[];
  for(const id of [covenant,other])st=settlement.transition(st,{kind:"discover",scope,tick,committed:true,sequence:st.core.cursors.discovery+1,covenant:id,discoveryKind:"shrine"}).next;
  ck(st.core.records.length===2&&st.core.active===null,"discovery does not join");
  const switchTo=id=>{st=settlement.transition(st,{kind:"switch",scope,tick,covenant:id,pendingSettled:true}).next};
  switchTo(covenant);
  const activity=(quality,target,activity=policy.activities[0],firstDiscovery=true,epoch=st.core.records.find(r=>r.id===covenant).joins)=>({kind:"activity",...common(st,covenant,tick),sequence:++seq,committed:true,quality,target,activity,firstDiscovery,joinEpoch:epoch});
  const rankOf=()=>divinity.rank(st.core.records.find(r=>r.id===covenant).devotion).index;
  const prayer=()=>({...common(st,covenant,tick),kind:"prayer",prayerId:policy.prayer.id,canonicalAbilityId:"fixture:ability:"+i,availableCost:policy.prayer.costUnits,abilityAuthorized:true,contextEligible:true,sourceRevision:"fixture:v1"});
  const metric=policy.benefits[4][0].metric;
  const request=(metric,context,baseUnits=100)=>({...common(st,covenant,tick),metric,context,sourceRevision:"fixture:v1",target:"fixture:target",baseUnits,minimumUnits:0,maximumUnits:1000});
  ck(api.quote(st,request(metric,contexts[i][0]),host)===null,"initiate no blessing");
  ck(api.prayerQuote(st,prayer(),host)===null,"initiate no prayer");
  let r=settlement.transition(st,activity(1,"fixture:low"));st=r.next;ck(r.credited===4,"low quality");
  r=settlement.transition(st,activity(2,"fixture:medium"));st=r.next;ck(r.credited===10,"medium quality");
  r=settlement.transition(st,activity(3,"fixture:high"));st=r.next;ck(r.credited===20,"high quality");
  r=settlement.transition(st,activity(3,"fixture:high"));st=r.next;ck(r.credited===0,"repeat target");
  const earn=(quality,target)=>{const r=settlement.transition(st,activity(quality,target));st=r.next;actions++;return r.credited};
  // Actual progression, no direct devotion mutation or time estimates
  // presented as live gameplay. Controlled events at 600-second intervals.
  for(let rank=1;rank<=4;rank++){
   while(rankOf()<rank){tick+=600;earn(3,"fixture:progress:"+actions)}
   history.push({rank,actions,devotion:st.core.records.find(r=>r.id===covenant).devotion});
   ck(rankOf()===rank,"actual rank reached");
   const q=api.quote(st,request(metric,contexts[i][0]),host);ck(q?.units===100-Math.floor(policy.benefits[rank][0].basisPoints/100)&&q.requiresOwnerCommit,"primary bounded reduction");
   ck(api.quote(st,request(metric,"wrong-context"),host)===null,"wrong context denied");
   ck(api.quote(st,request(metric,contexts[i][0]),{...host,verifyBenefit:()=>false})===null,"owner denial");
   ck(api.quote(st,request(metric,contexts[i][0],1),host)?.units===1,"no free cost");
   ck(api.quote(st,{...request(metric,contexts[i][0]),joinEpoch:999},host)===null,"old epoch denied");
   const secondary=policy.benefits[4][1].metric,q2=api.quote(st,request(secondary,contexts[i][1]),host);
   ck(rank===1?q2===null:q2?.units===100+Math.floor(policy.benefits[rank][1].basisPoints/100),"secondary rank gate");
   ck(rank===1?api.prayerQuote(st,prayer(),host)===null:api.prayerQuote(st,prayer(),host)?.effect.costUnits===policy.prayer.costUnits,"prayer rank gate");
   if(rank>=2){
    const q=api.prayerQuote(st,prayer(),host);ck(q.effect.durationSeconds===8&&q.readyAt===tick+policy.prayer.cooldownSeconds,"prayer duration cooldown");
    ck(api.prayerQuote(st,prayer(),{...host,verifyPrayer:()=>false})===null,"prayer owner denial");
   }
   const available=policy.rewards.filter(r=>r.rank<=rank);
   for(const reward of available){
    if(st.claimed.includes(reward.id))continue;
    const event={kind:"reward",...common(st,covenant,tick),rewardId:reward.id,canonicalRewardId:"fixture:"+reward.id,rewardAuthorized:true,trialCompleted:false};
    if(reward.type==="item-candidate")ck(deny(st,event),"trial required for relic");
    const step=settlement.transition(st,{...event,trialCompleted:true});st=step.next;ck(step.effect.policyId===reward.id&&st.claimed.includes(reward.id),"exact reward plan");
    ck(deny(st,{...event,trialCompleted:true}),"repeat reward denied");
   }
   const proposal=trials.proposals.find(t=>t.covenant===covenant);ck(proposal?.rank===2&&proposal.repeatable===false&&proposal.stages.length===2,"trial proposal distinct");
   ck(trials.bind(proposal.policyId,null,()=>true,()=>true)===null,"unmapped trial cannot bind");
  }
  ck(st.core.records.find(r=>r.id===covenant).devotion===2000,"max rank");
  ck(earn(3,"fixture:max")===0,"max devotion cap");
  const q=prayer(),step=settlement.transition(st,q);st=step.next;ck(st.prayerReadyAt===tick+policy.prayer.cooldownSeconds,"canonical prayer cooldown");
  ck(deny(st,q),"duplicate cooldown denied");
  switchTo(other);ck(api.quote(st,request(metric,contexts[i][0]),host)===null,"no former allegiance benefits");
  switchTo(null);ck(api.quote(st,request(metric,contexts[i][0]),host)===null,"unaffiliated no bonuses");
  switchTo(covenant);ck(st.core.records.find(r=>r.id===covenant).devotion===2000&&st.prayerReadyAt===step.next.prayerReadyAt,"preserve devotion and cooldown");
  ck(api.prayerQuote(st,prayer(),host)===null,"switch cannot reset cooldown");
  const persisted=settlement.validate(JSON.parse(JSON.stringify(st)));ck(JSON.stringify(persisted)===JSON.stringify(st),"serialized state roundtrip");
  results.push({covenant,history,actions,claimed:st.claimed.length});
 }
 return {n,results};
}
test('eight covenant progression and scoped benefit balance',()=>assert.equal(qualify(religionBenefits,divinity,covenantPolicies,religionSettlement,sacredTrials,(v,m)=>assert.ok(v,m)).n,552));
