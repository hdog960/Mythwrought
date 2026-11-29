import test from 'node:test';
import assert from 'node:assert/strict';
import {religionPendingPlans} from '../src/age-of-divinity/pending-plans.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
function qualify(api,gi,settlement,divinity,policies,assert){
 let n=0;const ck=(x,m)=>{assert(x,m);n++};
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"},covenant=divinity.religions[0].id,policy=policies.catalog[0];
 for(const action of ["offer","prayer","reward"]){
  const initial=settlement.validate({...settlement.initial("scope"),core:divinity.snapshot({...divinity.initial("scope"),active:covenant,records:[{id:covenant,devotion:900,joins:1}]})});
  let raw,reservation,clearSnapshot,allowCancel=false,verifyCommitted=true,mutatePending=false,headroomAllowed=true;
  const validateState=v=>{try{const a=JSON.parse(v);settlement.validate(a.divinity);return Number.isSafeInteger(a.items)&&a.items>=0&&Number.isSafeInteger(a.effects)&&Object.hasOwn(a,"divinityPending")}catch{return false}};
  const settlementOwner={validateState,resolve:q=>{const x={actorId:q.actorId,expectedRevision:q.expectedRevision,claim:"fixture:effect:"+q.attemptId,kind:action,scope:"scope",tick:100,covenant,joinEpoch:1};return action==="offer"?{...x,siteAuthorized:true,category:policy.offering.category,itemId:"fixture:item",target:"fixture:site",quality:3,quantity:policy.offering.quantity,ownedQuantity:4}:action==="prayer"?{...x,prayerId:policy.prayer.id,canonicalAbilityId:"fixture:ability",abilityAuthorized:true,contextEligible:true,availableCost:100}:{...x,rewardId:policy.rewards[0].id,canonicalRewardId:"fixture:reward",rewardAuthorized:true,trialCompleted:true}},applyEffect:(effect,state)=>{const a=JSON.parse(state);if(action==="offer")a.items-=JSON.parse(effect).quantity;a.effects++;if(mutatePending)a.divinityPending=null;return JSON.stringify(a)}};
  const host={scope:{worldId:"w",profileId:"p",generation:"g"},readContext:()=>({...scope,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({divinity:initial,divinityPending:null,items:4,effects:0}),validateState,plan:(q,state)=>q.source==="divinity-reserve"?api.reserve(q,state,ports):q.source==="divinity"?api.execute(q,state,ports,settlement):q.source==="divinity-clear"?api.clear(q,state,ports,gi):{claim:"fixture:other:"+q.attemptId,state,outcome:"{}"}};
  const ports={scope,gi:host,validateState,settlementOwner,resolveReservation:()=>reservation,verifyReservation:()=>true,verifyHeadroom:()=>headroomAllowed,reservationClaim:q=>"fixture:reserve:"+q.attemptId,verifyExecution:()=>true,verifyEffect:(_p,plan)=>{plan.state="mutated";return true},resolveClearSnapshot:()=>clearSnapshot,verifySnapshot:x=>x.raw===raw,verifyCommitted:()=>verifyCommitted,authorizeCancellation:()=>allowCancel,verifyClear:()=>true,clearClaim:q=>"fixture:clear:"+q.attemptId};
  raw=gi(undefined,{kind:"initialize"},host).next;
  const snap=()=>gi(raw,{kind:"snapshot"},host).result,read=()=>JSON.parse(gi(raw,{kind:"read"},host).result.state);
  const q=(source,id,rev=JSON.parse(raw).revision)=>({actorId:"a",source,sourceRevision:"v1",attemptId:id,expectedRevision:rev,evidence:"fixture"});
  const commit=req=>{const t=gi(raw,{kind:"commit",request:req},host);if(t.next)raw=t.next;return t};
  const reserve=id=>{const rq=q("divinity-reserve",id),act=q("divinity","action"+id,rq.expectedRevision+1);reservation={scope,pendingRevision:act.expectedRevision,action,request:{...act}};return {rq,act}};
  let x=reserve("one");headroomAllowed=false;ck(!commit(x.rq).result.ok,"unreserved headroom denied");headroomAllowed=true;ck(!commit(q("divinity","unreserved")).result.ok,"no unreserved action");ck(commit(x.rq).result.ok&&read().divinityPending.request.attemptId===x.act.attemptId,"canonical reserve");
  const saved=JSON.stringify(read().divinityPending);reservation.request.evidence="mutated";ck(JSON.stringify(read().divinityPending)===saved,"immutable reserved bytes");
  const alternate=reserve("alt");ck(!commit(alternate.rq).result.ok,"exclusive reservation");ck(!commit({...x.act,evidence:"changed"}).result.ok,"exact signature");
  mutatePending=true;ck(!commit(x.act).result.ok&&read().effects===0,"owner mutation rejected");mutatePending=false;
  ck(commit(x.act).result.ok&&read().effects===1,"exact action committed despite verification-copy mutation");ck(commit(x.act).result.replayed&&read().effects===1,"exact replay");
  clearSnapshot=snap();verifyCommitted=false;ck(!commit(q("divinity-clear","unverified")).result.ok,"unverified effect");verifyCommitted=true;
  ck(commit(q("divinity-clear","clear")).result.ok&&read().divinityPending===null,"terminal clear");ck(read().effects===1,"effect preserved");
  x=reserve("two");ck(commit(x.rq).result.ok,"second reserve");clearSnapshot=snap();ck(!commit(q("divinity-clear","early")).result.ok,"no premature clear");
  allowCancel=true;ck(commit(q("divinity-clear","cancel")).result.ok&&read().divinityPending===null,"atomic cancellation fence");ck(!commit(x.act).result.ok&&read().effects===1,"late original cannot commit");
  x=reserve("three");ck(commit(x.rq).result.ok,"third reserve");commit(q("other","intervening"));ck(!commit(x.act).result.ok,"intervening commit fences original");clearSnapshot=snap();ck(commit(q("divinity-clear","after-intervening")).result.ok&&read().divinityPending===null,"fenced stale clear");
 }
 return n;
}
test('canonical pending reservation, execution and fenced clear',()=>assert.equal(qualify(religionPendingPlans,gameplayTransition,religionSettlement,divinity,covenantPolicies,(v,m)=>assert.ok(v,m)),57));
