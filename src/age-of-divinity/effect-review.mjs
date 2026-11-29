import {religionPendingPlans} from './pending-plans.mjs';
import {religionSettlement} from './settlement.mjs';
import {religionComposition} from './composition.mjs';
function makeEffectReview(plans,settlement,composition){
 const copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 // Read-only proof over two authenticated adjacent historical snapshots.
 // All callbacks must be historical, pure, and independently owner-approved.
 function review(before,after,host,transition){
  try{
   if(!before?.ok||!after?.ok||!Number.isSafeInteger(before.revision)||before.revision<1||after.revision!==before.revision+1||host.verifyHistoricalPair(copy(before),copy(after))!==true)return null;
   const left=transition(before.raw,{kind:"snapshot"},host.gi).result,right=transition(after.raw,{kind:"snapshot"},host.gi).result;
   if(!left.ok||!right.ok||left.raw!==before.raw||right.raw!==after.raw||left.revision!==before.revision||right.revision!==after.revision)return null;
   const a=JSON.parse(left.raw),z=JSON.parse(right.raw),row=z.receipts.at(-1),st=JSON.parse(a.state),pending=st.divinityPending;
   if(a.scope!==z.scope||a.version!==z.version||!same(a.consumers,z.consumers)||!same(a.acknowledgments,z.acknowledgments)||!same(a.receipts,z.receipts.slice(0,-1))||!plans.validPending(pending,host)||pending.action!=="prayer"||pending.pendingRevision!==a.revision||!same(pending.request,row.request)||row.request.source!=="divinity")return null;
   const reservation=a.receipts.at(-1),reserved=JSON.parse(reservation.outcome);
   if(reservation.request.source!=="divinity-reserve"||reservation.request.actorId!==pending.scope.actorId||reserved.kind!=="divinity-pending"||reserved.envelopeVersion!==1||!same(reserved.pending,pending)||host.verifyReservationReceipt(copy(pending),copy(reservation),copy(before))!==true)return null;
   const resolved=copy(host.resolveHistoricalPrayer(copy(row.request),a.state,copy(before)));
   if(!resolved||resolved.actorId!==row.request.actorId||resolved.expectedRevision!==row.request.expectedRevision||resolved.sourceRevision!==row.request.sourceRevision||resolved.claim!==row.claim||resolved.kind!=="prayer")return null;
   const quote=composition.prayer(st.divinity,resolved,host.prayerOwner);
   if(!quote)return null;
   // Recompute the original pending execution using the verified historical
   // resolution and existing Religion reducer, not a second effect engine.
   const historicOwner={...host.pendingOwner,settlementOwner:{...host.pendingOwner.settlementOwner,resolve:()=>copy(resolved)}};
   const expected=plans.execute(copy(row.request),a.state,historicOwner,settlement);
   if(!expected||expected.claim!==row.claim||expected.outcome!==row.outcome||expected.state!==z.state)return null;
   if(host.verifyExactEffect(copy(quote),a.state,z.state,copy(row),copy(before),copy(after))!==true)return null;
   return {kind:"verified-prayer-effect-candidate",revision:row.revision,claim:row.claim,abilityId:quote.effect.abilityId,effectId:quote.canonicalEffectId,mappingRevision:quote.mappingRevision,acknowledgmentAuthorized:false};
  }catch{return null}
 }
 return review;
}
export const reviewPrayerEffect=makeEffectReview(religionPendingPlans,religionSettlement,religionComposition);
