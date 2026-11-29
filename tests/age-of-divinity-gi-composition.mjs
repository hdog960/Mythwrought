import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
// Run only in an authorized composition with the pinned GI2 module present.
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
function integration(api,divinity,policies,gi,assert){
 let n=0;const ck=(v,msg)=>{assert(v,msg);n++};const id=divinity.religions[0].id,scope="w:p:g:a";
 const religion=api.validate({...api.initial(scope),core:divinity.snapshot({...divinity.initial(scope),active:id,records:[{id,devotion:900,joins:1}]})});
 const canonicalScope={worldId:"w",profileId:"p",generation:"g"};
 const initial=JSON.stringify({divinity:religion,items:4,grants:[],ability:0});
 const valid=raw=>{try{const v=JSON.parse(raw);api.validate(v.divinity);return Number.isSafeInteger(v.items)&&v.items>=0&&Array.isArray(v.grants)&&Number.isSafeInteger(v.ability)&&v.ability>=0}catch{return false}};
 const facts=new Map();let denied=false;
 const owner={validateState:valid,resolve:q=>facts.get(q.evidence),applyEffect:(effect,raw)=>{if(denied)return null;const e=JSON.parse(effect),v=JSON.parse(raw);if(e.kind==="consume-item")v.items-=e.quantity;if(e.kind==="grant-reward")v.grants.push(e.rewardId);if(e.kind==="activate-ability")v.ability++;return JSON.stringify(v)}};
 const host={scope:canonicalScope,readContext:()=>({...canonicalScope,actorId:"a",mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:initial,validateState:valid,plan:(q,s)=>api.plan(q,s,owner)};
 let raw=gi(undefined,{kind:"initialize"},host).next;
 const request=(attempt,revision,fact)=>{facts.set(attempt,{scope,actorId:"a",expectedRevision:revision,covenant:id,joinEpoch:1,claim:"claim:"+attempt,...fact});return {actorId:"a",source:"divinity",sourceRevision:"v2",attemptId:attempt,expectedRevision:revision,evidence:attempt}};
 const read=()=>JSON.parse(gi(raw,{kind:"read"},host).result.state);
 const commit=q=>gi(raw,{kind:"commit",request:q},host);
 const offer=request("one",0,{kind:"offer",tick:1,siteAuthorized:true,category:"refined-metal",itemId:"fixture:metal",target:"fixture:offer",quality:2,quantity:2,ownedQuantity:4});
 denied=true;let x=commit(offer);ck(!x.next&&!x.result.ok&&read().items===4,"effect denial atomic");denied=false;
 x=commit(offer);ck(x.result.ok&&!!x.next,"offer committed");raw=x.next;ck(read().items===2&&read().divinity.core.records[0].devotion===912,"both effects committed");
 x=commit(offer);ck(x.result.replayed&&!x.next&&read().items===2,"GI replay no spend");
 const reward=request("two",1,{kind:"reward",tick:2,rewardId:policies.catalog[0].rewards[1].id,canonicalRewardId:"fixture:relic",rewardAuthorized:true,trialCompleted:true});
 x=commit(reward);ck(x.result.ok,"reward committed");raw=x.next;ck(read().grants.length===1&&read().divinity.claimed.length===1,"reward atomic");
 const repeat=request("three",2,{...facts.get("two"),expectedRevision:2,claim:"claim:three",tick:3});x=commit(repeat);ck(!x.next&&read().grants.length===1,"new attempt duplicate reward denied");
 const prayer=request("four",2,{kind:"prayer",tick:4,prayerId:policies.catalog[0].prayer.id,canonicalAbilityId:"fixture:ability",abilityAuthorized:true,contextEligible:true,availableCost:12});
 x=commit(prayer);ck(x.result.ok,"prayer committed");raw=x.next;ck(read().ability===1&&read().divinity.prayerReadyAt===49,"prayer atomic");
 const recovered=gi(raw,{kind:"recover",request:prayer},host);ck(recovered.result.replayed&&read().ability===1,"recovery");
 const stale=request("stale",2,{kind:"switch",tick:5,pendingSettled:true,covenant:null});ck(!commit(stale).next,"stale revision");
 const forged=request("wrong",3,{kind:"switch",tick:5,pendingSettled:true,covenant:null,actorId:"other"});ck(!commit(forged).next,"actor mismatch");
 return n;
}
test('religion GI2 pure composition',()=>assert.equal(integration(religionSettlement,divinity,covenantPolicies,gameplayTransition,(v,m)=>assert.ok(v,m)),12));
