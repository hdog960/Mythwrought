import {regionalQuestCatalog} from '../src/age-of-discovery/quest-routing.mjs';
import {startQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {planRecoveryBatch,bindRecoveryPlan} from '../src/age-of-discovery/recovery-batch.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a",full={...scope,actorId};
 const d=regionalQuestCatalog()[0],run=startQuest(d,full,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const st={scope:full,cursor:0,revision:0,claims:[],runs:[{definition:d,run}]};
 let actor="a",plan=null;
 const host={scope,readContext:()=>({...scope,actorId:actor,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:st,other:7}),validateState:s=>{try{return JSON.parse(s).other===7&&!!JSON.parse(s).adventure}catch{return false}},plan:(q,s)=>q.source==="fixture:recovery"?bindRecoveryPlan(q,s,plan,()=>({approved:true,claim:"fixture:recovery-claim"})):{claim:"fixture:"+q.attemptId,state:s,outcome:q.evidence}};
 let raw=transition(undefined,{kind:"initialize"},host).next;
 function commit(source,attemptId,expectedRevision,evidence){return transition(raw,{kind:"commit",request:{actorId:actor,source,sourceRevision:"r1",attemptId,expectedRevision,evidence}},host);}
 for(const [i,biome] of ["plains","desert","snow"].entries()){const x=commit("fixture:biome","b"+i,i,biome);if(!x.result.ok)throw Error(x.result.reason);raw=x.next;}
 const ports={verifyCompleteState:()=>true,verifyDerivedRun:()=>true,verifyIrrelevant:()=>true,verifyNormalized:()=>true,isOwnRecoveryReceipt:r=>r.request.source==="fixture:recovery",classifyReceipt:(r,s)=>r.request.source==="fixture:recovery"?{kind:"irrelevant"}:{kind:"adventure",receipt:{scope:s,id:"gi2:"+r.revision,revision:r.revision,sourceRevision:"r1",semanticId:"biome:"+r.outcome,kind:"biome-observed",sourceType:"v6-surface-biome",committed:true,reviewOnly:false}}};
 const args={raw,host,actorId,transition,ports,verifySnapshot:s=>s.raw===raw,limit:1};
 const partial=planRecoveryBatch({...args,maxPages:2});assert(partial.ok&&partial.hasMore&&partial.added===2,"bounded pages");
 plan=planRecoveryBatch(args);assert(plan.ok&&plan.pages===3&&plan.added===3,"batch");assert(plan.processedCursor===3&&!plan.hasMore,"cursor");
 assert(JSON.parse(plan.nextState).adventure.runs[0].run.counts[d.stages[0][0].id]===3,"all progress");
 assert(!planRecoveryBatch({...args,maxPages:9}).ok,"budget");assert(!planRecoveryBatch({...args,verifySnapshot:()=>false}).ok,"snapshot denial");
 assert(bindRecoveryPlan({expectedRevision:2},plan.expectedState,plan,()=>({approved:true,claim:"fixture:c"}))===null,"CAS revision");
 assert(bindRecoveryPlan({expectedRevision:3},"different",plan,()=>({approved:true,claim:"fixture:c"}))===null,"CAS bytes");
 const c=commit("fixture:recovery","r1",3,"controlled");assert(c.result.ok,"atomic commit");
 assert(JSON.parse(JSON.parse(c.next).state).other===7,"unrelated state");
 raw=c.next;const tail=planRecoveryBatch({...args,raw});assert(tail.ok&&!tail.writeRecommended&&tail.added===0,"no own write loop");
 assert(!bindRecoveryPlan({expectedRevision:4},tail.expectedState,tail,()=>({approved:true,claim:"fixture:tail"})),"no cursor-only commit");
 assert(planRecoveryBatch({...args,raw,ports:{...ports,verifyIrrelevant:()=>false}}).ok===false,"own receipt must be verified");
}
