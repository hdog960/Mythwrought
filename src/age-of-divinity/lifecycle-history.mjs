import {religionPendingPlans} from './pending-plans.mjs';
import {canonicalReligionActions} from './canonical-actions.mjs';
import {reviewReligionLifecycle} from './lifecycle-witness.mjs';
function makeHistory(plans,actions,review){
 const copy=x=>JSON.parse(JSON.stringify(x));
 // No external pending envelope or caller-supplied receipt rows. Reconstruct
 // from the current authenticated canonical history, without writing state.
 function reconstruct(snapshot,reservationRevision,host,transition){
  try{
   const v=actions.checked(snapshot,host,transition);
   if(!v||!Number.isSafeInteger(reservationRevision)||reservationRevision<1||reservationRevision>v.record.revision)return null;
   const reserve=v.record.receipts[reservationRevision-1],o=JSON.parse(reserve.outcome),p=o.pending;
   if(reserve.request.source!=="divinity-reserve"||o.kind!=="divinity-pending"||o.envelopeVersion!==1||!plans.validPending(p,host)||p.pendingRevision!==reservationRevision||!actions.reviewReservation(v,p,host))return null;
   // All clear receipts bearing this lifecycle identity must agree; duplicates
   // or a still-active pending slot are not terminal proof.
   const matches=[];
   for(const row of v.record.receipts.slice(reservationRevision)){
    if(row.request.source!=="divinity-clear"||row.request.actorId!==p.scope.actorId)continue;
    const out=JSON.parse(row.outcome);
    if(out.kind==="divinity-pending-cleared"&&out.pendingRevision===reservationRevision)matches.push(row);
   }
   if(matches.length>1)return null;
   if(matches.length===0){
    if(JSON.stringify(v.pending)!==JSON.stringify(p))return null;
    return {status:"pending",reservationRevision,pending:copy(p),acknowledgmentAuthorized:false};
   }
   const clear=matches[0],w=review(snapshot,p,clear.request,host,transition);
   if(!w)return null;
   return {...w,reservationRevision,clearanceRevision:clear.revision,pending:copy(p)};
  }catch{return null}
 }
 return reconstruct;
}
export const reconstructReligionLifecycle=makeHistory(religionPendingPlans,canonicalReligionActions,reviewReligionLifecycle);
