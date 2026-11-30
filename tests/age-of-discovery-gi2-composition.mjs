// Cross-owner controlled pure composition harness; caller must supply exact UNI GI2 transition. No local copy, live source or storage authority.
import {startQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {regionalQuestCatalog,routeAdventureReceipt} from '../src/age-of-discovery/quest-routing.mjs';
export function compositionTests(gameplayTransition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},full={...scope,actorId:"a"};
 const def=regionalQuestCatalog()[0],other={...def,id:"discovery:quest:fixture-other"};
 const start=d=>startQuest(d,full,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const initial={runs:[{definition:def,run:start(def)},{definition:other,run:start(other)}],known:[],otherValue:7};
 const observation={id:"fixture-observation",sourceRevision:"r1",semanticId:"biome:plains",revision:1,scope:full,kind:"biome-observed",sourceType:"v6-surface-biome",committed:true,reviewOnly:false};
 const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify(initial),validateState:s=>{try{const x=JSON.parse(s);return Array.isArray(x.runs)&&Array.isArray(x.known)&&x.otherValue===7}catch{return false}},plan:(q,raw)=>{
 const st=JSON.parse(raw);
 if(q.evidence!=="controlled-observation"||q.sourceRevision!==observation.sourceRevision)return null;
 const p=routeAdventureReceipt(full,observation,st.runs,{verifyReceipt:r=>r===observation,readSemanticClaim:c=>({known:st.known.includes(c.semanticId),revision:q.expectedRevision}),verifyClaimState:()=>true,verifyRun:()=>true});
 if(!p.ok)return null;
 const next={...st,known:[...st.known,p.plan.claim.semanticId],runs:st.runs.map(row=>({...row,run:p.plan.updates.find(u=>u.questId===row.definition.id)?.nextQuest??row.run}))};
 return {claim:"fixture:biome:plains",state:JSON.stringify(next),outcome:JSON.stringify({updated:p.plan.updates.length})};
 }};
 const init=gameplayTransition(undefined,{kind:"initialize"},host);assert(init.result.ok,"initialize");
 const q={actorId:"a",source:"fixture:adventure",sourceRevision:"r1",attemptId:"a1",expectedRevision:0,evidence:"controlled-observation"};
 const c=gameplayTransition(init.next,{kind:"commit",request:q},host);assert(c.result.ok,"commit");
 const state=JSON.parse(JSON.parse(c.next).state);assert(state.known.length===1,"one claim");assert(state.runs.every(r=>r.run.counts[def.stages[0][0].id]===1),"both quest updates");assert(state.otherValue===7,"unrelated preserved");
 const replay=gameplayTransition(c.next,{kind:"commit",request:q},host);assert(replay.result.replayed===true&&!replay.next,"replay no write");
 const recovery=gameplayTransition(c.next,{kind:"recover",request:q},host);assert(recovery.result.replayed===true,"recovery");
 const duplicate=gameplayTransition(c.next,{kind:"commit",request:{...q,attemptId:"a2",expectedRevision:1}},host);assert(!duplicate.result.ok&&!duplicate.next,"duplicate semantic denied");
 const stale=gameplayTransition(c.next,{kind:"commit",request:{...q,attemptId:"a3"}},host);assert(!stale.result.ok&&!stale.next,"stale");
 const denied=gameplayTransition(init.next,{kind:"commit",request:{...q,evidence:"fake"}},host);assert(!denied.result.ok&&!denied.next,"invalid evidence atomic deny");
}
