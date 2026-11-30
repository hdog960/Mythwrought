import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyQuestReceipt} from '../src/age-of-discovery/quest-engine.mjs';
import {planQuestAcceptance,previewQuestRewards} from '../src/age-of-discovery/quest-access.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const d={id:"discovery:quest:fixture",version:1,repeatable:true,prerequisites:[],stages:[[{id:"discovery:objective:fixture",kind:"observe",sourceRef:"fixture:source",target:1,optional:false}]]};
 const state={scope,revision:0,runs:[]},q={scope,questId:d.id,definitionVersion:1,expectedAdventureRevision:0,aggregateRevision:7,attempt:1};
 const host={verifyRuns:()=>true,verifyDefinition:()=>true,verifyAccess:()=>true,verifyCompletion:()=>true};
 const accept=(s=state,r=q,h=host,def=d)=>planQuestAcceptance({scope,state:s,definition:def,request:r,host:h});
 const p=accept();assert(p.ok,"accept");const run=p.next.runs[0].run;assert(run.lastRevision===7,"preacceptance fence");
 assert(!accept(state,{...q,expectedAdventureRevision:1}).ok,"stale");assert(!accept(state,{...q,attempt:2}).ok,"wrong attempt");assert(!accept(state,q,{...host,verifyAccess:()=>false}).ok,"no access");
 assert(!accept(p.next,{...q,expectedAdventureRevision:1,attempt:2}).ok,"duplicate active");
 const event={scope,id:"e1",revision:8,kind:"observe",sourceRef:"fixture:source",quantity:1};
 const ready=applyQuestReceipt(d,run,event,()=>true).run;
 const policy={questId:d.id,definitionVersion:1,version:1,defaultId:"discovery:outcome:normal",outcomes:[{id:"discovery:outcome:normal",requires:[]}]};
 const rh={verifyOutcomePolicy:()=>true,readReward:()=>({rewardRef:"fixture:reward",revision:"r1",label:"Owner-approved test reward"}),verifyReward:()=>true};
 const preview=previewQuestRewards(d,ready,policy,rh);assert(preview.ok&&preview.previewOnly&&preview.rows.length===1,"preview only");assert(!previewQuestRewards(d,run,policy,rh).ok,"not ready");assert(!previewQuestRewards(d,ready,policy,{...rh,verifyReward:()=>false}).ok,"unapproved reward");
 const complete={...ready,status:"completed",completionClaim:"fixture:claim"},done={...p.next,runs:[{definition:d,run:complete}]};
 assert(accept(done,{...q,attempt:2,expectedAdventureRevision:1,aggregateRevision:9}).ok,"repeat after complete");
 assert(!accept(done,{...q,attempt:2,expectedAdventureRevision:1,aggregateRevision:9},{...host,verifyCompletion:()=>false}).ok,"unverified history");
 assert(!accept(state,q,host,{...d,prerequisites:["discovery:quest:missing"]}).ok,"prerequisite");
}
test('quest acceptance and authorized preview',()=>tests((ok,msg)=>assert.ok(ok,msg)));
