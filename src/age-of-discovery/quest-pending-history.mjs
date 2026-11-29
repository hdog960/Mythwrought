// Read-only retained quest lifecycle and exact same-aggregate clearance. Owner proof mandatory; no new store.
import {readQuestOutcome} from './reserved-quest.mjs';
export function planQuestClear({raw,host,transition,request,rawState,ports}){
 try{
 const snap=transition(raw,{kind:"snapshot"},host).result;
 if(!snap.ok||snap.raw!==raw||snap.revision!==request.expectedRevision||JSON.parse(raw).state!==rawState||ports.verifySnapshot(snap,host.scope,request.actorId)!==true)return null;
 const st=JSON.parse(rawState),p=st.adventure?.pendingTrade;
 if(!p||p.actionKind!=="quest"||p.request.actorId!==request.actorId||request.source===p.request.source)return null;
 const history=readQuestReservation({raw,host,transition,actorId:request.actorId,reservationRevision:p.request.expectedRevision,ports});
 if(!history.ok||JSON.stringify(history.pending)!==JSON.stringify(p)||history.clearance!==null)return null;
 const result=history.result;
 if(!result||ports.verifyClear(request,p,result,snap)!==true)return null;
 const claim=ports.clearClaim(request,p,result);
 if(typeof claim!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(claim))return null;
 const next=JSON.stringify({...st,adventure:{...st.adventure,pendingTrade:null}});
 if(!host.validateState(next))return null;
 return {claim,state:next,outcome:JSON.stringify({kind:"quest-pending-cleared",version:1,reservationRevision:p.request.expectedRevision,pendingRevision:p.pendingRevision,attemptId:p.request.attemptId,status:result.status,actionRevision:result.receiptRevision??null})};
 }catch{return null;}
}

export function readQuestReservation({raw,host,transition,actorId,reservationRevision,ports}){
 try{
 const s=transition(raw,{kind:"snapshot"},host).result;
 if(!s.ok||s.raw!==raw||ports.verifySnapshot(s,host.scope,actorId)!==true||!Number.isSafeInteger(reservationRevision)||reservationRevision<1||reservationRevision>s.revision)return {ok:false};
 const a=JSON.parse(raw),row=a.receipts[reservationRevision-1],o=JSON.parse(row.outcome),p=o.pending,q=p?.request;
 if(o.kind!=="trade-pending"||o.version!==1||p?.actionKind!=="quest"||q?.expectedRevision!==reservationRevision||q.actorId!==actorId||row.request.actorId!==actorId||row.request.expectedRevision!==reservationRevision-1||o.pendingRevision!==p.pendingRevision||o.attemptId!==q.attemptId||!["worldId","profileId","generation"].every(k=>p.scope?.[k]===host.scope[k])||ports.verifyReservationRow(row,p,s)!==true)return {ok:false};
 const clears=a.receipts.slice(reservationRevision).filter(e=>{try{const x=JSON.parse(e.outcome);return x.kind==="quest-pending-cleared"&&x.reservationRevision===reservationRevision;}catch{return false;}});
 if(clears.length>1)return {ok:false};
 const c=clears[0]??null,x=c?JSON.parse(c.outcome):null;
 const rec=readQuestOutcome({raw,host,transition,pending:p,verifySnapshot:ports.verifySnapshot,verifyPending:ports.verifyPending,verifyRewardEffect:ports.verifyRewardEffect});
 let result=rec.ok?rec:null;
 if(!result){
 const missing=transition(raw,{kind:"recover",request:q},host).result;
 if(missing.reason==="not-committed"&&((c&&x.atomicCancellation===true&&c.request.expectedRevision===q.expectedRevision&&c.request.evidence===JSON.stringify(q)&&ports.verifyAtomicCancellationRow?.(c,p,s)===true)||(c?c.request.expectedRevision>q.expectedRevision:s.revision>q.expectedRevision)&&ports.verifyFinalDenial(p,s,c)===true))result={ok:true,status:"denied"};
 }
 if(c){
 if(!result||c.request.actorId!==actorId||x.version!==1||x.pendingRevision!==p.pendingRevision||x.attemptId!==q.attemptId||x.status!==result.status||x.actionRevision!==(result.receiptRevision??null)||c.revision<=(result.receiptRevision??reservationRevision)||ports.verifyClearanceRow(c,p,result,s)!==true)return {ok:false};
 }else if(JSON.stringify(JSON.parse(a.state).adventure?.pendingTrade)!==JSON.stringify(p))return {ok:false};
 return {ok:true,pending:JSON.parse(JSON.stringify(p)),result,clearance:c?{revision:c.revision,claim:c.claim}:null};
 }catch{return {ok:false};}
}
