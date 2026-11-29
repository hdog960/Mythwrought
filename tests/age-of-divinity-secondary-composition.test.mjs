import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {religionComposition} from '../src/age-of-divinity/composition.mjs';
import {projectCombatStats} from '../src/age-of-valor/statistics.mjs';
function qualifySecondary(api,divinity,policies,settlement,project,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 const scope="fixture:secondary",contexts=["forge","cultivation","secret-search","celestial-search","guard","underground-hazard","water-restoration","landmark-search"];
 const families=["slashing","piercing","crushing","fire","frost","lightning","poison","arcane","resonance"];
 const base={maxHealth:100,maxStamina:100,maxMana:100,physicalAttack:10,magicalAttack:10,accuracy:1,criticalChance:0,criticalDamage:1,mitigation:0,healthRegen:0,staminaRegen:0,manaRegen:0,actionEfficiency:1,...Object.fromEntries(families.map(f=>["resistance."+f,0]))};
 const projection=project({base,health:{current:100,max:100},resources:{stamina:100,mana:100},layers:{skill:[{id:"fixture:skill",stat:"actionEfficiency",delta:.25}],equipment:[{id:"fixture:equipment",stat:"actionEfficiency",delta:.25}],status:[{id:"fixture:status",stat:"actionEfficiency",delta:.5}]}});
 ck(projection.stats.actionEfficiency===2,"actual projection");
 for(let i=0;i<8;i++){
  const p=policies.catalog[i],id=p.covenant,metric=p.benefits[4][1].metric;
  for(let rank=0;rank<5;rank++){
   const state=settlement.validate({...settlement.initial(scope),core:divinity.snapshot({...divinity.initial(scope),active:id,records:[{id,devotion:divinity.thresholds[rank],joins:1}]})});
   const r={scope,covenant:id,joinEpoch:1,metric,context:contexts[i],target:"fixture:target",sourceRevision:"fixture:v1"};
   // Owner fixture deliberately projects a generic stat into a synthetic
   // domain baseline; not an approved live specialized metric mapping.
   const base={...r,equipmentRevision:"equipment:1",skillRevision:"skill:1",statusRevision:"status:1",intrinsicUnits:100,units:100*projection.stats.actionEfficiency,minimumUnits:0,maximumUnits:300,religionApplied:false};
   let current=base;const host={readBaseline:()=>current,verifyBaseline:()=>true,verifyBenefit:()=>true,verifyComposition:()=>true};
   const bp=rank<2?0:p.benefits[rank][1].basisPoints;
   const q=api.compose(state,r,host);ck(rank<2?q===null:q?.units===200+bp/100,"secondary gate and intrinsic cap");
   if(rank<2)continue;
   current={...base,maximumUnits:201};ck(api.compose(state,r,host)?.units===201,"owner ceiling");
   current={...base,units:1,intrinsicUnits:1,maximumUnits:100};ck(api.compose(state,r,host)?.units===1,"no exaggerated discrete increase");
   current=base;ck(api.compose(state,{...r,context:"invalid"},host)===null,"context fence");
   ck(api.compose(state,r,{...host,verifyBenefit:()=>false})===null,"benefit authority");
   ck(api.compose(state,r,{...host,verifyComposition:()=>false})===null,"composition authority");
   ck(api.compose(state,{...r,joinEpoch:2},host)===null,"stale allegiance");
   current={...base,religionApplied:true};ck(api.compose(state,r,host)===null,"duplicate application denied");
   let reads=0;ck(api.compose(state,r,{...host,readBaseline:()=>++reads===1?base:{...base,statusRevision:"status:2"}})===null,"status changed");
  }
 }
 return n;
}
test('all secondary benefits against bounded owner baseline',()=>assert.equal(qualifySecondary(religionComposition,divinity,covenantPolicies,religionSettlement,projectCombatStats,(v,m)=>assert.ok(v,m)),233));
