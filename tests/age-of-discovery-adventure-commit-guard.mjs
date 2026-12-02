import {startQuest,applyQuestReceipt} from '../src/age-of-discovery/quest-engine.mjs';
import {planPendingReservation} from '../src/age-of-discovery/pending-trade-plan.mjs';
import {planReservedQuest,readQuestOutcome} from '../src/age-of-discovery/reserved-quest.mjs';
import {planQuestClear,readQuestReservation} from '../src/age-of-discovery/quest-pending-history.mjs';
import {createAdventureCommitGuard} from '../src/age-of-discovery/adventure-commit-guard.mjs';
import {createHealthReservationHost} from '../src/age-of-integration/health-reservation.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},full={...scope,actorId:"a"};
 const d={id:"discovery:quest:fixture",version:1,repeatable:false,prerequisites:[],stages:[[{id:"discovery:objective:fixture",kind:"observe",sourceRef:"fixture:source",target:1,optional:false}]]};
 const run=startQuest(d,full,1,{completed:[],acceptedAfterRevision:0},()=>true),ready=applyQuestReceipt(d,run,{scope:full,id:"fixture:e",revision:1,kind:"observe",sourceRef:"fixture:source",quantity:1},()=>true).run;
 const policy={questId:d.id,definitionVersion:1,version:1,defaultId:"discovery:outcome:normal",outcomes:[{id:"discovery:outcome:normal",requires:[]}]};
 const q={actorId:"a",source:"fixture:quest",sourceRevision:"r1",attemptId:"q1",expectedRevision:1,evidence:JSON.stringify({kind:"complete",questId:d.id,attempt:1,definitionVersion:1,expectedAdventureRevision:0,expectedQuestRevision:1,expectedCompletionRevision:0,outcomeId:policy.defaultId,rewardRef:"fixture:reward",rewardRevision:"r1",policyVersion:1})};
 const p={scope,request:q,quoteId:"fixture:offer",pendingRevision:"p1",actionKind:"quest"};
 let raw;const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:{scope:full,revision:0,runs:[{definition:d,run:ready}],pendingTrade:null},items:0}),validateState:s=>!!JSON.parse(s).adventure,verifyReservation:()=>true,reservationClaim:()=>"fixture:reserve",verifyPending:()=>true,verifyRuns:()=>true,verifyAction:()=>true,lifecycleClaim:()=>"fixture:completion",readOutcomePolicy:()=>policy,verifyOutcomePolicy:()=>true,readCompletion:()=>({claimed:false,revision:0}),verifyCompletionState:()=>true,readReward:()=>({rewardRef:"fixture:reward",revision:"r1"}),verifyReward:()=>true,applyReward:s=>{const x=JSON.parse(s);return JSON.stringify({...x,items:x.items+1})},verifyRewardEffect:(a,b)=>JSON.parse(b).items===JSON.parse(a).items+1,verifyCompletionProposal:()=>true,plan:(r,s)=>r.source==="fixture:reserve"?planPendingReservation(r,s,p,host):r.source==="fixture:clear"?planQuestClear({raw,host,transition,request:r,rawState:s,ports}):planReservedQuest(r,s,host)};
 const ports={verifySnapshot:()=>true,verifyPending:()=>true,verifyReservationRow:()=>true,verifyRewardEffect:()=>true,verifyFinalDenial:()=>false,verifyClear:()=>true,clearClaim:()=>"fixture:clear",verifyClearanceRow:()=>true};
 raw=transition(undefined,{kind:"initialize"},host).next;const commit=r=>transition(raw,{kind:"commit",request:r},host);

 const reserve={actorId:"a",source:"fixture:reserve",sourceRevision:"r",attemptId:"r1",expectedRevision:0,evidence:"controlled"};

 const original=host.plan;host.plan=(q,s)=>q.source==="fixture:other"?{claim:"fixture:other",state:s,outcome:"controlled"}:original(q,s);
 const health=createHealthReservationHost({plan:host.plan,authorizeReserve:()=>false,authorizeClear:()=>false});host.plan=health.plan;
 let approved=true,budget=true;
 host.commitGuard=createAdventureCommitGuard({upstreamGuard:health.commitGuard,authorize:()=>approved,route:q=>({"fixture:reserve":"reserve","fixture:quest":"action","fixture:clear":"clear"})[q.source],headroom:()=>budget});
 approved=false;assert(!commit(reserve).next,"shared owner denial");approved=true;budget=false;assert(!commit(reserve).next,"budget denial");budget=true;
 const rr=commit(reserve);assert(rr.result.ok,"guarded reservation");raw=rr.next;
 assert(!commit({actorId:"a",source:"fixture:other",sourceRevision:"r",attemptId:"o",expectedRevision:1,evidence:"controlled"}).next,"unrelated commit blocked");
 const c=commit(q);assert(c.result.ok,"guarded exact quest");raw=c.next;assert(commit(q).result.replayed,"exact replay");
 assert(!commit({actorId:"a",source:"fixture:other",sourceRevision:"r",attemptId:"o",expectedRevision:2,evidence:"controlled"}).next,"headroom preserved through action");
 const clear=commit({actorId:"a",source:"fixture:clear",sourceRevision:"r",attemptId:"c1",expectedRevision:2,evidence:"controlled"});assert(clear.result.ok,"guarded clear");raw=clear.next;
 assert(JSON.parse(JSON.parse(raw).state).items===1,"single reward");
 assert(commit({actorId:"a",source:"fixture:other",sourceRevision:"r",attemptId:"o",expectedRevision:3,evidence:"controlled"}).result.ok,"unrelated after clear");
}
