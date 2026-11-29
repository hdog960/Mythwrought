import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startQuest,applyQuestReceipt} from '../src/age-of-discovery/quest-engine.mjs';
import {validateCompleteRuns} from '../src/age-of-discovery/run-validation.mjs';
function tests(assert){
 const s={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const d={id:"discovery:quest:fixture",version:1,repeatable:true,prerequisites:[],stages:[[{id:"discovery:objective:a",kind:"observe",sourceRef:"fixture:source",target:1,optional:false}]]};
 const start=n=>startQuest(d,s,n,{completed:[],acceptedAfterRevision:0},()=>true);
 const r=start(1),row={definition:d,run:r};
 const valid=rows=>validateCompleteRuns(s,rows,()=>true);
 assert(valid([row]),"valid");assert(!valid([row,row]),"duplicate attempt");assert(!valid([row,{definition:d,run:start(2)}]),"two active runs");
 assert(!valid([{definition:d,run:{...r,counts:{}}}]),"corrupt counts");
 assert(!valid([{definition:d,run:{...r,scope:{...s,actorId:"b"}}}]),"foreign scope");
 assert(!valid([{definition:d,run:{...r,completionClaim:"fake"}}]),"active claim");
 const ready=applyQuestReceipt(d,r,{scope:s,id:"e1",revision:1,kind:"observe",sourceRef:"fixture:source",quantity:1},()=>true).run;
 assert(!valid([{definition:d,run:{...ready,status:"completed"}}]),"missing completion claim");
 assert(valid([{definition:d,run:{...ready,status:"completed",completionClaim:"fixture:claim"}},{definition:d,run:start(2)}]),"repeat after completion");
 assert(!validateCompleteRuns(s,[row],()=>false),"whole list owner denied");
}
test('complete active run validation',()=>tests((ok,msg)=>assert.ok(ok,msg)));
