import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {regionalQuestCatalog} from '../src/age-of-discovery/quest-routing.mjs';
import {planReceiptPage} from '../src/age-of-discovery/receipt-recovery.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const d=regionalQuestCatalog()[0],run=startQuest(d,scope,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const state={scope,cursor:0,revision:0,claims:[],runs:[{definition:d,run}]};
 const row=(revision,semanticId)=>({revision,request:{actorId:"a"},semanticId});
 const page={ok:true,afterRevision:0,nextRevision:4,highWater:6,hasMore:true,receipts:[row(1,"biome:plains"),row(3,"biome:desert")]};
 const h={verifyPage:()=>true,verifyCompleteState:()=>true,verifyDerivedRun:()=>true,verifyIrrelevant:()=>true,verifyNormalized:()=>true,classifyReceipt:(r,s)=>({kind:"adventure",receipt:{scope:s,id:"r"+r.revision,revision:r.revision,sourceRevision:"s1",semanticId:r.semanticId,kind:"biome-observed",sourceType:"v6-surface-biome",committed:true,reviewOnly:false}})};
 const plan=(s=state,p=page,host=h)=>planReceiptPage(scope,s,p,host);
 const first=plan();assert(first.ok,"page");assert(first.plan.next.cursor===4,"global cursor skips other actor");assert(first.plan.next.claims.length===2,"two claims");assert(first.plan.next.runs[0].run.counts[d.stages[0][0].id]===2,"two progress");
 assert(state.claims.length===0,"pure");assert(!plan(state,{...page,receipts:[page.receipts[1],page.receipts[0]]}).ok,"ordering");assert(!plan(state,{...page,afterRevision:1}).ok,"cursor");assert(!plan(state,page,{...h,verifyCompleteState:()=>false}).ok,"subset denied");
 const second={...page,afterRevision:4,nextRevision:6,hasMore:false,receipts:[row(5,"biome:desert"),row(6,"biome:snow")]};
 const next=plan(first.plan.next,second);assert(next.ok&&next.plan.next.claims.length===3,"known skip");assert(next.plan.next.runs[0].run.counts[d.stages[0][0].id]===3,"no double progress");
 assert(!plan(first.plan.next,page).ok,"replay page");
 assert(!plan(state,page,{...h,classifyReceipt:()=>null}).ok,"unknown denied");assert(!plan(state,page,{...h,verifyNormalized:()=>false}).ok,"untrusted normalization");
 const empty=plan(state,{...page,receipts:[]});assert(empty.ok&&empty.plan.next.cursor===4,"empty actor page");
 const full={...state,claims:Array.from({length:512},(_,i)=>({sourceType:"fixture:source",semanticId:"fixture:"+i}))};assert(!plan(full).ok,"capacity fail closed");
 assert(!plan(state,{...page,receipts:[{...page.receipts[0],request:{actorId:"b"}}]}).ok,"foreign actor");
}
test('ordered receipt pages and permanent bounded claims',()=>tests((ok,msg)=>assert.ok(ok,msg)));
