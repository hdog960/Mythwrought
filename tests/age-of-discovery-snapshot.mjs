import {startQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {dungeonContractCatalog} from '../src/age-of-discovery/dungeon-contracts.mjs';
import {recoverAdventureSnapshot} from '../src/age-of-discovery/snapshot-recovery.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a",full={...scope,actorId};
 const def=dungeonContractCatalog()[0],run=startQuest(def,full,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const st={scope:full,cursor:0,revision:0,claims:[],runs:[{definition:def,run}]};
 let activeActor=actorId;
 const host={scope,readContext:()=>({...scope,actorId:activeActor,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:st}),validateState:s=>!!JSON.parse(s).adventure,plan:(q,s)=>({claim:"fixture:"+q.attemptId,state:s,outcome:JSON.stringify({kind:q.source})})};
 let raw=transition(undefined,{kind:"initialize"},host).next;
 const add=(who,source,attempt,rev)=>{activeActor=who;const x=transition(raw,{kind:"commit",request:{actorId:who,source,sourceRevision:"r1",attemptId:attempt,expectedRevision:rev,evidence:"controlled"}},host);if(!x.result.ok)throw Error(x.result.reason);raw=x.next;};
 add("a","fixture:boss","boss",0);add("b","fixture:other","other",1);add("a","fixture:recovery","recovery",2);activeActor="a";
 const ports={verifyCompleteState:()=>true,verifyDerivedRun:()=>true,verifyIrrelevant:()=>true,verifyNormalized:()=>true,isOwnRecoveryReceipt:r=>r.request.source==="fixture:recovery",classifyReceipt:(r,s)=>r.request.source==="fixture:recovery"?{kind:"irrelevant"}:{kind:"adventure",receipt:{scope:s,id:"gi2:"+r.revision,revision:r.revision,sourceRevision:r.request.sourceRevision,semanticId:r.claim,kind:"dungeon-boss-settled",sourceType:"dungeon-boss",committed:true,reviewOnly:false}}};
 const readState=snap=>JSON.parse(JSON.parse(snap.raw).state).adventure;
 const input={raw,host,actorId,transition,readState,ports,verifySnapshot:()=>true};
 const p=recoverAdventureSnapshot({...input,limit:2});assert(p.ok,"actual page");assert(p.plan.next.cursor===2,"other actor gap");assert(p.plan.next.runs[0].run.status==="ready","boss route");assert(p.plan.next.claims.length===1,"one claim");assert(p.expectedAggregateRevision===3,"snapshot revision");
 const tail=recoverAdventureSnapshot({...input,readState:()=>p.plan.next});assert(tail.ok&&tail.ownOnly,"own receipt only");assert(tail.plan.next.cursor===3&&tail.plan.next.claims.length===1,"no own reward");
 assert(recoverAdventureSnapshot({...input,readState:()=>tail.plan.next}).upToDate,"caught up");
 assert(!recoverAdventureSnapshot({...input,verifySnapshot:()=>false}).ok,"untrusted snapshot");
 assert(!recoverAdventureSnapshot({...input,ports:{...ports,verifyCompleteState:()=>false}}).ok,"partial state");
 assert(!recoverAdventureSnapshot({...input,ports:{...ports,classifyReceipt:()=>null}}).ok,"unknown receipt");
 assert(readState({raw}).cursor===0,"pure");
 assert(p.writeRecommended===true&&tail.writeRecommended===false,"no cursor-only write loop");
 assert(!recoverAdventureSnapshot({...input,readState:()=>({...st,runs:[...st.runs,...st.runs]})}).ok,"duplicate active list denied");
}
