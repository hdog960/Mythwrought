import test from 'node:test';
import assert from 'node:assert/strict';
import {religionActionRecovery} from '../src/age-of-divinity/action-recovery.mjs';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
async function qualify(api,gi,settlement,divinity,policies,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"},covenant=divinity.religions[0].id,policy=policies.catalog[0];
 for(const action of ["offer","prayer","reward"]){
  const initial=settlement.validate({...settlement.initial("scope"),core:divinity.snapshot({...divinity.initial("scope"),active:covenant,records:[{id:covenant,devotion:900,joins:1}]})});
  let raw, pending=null, count=0, submits=0, fence=false, deny=false, clearFail=false, rejectAfterCommit=true, readFail=false;
  const valid=x=>{try{const o=JSON.parse(x);settlement.validate(o.divinity);return Number.isSafeInteger(o.items)&&o.items>=0&&Number.isSafeInteger(o.effects)}catch{return false}};
  const owner={validateState:valid,resolve:(q)=>{const common={actorId:q.actorId,expectedRevision:q.expectedRevision,claim:"fixture:"+q.attemptId,kind:action,scope:"scope",tick:100,covenant,joinEpoch:1};return action==="offer"?{...common,siteAuthorized:true,category:policy.offering.category,itemId:"fixture:item",target:"fixture:site",quality:3,quantity:policy.offering.quantity,ownedQuantity:4}:action==="prayer"?{...common,prayerId:policy.prayer.id,canonicalAbilityId:"fixture:ability",abilityAuthorized:true,contextEligible:true,availableCost:100}:{...common,rewardId:policy.rewards[0].id,canonicalRewardId:"fixture:reward",rewardAuthorized:true,trialCompleted:true}},applyEffect:(effect,state)=>{const x=JSON.parse(state);if(action==="offer")x.items-=JSON.parse(effect).quantity;x.effects++;return JSON.stringify(x)}};
  const g={scope:{worldId:"w",profileId:"p",generation:"g"},readContext:()=>({...scope,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({divinity:initial,items:4,effects:0}),validateState:valid,plan:(q,state)=>deny?null:settlement.plan(q,state,owner)};
  raw=gi(undefined,{kind:"initialize"},g).next;
  const snapshot=()=>gi(raw,{kind:"snapshot"},g).result;
  const h={scope,gi:g,readPending:()=>pending,verifyPending:x=>x.pendingRevision===count,verifySnapshot:x=>x.raw===raw,verifyCommitted:(p,row)=>row.claim==="fixture:"+p.request.attemptId,verifyFencedDenial:()=>fence,verifyCommand:(cmd,p)=>cmd.kind===p.action,reservePending:async cmd=>{if(pending)return null;pending={scope,pendingRevision:++count,action:cmd.kind,request:{actorId:"a",source:"divinity",sourceRevision:"v1",attemptId:"a"+count,expectedRevision:JSON.parse(raw).revision,evidence:"fixture"}};return pending},submit:async q=>{submits++;const r=gi(raw,{kind:"commit",request:q},g);if(r.next)raw=r.next;if(rejectAfterCommit)throw Error("lost reply");return r.result},readSnapshot:async()=>{if(readFail)throw Error("offline");return snapshot()},clearPending:async(p,proof)=>{if(clearFail||pending!==p)return false;pending=null;return true}};
  const ctrl=api.controller(h,gi);readFail=true;let r=await ctrl.submit({kind:action});ck(r.unknown&&ctrl.blocked()&&submits===1&&!!pending,"unknown after lost response "+action);
  ck((await ctrl.submit({kind:action})).unknown&&submits===1,"no duplicate");
  const reopened=api.controller(h,gi);ck(reopened.blocked(),"reopen lock");
  readFail=false;clearFail=true;r=await reopened.recover();ck(r.unknown&&reopened.blocked()&&!!pending,"failed CAS clear remains locked");
  clearFail=false;r=await reopened.recover();ck(r.ok&&r.terminal&&!reopened.blocked()&&pending===null&&submits===1,"exact retained recovery");
  const state=JSON.parse(gi(raw,{kind:"read"},g).result.state);ck(state.effects===1&&(action!=="offer"||state.items===2),"one effect only");
  deny=true;rejectAfterCommit=false;fence=false;r=await reopened.submit({kind:action});ck(r.unknown&&reopened.blocked(),"missing receipt not terminal");
  const altered={...pending,request:{...pending.request,evidence:"forged"}};ck(api.inspect(altered,snapshot(),{...h,verifyPending:()=>false},gi)===null,"unverified pending denied");
  fence=true;r=await reopened.recover();ck(r.terminal&&!r.ok&&!reopened.blocked(),"fenced denial clears");
  ck(JSON.parse(gi(raw,{kind:"read"},g).result.state).effects===1,"denial no effect");
 }
 return n;
}
test('exact religious pending action recovery',async()=>assert.equal(await qualify(religionActionRecovery,gameplayTransition,religionSettlement,divinity,covenantPolicies,(v,m)=>assert.ok(v,m)),30));
