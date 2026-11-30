import {planPendingReservation,planPendingClear} from '../src/age-of-discovery/pending-trade-plan.mjs';
import {reviewStaleReservation,reviewClearHeadroom} from '../src/age-of-discovery/trade-terminal.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a";let raw;
 const req=(source,attemptId,expectedRevision)=>({actorId,source,sourceRevision:"r",attemptId,expectedRevision,evidence:"controlled"});
 const trade=req("fixture:trade","t1",1),pending={scope,request:trade,quoteId:"fixture:q",pendingRevision:"p1"};
 const host={scope,readContext:()=>({...scope,actorId,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:{pendingTrade:null},balance:100}),validateState:s=>!!JSON.parse(s).adventure,verifyReservation:()=>true,reservationClaim:()=>"fixture:reserve",plan:(q,s)=>{
 if(q.source==="fixture:reserve")return planPendingReservation(q,s,pending,host);
 if(q.source==="fixture:clear")return planPendingClear({raw,host,transition,request:q,rawState:s,ports:{verifySnapshot:()=>true,verifyPending:()=>true,verifyOutcome:()=>false,verifyFinalDenial:p=>reviewStaleReservation({raw,host,transition,pending:p,verifySnapshot:()=>true,verifyPending:()=>true}).ok,verifyClear:()=>true,clearClaim:()=>"fixture:clear"}});
 return {claim:"fixture:"+q.attemptId,state:s,outcome:"controlled"};
 }};
 raw=transition(undefined,{kind:"initialize"},host).next;
 const budget=(x={})=>reviewClearHeadroom({raw,host,transition,actorId,addedChars:5000,verifySnapshot:()=>true,verifyHeadroom:()=>true,...x});
 assert(budget().ok&&budget().lease===false,"budget proposal");assert(!budget({addedChars:3*1024*1024}).ok,"byte cap");assert(!budget({verifyHeadroom:()=>false}).ok,"owner budget required");
 const commit=q=>transition(raw,{kind:"commit",request:q},host);const r=commit(req("fixture:reserve","r",0));assert(r.result.ok,"reserve");raw=r.next;
 const check=(p=pending)=>reviewStaleReservation({raw,host,transition,pending:p,verifySnapshot:()=>true,verifyPending:()=>true});
 assert(!check().ok,"not stale");assert(!commit(req("fixture:clear","c",1)).next,"cannot clear in flight");
 const other=commit(req("fixture:other","o",1));assert(other.result.ok,"intervening");raw=other.next;
 assert(check().ok,"exact request no longer committable");assert(!check({...pending,pendingRevision:"wrong"}).ok,"exact pending");assert(!commit(trade).next,"old request stale");
 const clear=commit(req("fixture:clear","c",2));assert(clear.result.ok,"clear exact stale");raw=clear.next;assert(JSON.parse(JSON.parse(raw).state).adventure.pendingTrade===null,"cleared");assert(!commit(trade).next,"late original denied");assert(!check().ok,"no old reservation");
}
