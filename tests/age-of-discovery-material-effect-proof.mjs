import {regionalQuestCatalog} from '../src/age-of-discovery/quest-routing.mjs';
import {startQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {planMaterialRecovery} from '../src/age-of-discovery/material-recovery.mjs';
import {verifyMaterialEffect} from '../src/age-of-discovery/material-effect-proof.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a",full={...scope,actorId};
 const d=regionalQuestCatalog()[0],run=startQuest(d,full,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const st={scope:full,cursor:0,revision:0,claims:[],runs:[{definition:d,run}]};
 let raw;
 const ports={verifyCompleteState:()=>true,verifyDerivedRun:()=>true,verifyIrrelevant:()=>false,verifyNormalized:(e,n)=>e.claim==="fixture:biome"&&n.semanticId==="biome:plains",isOwnRecoveryReceipt:()=>false,classifyReceipt:(e,s)=>({kind:"adventure",receipt:{scope:s,id:"gi2:"+e.revision,revision:e.revision,sourceRevision:"r",semanticId:"biome:plains",kind:"biome-observed",sourceType:"v6-surface-biome",committed:true,reviewOnly:false}})};
 const authorize=()=>({approved:true,claim:"fixture:material"});
 const host={scope,readContext:()=>({...full,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:st,other:9}),validateState:s=>!!JSON.parse(s).adventure,plan:(q,s)=>q.source==="fixture:recovery"?planMaterialRecovery({raw,host,actorId,transition,ports,verifySnapshot:x=>x.raw===raw},q,s,authorize):{claim:"fixture:biome",state:s,outcome:"controlled"}};
 raw=transition(undefined,{kind:"initialize"},host).next;
 const q=(source,attemptId,expectedRevision)=>({actorId,source,sourceRevision:"r",attemptId,expectedRevision,evidence:"controlled"});
 const producer=transition(raw,{kind:"commit",request:q("fixture:biome","b",0)},host);assert(producer.result.ok,"producer");raw=producer.next;
 const before=raw,c=transition(raw,{kind:"commit",request:q("fixture:recovery","r",1)},host);assert(c.result.ok,"material");const after=c.next;
 const args={before,after,host,actorId,transition,ports,verifyHistoricalSnapshot:()=>true,authorize};
 const result=verifyMaterialEffect(args);assert(result.ok&&result.through===1&&result.claim==="fixture:material","actual recomputed effect");
 assert(!verifyMaterialEffect({...args,verifyHistoricalSnapshot:()=>false}).ok,"owner snapshot denied");
 assert(!verifyMaterialEffect({...args,authorize:()=>({approved:false})}).ok,"authorization denied");
 assert(!verifyMaterialEffect({...args,after:before}).ok,"no commit");
 const corrupt=JSON.parse(after),x=JSON.parse(corrupt.state);x.adventure.runs[0].run.counts[d.stages[0][0].id]=0;corrupt.state=JSON.stringify(x);assert(!verifyMaterialEffect({...args,after:JSON.stringify(corrupt)}).ok,"altered effect");
 const altered=JSON.parse(after);altered.receipts[0].outcome="changed";assert(!verifyMaterialEffect({...args,after:JSON.stringify(altered)}).ok,"prefix mutation");
 const invalid=JSON.parse(after);invalid.receipts[1].outcome=JSON.stringify({kind:"adventure-recovery",cursor:1,added:2,from:0,baseRevision:1});assert(!verifyMaterialEffect({...args,after:JSON.stringify(invalid)}).ok,"altered material outcome");
 assert(!verifyMaterialEffect({...args,ports:{...ports,verifyNormalized:()=>false}}).ok,"producer proof denied");
}
