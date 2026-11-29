import {planPendingReservation,planPendingClear} from '../src/age-of-discovery/pending-trade-plan.mjs';
export function tests(transition,assert){
 const scope={worldId:"w",profileId:"p",generation:"g"},actorId="a";
 let raw,allowClear=true,deny=false;
 const req=(source,attemptId,expectedRevision,evidence="controlled")=>({actorId,source,sourceRevision:"r1",attemptId,expectedRevision,evidence});
 const trade=req("fixture:trade","t1",1,"exact quote"),pending={scope,quoteId:"fixture:q",pendingRevision:"p1",request:trade};
 const ports={verifySnapshot:s=>s.raw===raw,verifyPending:p=>JSON.stringify(p)===JSON.stringify(pending),verifyOutcome:e=>e.outcome==="settled",verifyFinalDenial:()=>deny,verifyClear:()=>allowClear,clearClaim:()=>"fixture:clear"};
 const host={scope,readContext:()=>({...scope,actorId,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({adventure:{pendingTrade:null},wallet:100}),validateState:s=>{try{return Number.isInteger(JSON.parse(s).wallet)&&!!JSON.parse(s).adventure}catch{return false}},verifyReservation:()=>true,reservationClaim:()=>"fixture:reserve",plan:(q,s)=>{
 const st=JSON.parse(s);
 if(q.source==="fixture:reserve")return planPendingReservation(q,s,pending,host);
 if(q.source==="fixture:clear")return planPendingClear({raw,host,transition,request:q,rawState:s,ports});
 if(q.source==="fixture:trade"&&JSON.stringify(st.adventure.pendingTrade?.request)===JSON.stringify(q))return {claim:"fixture:trade",state:JSON.stringify({...st,wallet:90}),outcome:"settled"};
 return null;
 }};
 raw=transition(undefined,{kind:"initialize"},host).next;
 const commit=q=>transition(raw,{kind:"commit",request:q},host);
 assert(!commit({...trade,expectedRevision:0}).next,"no reservation");
 const reserve=commit(req("fixture:reserve","r1",0));assert(reserve.result.ok,"reserve commits");raw=reserve.next;
 assert(JSON.stringify(JSON.parse(JSON.parse(raw).state).adventure.pendingTrade.request)===JSON.stringify(trade),"exact stored request");
 assert(!commit(req("fixture:reserve","r2",1)).next,"second pending denied");
 assert(!commit(req("fixture:clear","c0",1)).next,"unknown cannot clear");
 const c=commit(trade);assert(c.result.ok,"trade commits");raw=c.next;
 assert(JSON.parse(JSON.parse(raw).state).wallet===90,"one debit");assert(commit(trade).result.replayed,"exact replay");
 allowClear=false;assert(!commit(req("fixture:clear","c1",2)).next,"clear denied");allowClear=true;
 const clear=commit(req("fixture:clear","c1",2));assert(clear.result.ok,"clear CAS");raw=clear.next;
 assert(JSON.parse(JSON.parse(raw).state).adventure.pendingTrade===null,"cleared");assert(JSON.parse(JSON.parse(raw).state).wallet===90,"no repeat debit");assert(commit(trade).result.replayed,"original replay retained");
 assert(!commit(req("fixture:clear","c2",3)).next,"no pending");
}
