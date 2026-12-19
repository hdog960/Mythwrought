// Candidate owner-authorized pending envelope in existing GI2 Adventure substate; not a separate store. Reservation precedes exact trade; clear requires terminal proof.
import {reviewPendingTrade} from './trade-recovery.mjs';

// A committed clear can refer to the exact action in the same receipt sequence.
export const tradeActionReference = revision => 'trade-action:' + revision;

export function planPendingReservation(request,rawState,pending,host){
 try{
 const tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const original=JSON.stringify(pending),st=JSON.parse(rawState),p=JSON.parse(original),q=p.request;
 Object.freeze(p.scope);Object.freeze(q);Object.freeze(p);
 if(st.adventure?.pendingTrade!==null||!q||!p.scope||!["worldId","profileId","generation"].every(k=>p.scope[k]===host.scope[k])||q.actorId!==request.actorId||q.expectedRevision!==request.expectedRevision+1||!Number.isSafeInteger(q.expectedRevision)||!["actorId","source","sourceRevision","attemptId"].every(k=>tok(q[k]))||Object.keys(q).length!==6||typeof q.evidence!=="string"||q.evidence.length>8192||!tok(p.quoteId)||!tok(p.pendingRevision)||!tok(request.attemptId)||request.source===q.source||host.verifyReservation(request,p,rawState)!==true||JSON.stringify(pending)!==original)return null;
 const claim=host.reservationClaim(request,p);if(!tok(claim)||JSON.stringify(pending)!==original)return null;
 const next=JSON.stringify({...st,adventure:{...st.adventure,pendingTrade:p}});
 if(next.length>65536||host.validateState(next)!==true)return null;
 return {claim,state:next,outcome:JSON.stringify({kind:"trade-pending",pendingRevision:p.pendingRevision,attemptId:q.attemptId,...(["quest","trade"].includes(p.actionKind)?{version:1,pending:p}:{})})};
 }catch{return null;}
}

export function planPendingClear({raw,host,transition,request,rawState,ports}){
 try{
 const snap=transition(raw,{kind:"snapshot"},host).result;
 if(!snap.ok||snap.raw!==raw||snap.revision!==request.expectedRevision||JSON.parse(raw).state!==rawState)return null;
 const st=JSON.parse(rawState),pending=st.adventure?.pendingTrade;
 if(pending){Object.freeze(pending.scope);Object.freeze(pending.request);Object.freeze(pending);}
 if(!pending||pending.actionKind==="quest"||pending.request.actorId!==request.actorId||request.source===pending.request.source)return null;
 const review=reviewPendingTrade({raw,host,transition,pending,...ports});
 if(!review.ok||review.expectedPendingRevision!==pending.pendingRevision||ports.verifyClear(request,pending,review,snap)!==true)return null;
 const claim=ports.clearClaim(request,pending,review);
 if(typeof claim!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(claim))return null;
 const next=JSON.stringify({...st,adventure:{...st.adventure,pendingTrade:null}});
 if(!host.validateState(next))return null;
 return {claim,state:next,outcome:JSON.stringify({kind:"trade-pending-cleared",pendingRevision:pending.pendingRevision,status:review.status,attemptId:review.attemptId,...(pending.actionKind==="trade"?{version:1,reservationRevision:pending.request.expectedRevision,actionRevision:review.receiptRevision??null}:{})})};
 }catch{return null;}
}
