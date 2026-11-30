import {planQuestLifecycle} from '../src/age-of-discovery/quest-lifecycle-plan.mjs';
import {applyQuestReceipt} from '../src/age-of-discovery/quest-engine.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},full={...scope,actorId:"a"};
 const d={id:"discovery:quest:fixture",version:1,repeatable:true,prerequisites:[],stages:[[{id:"discovery:objective:fixture",kind:"observe",sourceRef:"fixture:source",target:1,optional:false}]]};
 const policy={questId:d.id,definitionVersion:1,version:1,defaultId:"discovery:outcome:normal",outcomes:[{id:"discovery:outcome:normal",requires:[]}]};
 let deny=false,bad=false;const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:{scope:full,revision:0,runs:[]},items:0,other:9}),validateState:s=>{try{return JSON.parse(s).other===9}catch{return false}},verifyRuns:()=>true,verifyAction:()=>!deny,lifecycleClaim:(q,i)=>"fixture:"+i.kind+":"+i.attempt,readDefinition:()=>d,verifyDefinition:()=>true,verifyAccess:()=>true,verifyCompletion:()=>true,readOutcomePolicy:()=>policy,verifyOutcomePolicy:()=>true,readCompletion:()=>({claimed:false,revision:2}),verifyCompletionState:()=>true,readReward:()=>({rewardRef:"fixture:reward",revision:"r1"}),verifyReward:()=>true,applyReward:s=>{const x=JSON.parse(s);return JSON.stringify({...x,items:x.items+(bad?2:1)})},verifyRewardEffect:(a,b)=>JSON.parse(b).items-JSON.parse(a).items===1,verifyCompletionProposal:()=>true,plan:(q,s)=>{
 if(q.source==="fixture:quest")return planQuestLifecycle(q,s,host);
 const x=JSON.parse(s),row=x.adventure.runs[0],p=applyQuestReceipt(d,row.run,{scope:full,id:"gi2:2",revision:2,kind:"observe",sourceRef:"fixture:source",quantity:1},()=>true);
 return p.ok?{claim:"fixture:observe",state:JSON.stringify({...x,adventure:{...x.adventure,revision:2,runs:[{definition:d,run:p.run}]}}),outcome:"controlled"}:null;
 }};
 let raw=transition(undefined,{kind:"initialize"},host).next;
 const req=(kind,attempt,rev,ar,extra={})=>({actorId:"a",source:"fixture:quest",sourceRevision:"r1",attemptId:kind+attempt,expectedRevision:rev,evidence:JSON.stringify({kind,attempt,questId:d.id,definitionVersion:1,expectedAdventureRevision:ar,...extra})});
 const commit=q=>transition(raw,{kind:"commit",request:q},host),read=()=>JSON.parse(JSON.parse(raw).state);
 const accept=req("accept",1,0,0);deny=true;assert(!commit(accept).next,"denial");deny=false;
 const c=commit(accept);assert(c.result.ok,"accept commit");raw=c.next;assert(read().adventure.runs[0].run.lastRevision===0,"revision fence");assert(commit(accept).result.replayed,"accept replay");
 assert(!commit(req("accept",2,1,1)).next,"duplicate active");
 const p=commit({actorId:"a",source:"fixture:observe",sourceRevision:"r",attemptId:"o1",expectedRevision:1,evidence:"controlled"});assert(p.result.ok,"actual quest reducer");raw=p.next;
 const complete=req("complete",1,2,2,{expectedQuestRevision:2,expectedCompletionRevision:2,outcomeId:"discovery:outcome:normal",rewardRef:"fixture:reward",rewardRevision:"r1",policyVersion:1});
 bad=true;assert(!commit(complete).next,"wrong reward effect");bad=false;
 assert(!commit({...complete,evidence:JSON.stringify({...JSON.parse(complete.evidence),rewardRevision:"stale"})}).next,"stale reward");
 const f=commit(complete);assert(f.result.ok,"completion commit");raw=f.next;assert(read().items===1&&read().adventure.runs[0].run.status==="completed","reward and actual confirm reducer");assert(read().adventure.runs[0].run.completionClaim===f.result.receipt.claim,"claim bound");assert(commit(complete).result.replayed,"completion replay");assert(!commit(req("complete",1,3,3,{expectedQuestRevision:2})).next,"no duplicate");
 const a=commit(req("accept",2,3,3));assert(a.result.ok,"repeat accepted");raw=a.next;
 const z=commit(req("abandon",2,4,4,{expectedQuestRevision:3}));assert(z.result.ok,"abandon");raw=z.next;assert(read().adventure.runs[1].run.status==="abandoned"&&read().items===1,"abandon no reward");
}
