import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewSacredTrialCompletion} from '../src/age-of-divinity/trial-proof.mjs';
import {sacredTrials} from '../src/age-of-divinity/trials-discovery.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import * as qe from '../src/age-of-discovery/quest-engine.mjs';
import * as rq from '../src/age-of-discovery/reserved-quest.mjs';
import * as history from '../src/age-of-discovery/quest-pending-history.mjs';
import {planPendingReservation} from '../src/age-of-discovery/pending-trade-plan.mjs';
function qualify(review,trials,settlement,divinity,policies,transition,adventure,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 for(let i=0;i<8;i++){
 const scope={worldId:"w",profileId:"p",generation:"g"},full={...scope,actorId:"a"},proposal=trials.proposals[i],faith=proposal.covenant;
 const d={id:"discovery:quest:fixture-sacred-"+i,version:1,repeatable:false,prerequisites:[],stages:proposal.stages.map((t,j)=>[{id:"discovery:objective:fixture-"+j,kind:"observe",sourceRef:"fixture:source:"+j,target:t.target,optional:false}])};
 let run=adventure.startQuest(d,full,1,{completed:[],acceptedAfterRevision:0},()=>true);
 for(let j=0;j<d.stages.length;j++){const o=d.stages[j][0];run=adventure.applyQuestReceipt(d,run,{scope:full,id:"fixture:e"+j,revision:j+1,kind:o.kind,sourceRef:o.sourceRef,quantity:o.target},()=>true).run}
 const policy={questId:d.id,definitionVersion:1,version:1,defaultId:"discovery:outcome:normal",outcomes:[{id:"discovery:outcome:normal",requires:[]}]};
 const q={actorId:"a",source:"fixture:quest",sourceRevision:"r1",attemptId:"q1",expectedRevision:1,evidence:JSON.stringify({kind:"complete",questId:d.id,attempt:1,definitionVersion:1,expectedAdventureRevision:0,expectedQuestRevision:run.lastRevision,expectedCompletionRevision:0,outcomeId:policy.defaultId,rewardRef:"fixture:reward",rewardRevision:"r1",policyVersion:1})};
 const p={scope,request:q,quoteId:"fixture:offer",pendingRevision:"p1",actionKind:"quest"};
 const initial=settlement.validate({...settlement.initial("fixture:faith"),core:divinity.snapshot({...divinity.initial("fixture:faith"),active:faith,records:[{id:faith,devotion:900,joins:1}]})});
 let raw;
 const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({divinity:initial,adventure:{scope:full,revision:0,runs:[{definition:d,run}],pendingTrade:null},items:0}),validateState:s=>!!JSON.parse(s).adventure,verifyReservation:()=>true,reservationClaim:()=>"fixture:reserve",verifyPending:()=>true,verifyRuns:()=>true,verifyAction:()=>true,lifecycleClaim:()=>"fixture:completion",readOutcomePolicy:()=>policy,verifyOutcomePolicy:()=>true,readCompletion:()=>({claimed:false,revision:0}),verifyCompletionState:()=>true,readReward:()=>({rewardRef:"fixture:reward",revision:"r1"}),verifyReward:()=>true,applyReward:s=>{const x=JSON.parse(s);return JSON.stringify({...x,items:x.items+1})},verifyRewardEffect:(a,b)=>JSON.parse(b).items===JSON.parse(a).items+1,verifyCompletionProposal:()=>true,plan:(r,s)=>r.source==="fixture:reserve"?adventure.planPendingReservation(r,s,p,host):r.source==="fixture:clear"?adventure.planQuestClear({raw,host,transition,request:r,rawState:s,ports}):adventure.planReservedQuest(r,s,host)};
 const ports={verifySnapshot:()=>true,verifyPending:()=>true,verifyReservationRow:()=>true,verifyRewardEffect:()=>true,verifyFinalDenial:()=>false,verifyClear:()=>true,clearClaim:()=>"fixture:clear",verifyClearanceRow:()=>true};
 raw=transition(undefined,{kind:"initialize"},host).next;
 const commit=r=>{const z=transition(raw,{kind:"commit",request:r},host);if(z.next)raw=z.next;return z};
 const snapshot=()=>transition(raw,{kind:"snapshot"},host).result;
 const mapping={revision:"fixture:mapping",definition:d,stages:proposal.stages.map((t,j)=>({intent:t.intent,kind:d.stages[j][0].kind,sourceRef:d.stages[j][0].sourceRef}))};
 const owner={scope:full,gi:host,verifySnapshot:x=>x.raw===raw,readMapping:()=>mapping,verifyMapping:()=>true,verifySacredAttempt:()=>true,adventurePorts:ports};
 const read=(h=owner,rev=1)=>review(snapshot(),proposal.policyId,rev,h,transition,adventure);
 ck(read()===null,"ready is not completed");
 ck(commit({actorId:"a",source:"fixture:reserve",sourceRevision:"r",attemptId:"r1",expectedRevision:0,evidence:"controlled"}).result.ok,"actual reserve");
 ck(commit(q).result.ok,"actual quest completion");
 ck(read()===null,"uncleared quest not terminal");
 ck(commit({actorId:"a",source:"fixture:clear",sourceRevision:"r",attemptId:"c1",expectedRevision:2,evidence:"controlled"}).result.ok,"actual clear");
 const proof=read();ck(proof?.completionClaim==="fixture:completion"&&proof.questId===d.id&&proof.receiptRevision===2&&!proof.acknowledgmentAuthorized,"exact sacred completion candidate");
 ck(read({...owner,verifyMapping:()=>false})===null,"mapping denied");
 ck(read({...owner,verifySacredAttempt:()=>false})===null,"sacred provenance denied");
 ck(read({...owner,adventurePorts:{...ports,verifyRewardEffect:()=>false}})===null,"reward proof denied");
 ck(read({...owner,adventurePorts:{...ports,verifyClearanceRow:()=>false}})===null,"clearance proof denied");
 ck(read(owner,2)===null,"wrong receipt");
 ck(read({...owner,verifySnapshot:()=>false})===null,"snapshot denied");
 ck(read({...owner,readMapping:()=>({...mapping,definition:{...d,version:2}})})===null,"definition mismatch");
 }
 return n;
}
test('exact sacred trial completion through existing Adventure lifecycle',()=>assert.equal(qualify(reviewSacredTrialCompletion,sacredTrials,religionSettlement,divinity,covenantPolicies,gameplayTransition,{...qe,...rq,...history,planPendingReservation},(v,m)=>assert.ok(v,m)),104));
