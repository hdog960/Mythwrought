import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewPrayerEffect} from '../src/age-of-divinity/effect-review.mjs';
import {religionComposition} from '../src/age-of-divinity/composition.mjs';
import {religionPendingPlans} from '../src/age-of-divinity/pending-plans.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createCombatRegistry} from '../src/age-of-valor/registry.mjs';
function qualify(review,composition,plans,settlement,divinity,policies,gi,createRegistry,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"},religionScope="fixture:effect";
 for(let i=0;i<8;i++){
  const p=policies.catalog[i],profile=composition.prayers[i],id=p.covenant,abilityId="fixture:prayer"+i,effectId="fixture:effect"+i;
  const initial=settlement.validate({...settlement.initial(religionScope),core:divinity.snapshot({...divinity.initial(religionScope),active:id,records:[{id,devotion:900,joins:1}]})});
  const reg=createRegistry([{id:abilityId,version:1,scope:"fixture",type:"ability",requirements:[],delivery:"self",damage:[],power:"none",reach:0,timing:{windupMs:1,activeMs:1,recoveryMs:1,cooldownMs:p.prayer.cooldownSeconds*1000},cost:{mana:p.prayer.costUnits,stamina:0},critical:false,geometry:{shape:"self",radius:0,maxTargets:1},effects:[effectId],hooks:{animation:null,feedback:null}}]);
  const mapping={status:"approved",revision:"fixture:mapping",prayerId:p.prayer.id,covenant:id,abilityId,effectId,resource:"mana",metric:profile.metric,direction:profile.direction,basisPoints:profile.basisPoints,durationSeconds:8,stacking:"exclusive"};
  const prayerOwner={readPrayerMapping:()=>mapping,verifyPrayerMapping:()=>true,readAbility:k=>reg.get(k),verifyCanonicalEffect:()=>true,verifyPrayer:()=>true};
  let raw,reservation,guard=true;
  const validateState=v=>{try{const x=JSON.parse(v);settlement.validate(x.divinity);return Number.isSafeInteger(x.mana)&&x.mana>=0&&Array.isArray(x.effects)&&Object.hasOwn(x,"divinityPending")}catch{return false}};
  const resolve=q=>({kind:"prayer",scope:religionScope,covenant:id,joinEpoch:1,tick:10,actorId:"a",targetActorId:"a",expectedRevision:q.expectedRevision,sourceRevision:q.sourceRevision,claim:"fixture:prayer:"+q.attemptId,context:profile.context,prayerId:p.prayer.id,canonicalAbilityId:abilityId,availableCost:100,abilityAuthorized:true,contextEligible:true});
  const settlementOwner={validateState,resolve,applyEffect:(effect,state)=>{const x=JSON.parse(state),e=JSON.parse(effect);x.mana-=e.costUnits;x.effects.push({id:effectId,duration:e.durationSeconds});return JSON.stringify(x)}};
  const g={scope:{worldId:"w",profileId:"p",generation:"g"},readContext:()=>({...scope,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({divinity:initial,divinityPending:null,mana:100,effects:[]}),validateState,commitGuard:()=>guard,plan:(q,state)=>q.source==="divinity-reserve"?plans.reserve(q,state,ports):plans.execute(q,state,ports,settlement)};
  const ports={scope,validateState,settlementOwner,resolveReservation:()=>reservation,verifyReservation:()=>true,verifyHeadroom:()=>true,reservationClaim:()=> "fixture:reserve",verifyExecution:()=>true,verifyEffect:()=>true};
  raw=gi(undefined,{kind:"initialize"},g).next;
  const q=(source,id,rev)=>({actorId:"a",source,sourceRevision:"fixture:v1",attemptId:id,expectedRevision:rev,evidence:"fixture"}),rq=q("divinity-reserve","reserve",0),action=q("divinity","action",1);
  reservation={scope,pendingRevision:1,action:"prayer",request:action};
  const commit=req=>{const t=gi(raw,{kind:"commit",request:req},g);if(t.next)raw=t.next;return t};
  ck(commit(rq).result.ok,"actual reservation");
  const snapshot=()=>gi(raw,{kind:"snapshot"},g).result,before=snapshot();
  guard=false;ck(!commit(action).result.ok&&raw===before.raw,"new GI2 guard rejects effect");guard=true;
  ck(commit(action).result.ok,"actual prayer transaction");const after=snapshot();
  const host={scope,gi:g,pendingOwner:ports,prayerOwner,verifyHistoricalPair:(a,z)=>a.raw===before.raw&&z.raw===after.raw,verifyReservationReceipt:()=>true,resolveHistoricalPrayer:resolve,verifyExactEffect:(quote,a,z)=>{const x=JSON.parse(a),y=JSON.parse(z);return y.mana===x.mana-quote.effect.costUnits&&y.effects.length===x.effects.length+1&&sameForTest(y.effects.at(-1),{id:quote.canonicalEffectId,duration:quote.effect.durationSeconds})}};
  const w=review(before,after,host,gi);ck(w?.effectId===effectId&&w.claim==="fixture:prayer:action"&&!w.acknowledgmentAuthorized,"exact effect witness");
  ck(review(before,after,{...host,verifyHistoricalPair:()=>false},gi)===null,"snapshot authority");
  ck(review(before,after,{...host,verifyReservationReceipt:()=>false},gi)===null,"reservation authority");
  ck(review(before,after,{...host,verifyExactEffect:()=>false},gi)===null,"effect authority");
  ck(review(before,after,{...host,prayerOwner:{...prayerOwner,readPrayerMapping:()=>({...mapping,status:"pending-owner-mapping"})}},gi)===null,"unapproved mapping");
  ck(review(before,after,{...host,resolveHistoricalPrayer:q=>({...resolve(q),claim:"wrong"})},gi)===null,"claim mismatch");
  const bad=JSON.parse(after.raw);const state=JSON.parse(bad.state);state.mana++;bad.state=JSON.stringify(state);
  ck(review(before,{...after,raw:JSON.stringify(bad)},{...host,verifyHistoricalPair:()=>true},gi)===null,"altered debit denied");
  const prefix=JSON.parse(after.raw);prefix.receipts[0].claim="fixture:altered";
  ck(review(before,{...after,raw:JSON.stringify(prefix)},{...host,verifyHistoricalPair:()=>true},gi)===null,"altered prefix denied");
  ck(review(after,after,host,gi)===null,"nonadjacent denied");
 }
 return n;
 function sameForTest(a,b){return JSON.stringify(a)===JSON.stringify(b)}
}
test('adjacent canonical prayer effect verification',()=>assert.equal(qualify(reviewPrayerEffect,religionComposition,religionPendingPlans,religionSettlement,divinity,covenantPolicies,gameplayTransition,createCombatRegistry,(v,m)=>assert.ok(v,m)),96));
