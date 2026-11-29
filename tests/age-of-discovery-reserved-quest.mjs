import {startQuest,applyQuestReceipt} from '../src/age-of-discovery/quest-engine.mjs';
import {planPendingReservation} from '../src/age-of-discovery/pending-trade-plan.mjs';
import {planReservedTrade} from '../src/age-of-discovery/reserved-commerce.mjs';
import {planReservedQuest,readQuestOutcome} from '../src/age-of-discovery/reserved-quest.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},full={...scope,actorId:"a"};
 const d={id:"discovery:quest:fixture",version:1,repeatable:false,prerequisites:[],stages:[[{id:"discovery:objective:fixture",kind:"observe",sourceRef:"fixture:source",target:1,optional:false}]]};
 const run=startQuest(d,full,1,{completed:[],acceptedAfterRevision:0},()=>true),ready=applyQuestReceipt(d,run,{scope:full,id:"fixture:e",revision:1,kind:"observe",sourceRef:"fixture:source",quantity:1},()=>true).run;
 const policy={questId:d.id,definitionVersion:1,version:1,defaultId:"discovery:outcome:normal",outcomes:[{id:"discovery:outcome:normal",requires:[]}]};
 const q={actorId:"a",source:"fixture:quest",sourceRevision:"r1",attemptId:"q1",expectedRevision:1,evidence:JSON.stringify({kind:"complete",questId:d.id,attempt:1,definitionVersion:1,expectedAdventureRevision:0,expectedQuestRevision:1,expectedCompletionRevision:0,outcomeId:policy.defaultId,rewardRef:"fixture:reward",rewardRevision:"r1",policyVersion:1})};
 const p={scope,request:q,quoteId:"fixture:offer",pendingRevision:"p1",actionKind:"quest"};
 let raw;const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:{scope:full,revision:0,runs:[{definition:d,run:ready}],pendingTrade:null},items:0}),validateState:s=>!!JSON.parse(s).adventure,verifyReservation:()=>true,reservationClaim:()=>"fixture:reserve",verifyPending:()=>true,verifyRuns:()=>true,verifyAction:()=>true,lifecycleClaim:()=>"fixture:completion",readOutcomePolicy:()=>policy,verifyOutcomePolicy:()=>true,readCompletion:()=>({claimed:false,revision:0}),verifyCompletionState:()=>true,readReward:()=>({rewardRef:"fixture:reward",revision:"r1"}),verifyReward:()=>true,applyReward:s=>{const x=JSON.parse(s);return JSON.stringify({...x,items:x.items+1})},verifyRewardEffect:(a,b)=>JSON.parse(b).items===JSON.parse(a).items+1,verifyCompletionProposal:()=>true,plan:(r,s)=>r.source==="fixture:reserve"?planPendingReservation(r,s,p,host):planReservedQuest(r,s,host)};
 raw=transition(undefined,{kind:"initialize"},host).next;const commit=r=>transition(raw,{kind:"commit",request:r},host);
 assert(!commit({...q,expectedRevision:0}).next,"no pending");
 const res=commit({actorId:"a",source:"fixture:reserve",sourceRevision:"r",attemptId:"r1",expectedRevision:0,evidence:"controlled"});assert(res.result.ok,"reserve");raw=res.next;
 const read=(args={})=>readQuestOutcome({raw,host,transition,pending:p,verifySnapshot:()=>true,verifyPending:()=>true,verifyRewardEffect:()=>true,...args});
 assert(!read().ok,"precommit");assert(!commit({...q,evidence:"changed"}).next,"exact request");assert(planReservedTrade(q,JSON.parse(raw).state,host)===null,"quest slot not commerce");
 const c=commit(q);assert(c.result.ok,"settled");raw=c.next;assert(JSON.parse(JSON.parse(raw).state).items===1,"one reward");assert(commit(q).result.replayed,"replay");
 const w=read();assert(w.ok&&w.claim===c.result.receipt.claim,"retained exact reward");assert(!read({verifyRewardEffect:()=>false}).ok,"effect witness");assert(!read({pending:{...p,request:{...q,evidence:"changed"}}}).ok,"changed request");
 assert(!read({verifySnapshot:()=>false}).ok,"snapshot");assert(!read({pending:{...p,actionKind:"trade"}}).ok,"wrong kind");
}
