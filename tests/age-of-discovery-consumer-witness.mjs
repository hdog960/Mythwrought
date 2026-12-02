import {reviewProcessedPrefix} from '../src/age-of-discovery/consumer-witness.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a",full={...scope,actorId};
 let actor="a";
 const st={scope:full,cursor:0,revision:0,claims:[],runs:[]};
 const host={scope,readContext:()=>({...scope,actorId:actor,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:st}),validateState:s=>!!JSON.parse(s).adventure,receiptConsumers:["fixture-adventure"],verifyAcknowledgment:()=>true,plan:(q,s)=>{const a=JSON.parse(s);return q.source==="fixture:material"?{claim:"fixture:material-claim",state:JSON.stringify({...a,adventure:{...st,cursor:2,revision:1,claims:[{sourceType:"fixture:source",semanticId:"fixture:one"}]}}),outcome:JSON.stringify({kind:"adventure-recovery",cursor:2,added:1})}:{claim:"fixture:"+q.attemptId,state:s,outcome:"controlled"};}};
 let raw=transition(undefined,{kind:"initialize"},host).next;
 function add(who,source,attemptId,expectedRevision){actor=who;const x=transition(raw,{kind:"commit",request:{actorId:who,source,sourceRevision:"r",attemptId,expectedRevision,evidence:"controlled"}},host);if(!x.result.ok)throw Error(x.result.reason);raw=x.next;}
 add("a","fixture:source","one",0);add("b","fixture:other","two",1);actor="a";const before=raw;add("a","fixture:material","three",2);
 const ports={verifySnapshot:()=>true,verifyCompleteState:()=>true,verifyMaterialCommit:e=>e.claim==="fixture:material-claim",classify:e=>e.request.actorId==="b"?{kind:"irrelevant"}:{kind:"adventure",receipt:{scope:full,id:"gi2:"+e.revision,revision:e.revision,committed:true,reviewOnly:false,sourceType:"fixture:source",semanticId:e.claim}},verifyIrrelevant:e=>e.request.actorId==="b",verifyEffect:()=>true,issueWitness:()=>"fixture:witness"};
 const args={raw,host,actorId,consumer:"fixture-adventure",transition,ports};
 const p=reviewProcessedPrefix(args);assert(p.ok&&p.ack.through===2&&p.materialRevision===3,"material witness");assert(p.relevant===1&&p.irrelevant===1,"global prefix");
 const check=(x)=>reviewProcessedPrefix({...args,ports:{...ports,...x}});
 assert(!check({verifyMaterialCommit:()=>false}).ok,"material denied");
 assert(!check({verifyIrrelevant:()=>false}).ok,"foreign actor must be classified");
 assert(!check({verifyEffect:()=>false}).ok,"effect denied");
 assert(!check({issueWitness:()=>null}).ok,"no witness");
 assert(!reviewProcessedPrefix({...args,raw:before}).ok,"read-only prefix no ack");
 const tamper=JSON.parse(raw);const state=JSON.parse(tamper.state);state.adventure.claims=[];tamper.state=JSON.stringify(state);
 assert(!reviewProcessedPrefix({...args,raw:JSON.stringify(tamper)}).ok,"missing semantic claim");
 const ack=transition(raw,{kind:"acknowledge",ack:p.ack},host);assert(ack.result.ok,"actual GI2 ack");assert(JSON.stringify(JSON.parse(ack.next).receipts)===JSON.stringify(JSON.parse(raw).receipts),"exact receipt retention");
}
