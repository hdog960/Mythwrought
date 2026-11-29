import {regionalQuestCatalog} from '../src/age-of-discovery/quest-routing.mjs';
import {startQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {planMaterialRecovery} from '../src/age-of-discovery/material-recovery.mjs';
import {reviewProcessedPrefix} from '../src/age-of-discovery/consumer-witness.mjs';
import {reviewVerifiedMaterialPrefix} from '../src/age-of-discovery/verified-material-prefix.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a",full={...scope,actorId};
 const d=regionalQuestCatalog()[0],run=startQuest(d,full,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const st={scope:full,cursor:0,revision:0,claims:[],runs:[{definition:d,run}]};
 let raw,actor="a",allow=true,knownBinding=null;
 const normalize=(e,s)=>({scope:s,id:"gi2:"+e.revision,revision:e.revision,sourceRevision:"r",semanticId:"biome:plains",kind:"biome-observed",sourceType:"v6-surface-biome",committed:true,reviewOnly:false});
 const classify=(e,s)=>e.request.source==="fixture:biome"?{kind:"adventure",receipt:normalize(e,s)}:{kind:"irrelevant"};
 const ports={verifyCompleteState:()=>true,verifyDerivedRun:()=>true,verifyIrrelevant:e=>e.request.source==="fixture:unrelated"||e.request.source==="fixture:recovery",verifyNormalized:(e,n)=>e.request.source==="fixture:biome"&&n.semanticId==="biome:plains",isOwnRecoveryReceipt:e=>e.request.source==="fixture:recovery",classifyReceipt:classify};
 const host={scope,readContext:()=>({...scope,actorId:actor,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:st,other:9}),validateState:s=>{try{return JSON.parse(s).other===9&&!!JSON.parse(s).adventure}catch{return false}},receiptConsumers:["fixture-adventure"],verifyAcknowledgment:()=>true,plan:(q,state)=>q.source==="fixture:recovery"?planMaterialRecovery({raw,host,actorId,transition,ports,verifySnapshot:s=>s.raw===raw},q,state,(req,binding)=>{knownBinding=binding;return {approved:allow,claim:"fixture:material"}}):{claim:"fixture:"+q.attemptId,state,outcome:"controlled"}};
 raw=transition(undefined,{kind:"initialize"},host).next;
 const req=(source,attemptId,expectedRevision)=>({actorId:actor,source,sourceRevision:"r",attemptId,expectedRevision,evidence:"controlled"});
 const commit=q=>transition(raw,{kind:"commit",request:q},host);
 for(let i=0;i<3;i++){actor=i%2?"b":"a";const x=commit(req("fixture:unrelated","u"+i,i));if(!x.result.ok)throw Error(x.result.reason);raw=x.next;}
 actor="a";const producer=commit(req("fixture:biome","b1",3));assert(producer.result.ok,"material after 3 unrelated");raw=producer.next;
 const before=raw,q=req("fixture:recovery","recover",4);allow=false;assert(!commit(q).next,"authority denied");allow=true;
 const c=commit(q);assert(c.result.ok,"material batch committed");raw=c.next;
 const next=JSON.parse(JSON.parse(raw).state).adventure;assert(next.cursor===4&&next.claims.length===1,"full prefix and semantic claim");assert(next.runs[0].run.counts[d.stages[0][0].id]===1,"actual reducer effect");assert(JSON.parse(JSON.parse(raw).state).other===9,"unrelated preserved");
 assert(commit(q).result.replayed===true,"exact replay");assert(!commit(req("fixture:recovery","tail",5)).next,"no self receipt loop");
 const witnessPorts={verifySnapshot:s=>s.raw===raw,verifyCompleteState:s=>JSON.stringify(s)===JSON.stringify(next),verifyMaterialCommit:(e,s)=>e.claim==="fixture:material"&&JSON.stringify(s)===JSON.stringify(JSON.parse(knownBinding.nextState).adventure),classify:(e,s,sc)=>classify(e,sc),verifyIrrelevant:e=>e.request.source==="fixture:unrelated",verifyEffect:(e,n,s)=>e.claim===producer.result.receipt.claim&&s.runs[0].run.seen.includes(n.id),issueWitness:()=>"fixture:witness"};
 // knownBinding remains the material binding because own-only tail cannot authorize.
 const args={raw,host,actorId,consumer:"fixture-adventure",transition,ports:witnessPorts};

 const after=raw;
 const verified={...witnessPorts,readHistoricalPair:()=>({before,after}),recoveryPorts:ports,verifyHistoricalSnapshot:()=>true,authorizeHistorical:()=>({approved:true,claim:"fixture:material"}),verifyCurrentEffect:(old,current)=>old===current};
 const checkPrefix=extra=>reviewVerifiedMaterialPrefix({...args,ports:{...verified,...extra}});
 const result=checkPrefix({});assert(result.ok&&result.ack.through===4&&result.irrelevant===3,"actual recomputed prefix");
 assert(!checkPrefix({readHistoricalPair:()=>null}).ok,"missing historical pair");
 assert(!checkPrefix({verifyHistoricalSnapshot:()=>false}).ok,"history denied");
 assert(!checkPrefix({authorizeHistorical:()=>({approved:false})}).ok,"authorization denied");
 assert(!checkPrefix({verifyCurrentEffect:()=>false}).ok,"current effect denied");
 const forged=JSON.parse(after);forged.receipts[0].outcome="forged";assert(!checkPrefix({readHistoricalPair:()=>({before,after:JSON.stringify(forged)})}).ok,"changed retained prefix");
 assert(!checkPrefix({verifyIrrelevant:()=>false}).ok,"unclassified prefix");
 const ack=transition(raw,{kind:"acknowledge",ack:result.ack},host);assert(ack.result.ok,"actual controlled acknowledgment");
}
