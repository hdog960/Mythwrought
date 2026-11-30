import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
function qualify(api,divinity,policies,assert){
 let n=0;const ck=(v,msg)=>{assert(v,msg);n++};const deny=(f,msg)=>{let d=false;try{f()}catch{d=true}ck(d,msg)};
 const scope="world:1:player:1",ids=divinity.religions.map(r=>r.id);
 const setup=(id,devotion=350)=>api.validate({...api.initial(scope),core:divinity.snapshot({...divinity.initial(scope),active:id,records:[{id,devotion,joins:1}]})});
 const base=(kind,id,tick=0,extra={})=>({kind,covenant:id,scope,tick,joinEpoch:1,...extra});
 for(const p of policies.catalog){
  const id=p.covenant,s=setup(id,900),o=p.offering;
  const offer=base("offer",id,1,{siteAuthorized:true,category:o.category,itemId:"fixture:item",target:"offering:one",quality:2,quantity:o.quantity,ownedQuantity:o.quantity});
  const r=api.transition(s,offer);ck(r.credited===12&&r.effect.quantity===2,"offering credit");ck(r.next.core.records[0].devotion===912,"offering devotion");
  deny(()=>api.transition(s,{...offer,ownedQuantity:1}),"insufficient inventory");
  deny(()=>api.transition(s,{...offer,siteAuthorized:false}),"unapproved site");
  deny(()=>api.transition(r.next,offer),"duplicate target");
  deny(()=>api.transition(setup(id,0),offer),"rank denial");
  const prayer=base("prayer",id,2,{prayerId:p.prayer.id,canonicalAbilityId:"fixture:ability",abilityAuthorized:true,contextEligible:true,availableCost:p.prayer.costUnits});
  const cast=api.transition(s,prayer);ck(cast.effect.costUnits===p.prayer.costUnits&&cast.next.prayerReadyAt===2+p.prayer.cooldownSeconds,"prayer plan");
  deny(()=>api.transition(cast.next,{...prayer,tick:3}),"cooldown");
  deny(()=>api.transition(s,{...prayer,availableCost:0}),"cost");
  deny(()=>api.transition(s,{...prayer,contextEligible:false}),"context");
  ck(api.transition(cast.next,{...prayer,tick:cast.next.prayerReadyAt}).reason==="prayer","cooldown boundary");
  for(const reward of p.rewards){
   const e=base("reward",id,3,{rewardId:reward.id,canonicalRewardId:"fixture:reward",rewardAuthorized:true,trialCompleted:true});
   const state=setup(id,divinity.thresholds[reward.rank]);
   const claim=api.transition(state,e);ck(claim.next.claimed.includes(reward.id)&&claim.effect.rewardType===reward.type,"claim");
   deny(()=>api.transition(claim.next,e),"repeat claim");
   deny(()=>api.transition(setup(id,divinity.thresholds[reward.rank]-1),e),"reward rank");
   deny(()=>api.transition(state,{...e,rewardAuthorized:false}),"unmapped reward");
   if(reward.type==="item-candidate")deny(()=>api.transition(state,{...e,trialCompleted:false}),"trial gate");
  }
 }
 let s=api.initial(scope),a=ids[0],b=ids[1];
 s=api.transition(s,base("discover",a,0,{committed:true,sequence:1,discoveryKind:"shrine"})).next;
 s=api.transition(s,base("discover",b,0,{committed:true,sequence:2,discoveryKind:"ruin"})).next;
 s=api.transition(s,base("switch",a,0,{pendingSettled:true})).next;
 const activity=(sequence,tick,target,extra={})=>base("activity",a,tick,{sequence,target,committed:true,activity:"smithing",quality:3,...extra});
 for(let i=1;i<=3;i++){const r=api.transition(s,activity(i,599,"target"+i));ck(r.credited===20,"earned");s=r.next}
 let r=api.transition(s,activity(4,600,"target4"));ck(r.credited===0,"fixed boundary closed");s=r.next;
 s=api.transition(s,base("switch",b,601,{pendingSettled:true})).next;
 r=api.transition(s,base("activity",b,601,{sequence:5,target:"other",activity:"husbandry",committed:true,quality:3}));ck(r.credited===0,"global switch cap");s=r.next;
 s=api.transition(s,base("switch",a,602,{pendingSettled:true})).next;
 r=api.transition(s,activity(6,1198,"new",{joinEpoch:2}));ck(r.credited===0,"before rolling expiry");s=r.next;
 r=api.transition(s,activity(7,1199,"target1",{joinEpoch:2}));ck(r.credited===20,"rolling expiry");s=r.next;
 r=api.transition(s,activity(8,1200,"target1",{joinEpoch:2}));ck(r.credited===0,"repeat");s=r.next;
 r=api.transition(s,activity(9,1200,"target2"));ck(r.credited===0,"old epoch");s=r.next;
 deny(()=>api.transition(s,activity(9,1200,"target2",{joinEpoch:2})),"sequence replay");
 deny(()=>api.transition(s,activity(10,1199,"target2",{joinEpoch:2})),"clock regression");
 ck(JSON.stringify(api.validate(JSON.parse(JSON.stringify(s))))===JSON.stringify(s),"restore");
 deny(()=>api.validate({...s,recent:[...s.recent,...s.recent]}),"duplicate history");
 deny(()=>api.transition(s,base("switch",b,1200,{pendingSettled:false})),"pending receipt");
 const w=ids[7],ws=setup(w);r=api.transition(ws,base("activity",w,1,{sequence:1,target:"site",activity:"region-discovery",committed:true,quality:3,firstDiscovery:false}));ck(r.credited===0,"non-novel discovery");
 return n;
}
test('religion settlement policies',()=>assert.equal(qualify(religionSettlement,divinity,covenantPolicies,(v,m)=>assert.ok(v,m)),207));
