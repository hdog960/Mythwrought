import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {religionBenefits} from '../src/age-of-divinity/benefits.mjs';
function qualifyMix(divinity,policies,settlement,benefits,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 const scope="balance:mixed",deny=(st,e)=>{try{settlement.transition(st,e);return false}catch{return true}};
 for(let i=0;i<8;i++){
  const p=policies.catalog[i],other=policies.catalog[(i+1)%8],c=p.covenant;
  let st=settlement.validate({...settlement.initial(scope),core:divinity.snapshot({...divinity.initial(scope),active:c,records:[{id:c,devotion:350,joins:1},{id:other.covenant,devotion:350,joins:1}]})});
  let tick=0,seq=0;
  const active=()=>policies.catalog.find(p=>p.covenant===st.core.active);
  const facts=()=>({scope,tick,covenant:st.core.active,joinEpoch:st.core.records.find(r=>r.id===st.core.active).joins});
  const act=(quality,target,firstDiscovery=true,joinEpoch=facts().joinEpoch,activity=active().activities[0])=>({kind:"activity",...facts(),sequence:++seq,quality,target,committed:true,activity,firstDiscovery,joinEpoch});
  const earn=e=>{const r=settlement.transition(st,e);st=r.next;return r.credited};
  const offer=target=>({kind:"offer",...facts(),siteAuthorized:true,category:active().offering.category,itemId:"fixture:item:"+i,target,quality:2,quantity:2,ownedQuantity:2});
  const switchTo=id=>{st=settlement.transition(st,{kind:"switch",scope,tick,covenant:id,pendingSettled:true}).next};
  ck(earn(act(3,"fixture:a"))===20&&earn(act(3,"fixture:b"))===20,"40 points");
  const e=offer("fixture:offering");
  ck(deny(st,{...e,ownedQuantity:1}),"insufficient items");
  ck(deny(st,{...e,quality:1}),"quality floor");
  ck(deny(st,{...e,category:"wrong"}),"category fence");
  ck(deny(st,{...e,siteAuthorized:false}),"site fence");
  let r=settlement.transition(st,e);st=r.next;ck(r.credited===12&&r.effect.quantity===2&&r.effect.itemId===e.itemId,"exact offering plan");
  ck(deny(st,offer("fixture:offering")),"same target");
  ck(deny(st,offer("fixture:unaffordable")),"partial devotion offering refused");
  ck(earn(act(3,"fixture:partial"))===8,"activity partial cap");
  ck(st.recent.reduce((a,b)=>a+b.points,0)===60,"rolling cap");
  tick=599;switchTo(other.covenant);
  ck(earn(act(3,"fixture:switch"))===0,"switch cannot reset rolling cap");
  ck(deny(st,offer("fixture:other")),"global offering budget");
  tick=600;ck(earn(act(3,"fixture:boundary"))===20,"exact rolling boundary");
  switchTo(c);ck(earn(act(3,"fixture:old",true,1))===0,"old epoch");
  const discovery=p.activities.find(x=>x.endsWith("discovery"));
  if(discovery){ck(earn(act(3,"fixture:old-discovery",false,facts().joinEpoch,discovery))===0,"repeat discovery not eligible");ck(earn(act(3,"fixture:new-discovery",true,facts().joinEpoch,discovery))===20,"first discovery eligible")}
  const q={kind:"prayer",...facts(),prayerId:p.prayer.id,canonicalAbilityId:"fixture:ability",availableCost:p.prayer.costUnits,abilityAuthorized:true,contextEligible:true,sourceRevision:"fixture:v1"};
  ck(benefits.prayerQuote(st,{...q,availableCost:p.prayer.costUnits-1},{verifyPrayer:()=>true})===null,"prayer cost bound");
  r=settlement.transition(st,q);st=r.next;tick=st.prayerReadyAt-1;ck(deny(st,{...q,tick}),"cooldown one tick early");tick++;ck(benefits.prayerQuote(st,{...q,tick},{verifyPrayer:()=>true})?.readyAt===tick+p.prayer.cooldownSeconds,"exact cooldown boundary");
 }
 return n;
}
test('mixed faith rolling budget and offering boundaries',()=>assert.equal(qualifyMix(divinity,covenantPolicies,religionSettlement,religionBenefits,(v,m)=>assert.ok(v,m)),144));
