import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {religionComposition} from '../src/age-of-divinity/composition.mjs';
import {projectCombatStats} from '../src/age-of-valor/statistics.mjs';
import {createCombatRegistry} from '../src/age-of-valor/registry.mjs';
function qualify(api,divinity,policies,settlement,projectCombatStats,createCombatRegistry,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 const scope="fixture:composition";
 const families=["slashing","piercing","crushing","fire","frost","lightning","poison","arcane","resonance"];
 const base={maxHealth:100,maxStamina:100,maxMana:100,physicalAttack:10,magicalAttack:10,accuracy:1,criticalChance:0,criticalDamage:1,mitigation:0,healthRegen:0,staminaRegen:0,manaRegen:0,actionEfficiency:1,...Object.fromEntries(families.map(f=>["resistance."+f,0]))};
 const actual=projectCombatStats({base,health:{current:100,max:100},resources:{stamina:100,mana:100},layers:{skill:[{id:"fixture:skill",stat:"actionEfficiency",delta:.25}],equipment:[{id:"fixture:gear",stat:"actionEfficiency",delta:.25}]}});
 ck(actual.stats.actionEfficiency===1.5,"actual existing skill equipment projection");
 const contexts=["forge","animal-care","stealth","magic","guard","mining","fishing","travel"];
 for(let i=0;i<8;i++){
  const p=policies.catalog[i],profile=api.prayers[i],c=p.covenant;
  const st=settlement.validate({...settlement.initial(scope),core:divinity.snapshot({...divinity.initial(scope),active:c,records:[{id:c,devotion:2000,joins:1}]})});
  const r={scope,covenant:c,joinEpoch:1,metric:p.benefits[4][0].metric,context:contexts[i],target:"fixture:target",sourceRevision:"fixture:v1"};
  // Controlled owner chooses a metric-specific baseline from actual stat
  // projection; no claim actionEfficiency maps to any live religious metric.
  const baseline={...r,equipmentRevision:"gear:1",skillRevision:"skill:1",statusRevision:"status:1",intrinsicUnits:100,units:Math.round(100/actual.stats.actionEfficiency),minimumUnits:60,maximumUnits:100,religionApplied:false};
  let value=baseline;
  const host={readBaseline:()=>value,verifyBaseline:()=>true,verifyBenefit:()=>true,verifyComposition:()=>true};
  let q=api.compose(st,r,host);ck(q?.units===61&&q.baseUnits===67,"existing baseline retained");
  value={...baseline,units:200,maximumUnits:300};q=api.compose(st,r,host);ck(q?.units===190,"intrinsic cap prevents amplified delta");
  value={...baseline,minimumUnits:65};ck(api.compose(st,r,host)?.units===65,"owner floor");
  value={...baseline,religionApplied:true};ck(api.compose(st,r,host)===null,"double layer denied");
  value=baseline;ck(api.compose(st,r,{...host,verifyBaseline:()=>false})===null,"unverified baseline");
  ck(api.compose(st,r,{...host,verifyComposition:()=>false})===null,"owner composition denial");
  ck(api.compose(st,{...r,sourceRevision:"stale"},host)===null,"revision fence");
  let reads=0;ck(api.compose(st,r,{...host,readBaseline:()=>++reads===1?baseline:{...baseline,skillRevision:"skill:2"}})===null,"changed equipment/skill baseline");
  const abilityId="fixture:prayer"+i,effectId="fixture:effect"+i;
  const defs=[{id:abilityId,version:1,scope:"fixture",type:"ability",requirements:[],delivery:"self",damage:[],power:"none",reach:0,timing:{windupMs:1,activeMs:1,recoveryMs:1,cooldownMs:p.prayer.cooldownSeconds*1000},cost:{mana:p.prayer.costUnits,stamina:0},critical:false,geometry:{shape:"self",radius:0,maxTargets:1},effects:[effectId],hooks:{animation:null,feedback:null}}];
  const registry=createCombatRegistry(defs);
  const request={scope,covenant:c,joinEpoch:1,tick:1,actorId:"actor",targetActorId:"actor",context:profile.context,sourceRevision:"fixture:v1",prayerId:p.prayer.id,canonicalAbilityId:abilityId,availableCost:p.prayer.costUnits};
  const mapping={status:"approved",revision:"fixture:mapping",prayerId:p.prayer.id,covenant:c,abilityId,effectId,resource:"mana",metric:profile.metric,direction:profile.direction,basisPoints:profile.basisPoints,durationSeconds:8,stacking:"exclusive"};
  const ph={readPrayerMapping:()=>mapping,verifyPrayerMapping:()=>true,readAbility:id=>registry.get(id),verifyCanonicalEffect:()=>true,verifyPrayer:()=>true};
  const pr=api.prayer(st,request,ph);ck(pr?.canonicalEffectId===effectId&&pr.profile.metric===profile.metric&&pr.effect.costUnits===p.prayer.costUnits,"actual registry fixture approved prayer");
  ck(api.prayer(st,request,{...ph,readPrayerMapping:()=>({...mapping,status:"pending-owner-mapping"})})===null,"pending never admitted");
  ck(api.prayer(st,request,{...ph,verifyCanonicalEffect:()=>false})===null,"effect proof required");
  ck(api.prayer(st,{...request,targetActorId:"other"},ph)===null,"self only");
  ck(api.prayer(st,{...request,context:"wrong"},ph)===null,"context only");
  ck(api.prayer(st,request,{...ph,readPrayerMapping:()=>({...mapping,basisPoints:9999})})===null,"effect strength exact");
  ck(api.prayer(st,request,{...ph,readAbility:id=>({...registry.get(id),cost:{mana:0,stamina:0}})})===null,"canonical cost exact");
  ck(api.prayer(st,request,{...ph,readAbility:id=>({...registry.get(id),effects:[effectId,"fixture:extra"]})})===null,"no unrelated effects");
  ck(api.prayer(st,request,{...ph,verifyPrayerMapping:()=>false})===null,"mapping authority");
  ck(api.prayer(st,{...request,availableCost:0},ph)===null,"resource eligibility");
 }
 ck(new Set(api.prayers.map(x=>x.metric)).size===8,"eight distinct prayer intents");
 return n;
}
test('religion composition and distinct canonical prayer candidates',()=>assert.equal(qualify(religionComposition,divinity,covenantPolicies,religionSettlement,projectCombatStats,createCombatRegistry,(v,m)=>assert.ok(v,m)),146));
