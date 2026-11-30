import {test} from 'node:test';
import assert from 'node:assert/strict';
import {regionalQuestCatalog} from '../src/age-of-discovery/quest-routing.mjs';
import {startQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {planReceiptPage} from '../src/age-of-discovery/receipt-recovery.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const d=regionalQuestCatalog()[0],run=startQuest(d,scope,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const state={scope,cursor:1,revision:1,claims:[{sourceType:"v6-surface-biome",semanticId:"biome:plains"}],runs:[{definition:d,run}]};
 const page={ok:true,afterRevision:1,nextRevision:2,highWater:2,hasMore:false,receipts:[{revision:2,request:{actorId:"a"}}]};
 const receipt={scope,id:"gi2:2",revision:2,sourceRevision:"r",semanticId:"biome:plains",sourceType:"v6-surface-biome",kind:"biome-observed",committed:true,reviewOnly:false};
 const host={verifyPage:()=>true,verifyCompleteState:()=>true,verifyDerivedRun:()=>true,verifyIrrelevant:()=>false,verifyNormalized:()=>true,classifyReceipt:()=>({kind:"adventure",receipt})};
 const p=(st=state,h=host,pg=page)=>planReceiptPage(scope,st,pg,h);
 assert(p().ok&&p().plan.additions.length===0,"valid duplicate no credit");
 assert(!p(state,{...host,classifyReceipt:()=>({kind:"adventure",receipt:{...receipt,reviewOnly:true}})}).ok,"duplicate review-only denied");
 assert(!p(state,{...host,classifyReceipt:()=>({kind:"adventure",receipt:{...receipt,kind:"unknown"}})}).ok,"duplicate wrong kind denied");
 assert(!p(state,{...host,classifyReceipt:()=>({kind:"adventure",receipt:{...receipt,id:""}})}).ok,"duplicate malformed id");
 assert(!p({...state,runs:[{definition:d,run:{...run,counts:{}}}]}).ok,"invalid inactive or active run even duplicate");
 const mut=JSON.parse(JSON.stringify(page));assert(!p(state,{...host,classifyReceipt:()=>{mut.highWater=9;return {kind:"adventure",receipt}}},mut).ok,"page mutation");
 const st=JSON.parse(JSON.stringify(state));assert(!p(st,{...host,verifyCompleteState:()=>{st.revision=4;return true}}).ok,"state mutation");
 const cap={...state,claims:Array.from({length:512},(_,i)=>({sourceType:"fixture:source",semanticId:"fixture:"+i}))};assert(!p(cap).ok,"full claim cap fails closed");assert(cap.claims.length===512,"no prune");
}
test('receipt normalization, mutation and capacity fences',()=>tests((ok,msg)=>assert.ok(ok,msg)));
