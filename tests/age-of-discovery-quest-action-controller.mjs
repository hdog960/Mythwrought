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
 let count=0,lose=true,allow=true;
 const controllerPorts={...ports,snapshot:async()=>raw,commit:async req=>{count++;const c=commit(req);if(c.next)raw=c.next;if(lose)throw Error("lost reply");return c.result;},prepareReservation:async()=>({pending:p,request:reserve}),verifyPrepared:()=>true,verifyExecution:()=>allow,prepareClear:async(p,result,s)=>({actorId:"a",source:"fixture:clear",sourceRevision:"r",attemptId:"c1",expectedRevision:s.revision,evidence:"controlled"}),verifyClearRequest:()=>true};
 let ui=openQuestActionController({host,actorId:"a",transition,ports:controllerPorts});
 assert(!ui.readPending().ok,"initial locked");assert((await ui.refresh()).ok&&ui.readPending().attempt===null,"verified idle");
 allow=false;const unresolved=await ui.submit({actionId:"fixture:offer"});assert(!unresolved.verified&&count===1,"lost reserve recovered but execution denied");
 assert(ui.readPending().attempt.request.attemptId==="q1","exact pending");assert(!(await ui.submit({})).verified&&count===1,"no second reserve");
 ui.dispose();ui=openQuestActionController({host,actorId:"a",transition,ports:controllerPorts});
 await ui.refresh();assert(ui.readPending().attempt.request.attemptId==="q1","remount");
 allow=true;const result=await ui.recover();assert(result.verified&&result.status==="committed","lost action and clear replies recovered");
 assert(count===3,"one reserve/action/clear");assert(ui.readPending().attempt===null,"verified clear");assert(JSON.parse(JSON.parse(raw).state).items===1,"one reward");
 assert(!(await ui.recover()).verified&&count===3,"no duplicate recovery");ui.dispose();assert(!ui.readPending().ok,"disposed");
}
