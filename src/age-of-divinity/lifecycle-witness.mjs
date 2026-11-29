import {religionPendingPlans} from './pending-plans.mjs';
import {canonicalReligionActions} from './canonical-actions.mjs';
function makeLifecycleWitness(plans,actions){
 const copy=x=>JSON.parse(JSON.stringify(x)),keys=["actorId","source","sourceRevision","attemptId","expectedRevision","evidence"],sig=q=>JSON.stringify(keys.map(k=>q[k]));
 // A historical bookkeeping receipt is not a devotion event. Require exact
 // retained lifecycle provenance and explicit owner classification for each row.
 function review(snapshot,pending,clearRequest,host,transition){
  try{
   const view=actions.checked(snapshot,host,transition);
   if(!view||!plans.validPending(pending,host)||!clearRequest||clearRequest.source!=="divinity-clear"||clearRequest.actorId!==pending.scope.actorId||!Number.isSafeInteger(clearRequest.expectedRevision)||clearRequest.expectedRevision<pending.pendingRevision)return null;
   const p=copy(pending),q=copy(clearRequest),reserve=actions.reviewReservation(view,p,host);
   if(!reserve||view.pending?.pendingRevision===p.pendingRevision)return null;
   const clear=view.record.receipts[q.expectedRevision];
   if(!clear||clear.revision!==q.expectedRevision+1||sig(clear.request)!==sig(q))return null;
   const o=JSON.parse(clear.outcome),action=view.record.receipts[p.request.expectedRevision];
   if(o.kind!=="divinity-pending-cleared"||o.pendingRevision!==p.pendingRevision||o.attemptId!==p.request.attemptId||!["committed","denied"].includes(o.status))return null;
   const exactAction=action&&sig(action.request)===sig(p.request);
   if(o.status==="committed"){
    if(!exactAction||action.revision>=clear.revision||JSON.parse(action.outcome).kind!==(p.action==="join"||p.action==="leave"?"switch":p.action)||host.verifyActionReceipt(copy(p),copy(action),copy(view.snapshot))!==true)return null;
   }else if(exactAction||host.verifyTerminalCancellation(copy(p),copy(clear),copy(view.snapshot))!==true)return null;
   if(host.verifyClearReceipt(copy(p),copy(clear),copy(view.snapshot))!==true)return null;
   const bookkeeping=[reserve,clear];
   if(bookkeeping.some(r=>host.verifyBookkeepingIrrelevance(copy(r),copy(p),copy(view.snapshot))!==true))return null;
   return {status:o.status,bookkeeping:bookkeeping.map(r=>({revision:r.revision,claim:r.claim,source:r.request.source,kind:"irrelevant"})),actionClaim:exactAction?action.claim:null,acknowledgmentAuthorized:false};
  }catch{return null}
 }
 return review;
}
export const reviewReligionLifecycle=makeLifecycleWitness(religionPendingPlans,canonicalReligionActions);
