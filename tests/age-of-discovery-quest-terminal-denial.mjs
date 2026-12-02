import {startQuest,applyQuestReceipt} from '../src/age-of-discovery/quest-engine.mjs';
import {planPendingReservation} from '../src/age-of-discovery/pending-trade-plan.mjs';
import {planReservedQuest,readQuestOutcome} from '../src/age-of-discovery/reserved-quest.mjs';
import {planQuestClear,readQuestReservation} from '../src/age-of-discovery/quest-pending-history.mjs';
import {openQuestActionController} from '../src/age-of-discovery/quest-action-controller.mjs';
export async function tests(transition,assert){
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
 let count=0,lose=true,allow=true,drop=false,denyReserve=false,denyAction=false;
 const originalPlan=host.plan;host.plan=(q,s)=>q.source==="fixture:other"?{claim:"fixture:other",state:s,outcome:"controlled"}:originalPlan(q,s);
 ports.verifyFinalDenial=()=>denyAction;
 const controllerPorts={...ports,snapshot:async()=>raw,commit:async req=>{count++;if(drop&&req.source==="fixture:reserve")throw Error("before commit");const c=commit(req);if(c.next)raw=c.next;if(lose)throw Error("lost reply");return c.result;},prepareReservation:async()=>({pending:p,request:reserve}),verifyPrepared:()=>true,verifyReservationDenial:()=>denyReserve,verifyExecution:()=>allow,prepareClear:async(p,result,s)=>({actorId:"a",source:"fixture:clear",sourceRevision:"r",attemptId:"c1",expectedRevision:s.revision,evidence:"controlled"}),verifyClearRequest:()=>true};

 const reset=()=>{raw=transition(undefined,{kind:"initialize"},host).next;count=0;drop=false;denyReserve=false;denyAction=false;allow=true;return openQuestActionController({host,actorId:"a",transition,ports:controllerPorts});};
 const other=rev=>{const x=commit({actorId:"a",source:"fixture:other",sourceRevision:"r",attemptId:"other",expectedRevision:rev,evidence:"controlled"});if(!x.next)throw Error("other failed");raw=x.next;};
 let ui=reset();drop=true;assert(!(await ui.submit({})).verified&&count===1,"lost uncommitted reserve locked");
 assert(!(await ui.recover()).verified&&count===1,"same revision cannot cancel");
 const pending=ui.readPending().attempt;pending.request.evidence="mutated";assert(ui.readPending().attempt.request.evidence===p.request.evidence,"detached pending");
 other(0);assert(!(await ui.recover()).verified,"owner denial absent");
 denyReserve=true;const d1=await ui.recover();assert(d1.verified&&d1.status==="denied","stale missing reserve proven");assert(ui.readPending().attempt===null&&count===1,"no new reserve");assert(!commit(reserve).next,"late reserve stale");ui.dispose();
 ui=reset();allow=false;assert(!(await ui.submit({})).verified&&count===1,"reserved pending");
 other(1);assert(!(await ui.recover()).verified&&count===1,"action denial requires owner");
 denyAction=true;const d2=await ui.recover();assert(d2.verified&&d2.status==="denied","terminal denied clear");
 assert(count===2&&ui.readPending().attempt===null,"one reserve and clear");assert(JSON.parse(JSON.parse(raw).state).items===0,"no reward");assert(!commit(q).next,"late action denied");
 const h=readQuestReservation({raw,host,transition,actorId:"a",reservationRevision:1,ports});assert(h.ok&&h.result.status==="denied"&&h.clearance.revision===3,"retained denial history");
 ui.dispose();
}
