import {religionSettlement} from './settlement.mjs';
function makeRecovery(settlement){
 const token=x=>typeof x==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
 const own=new Set(["divinity","divinity-discovery","divinity-recovery"]);
 const fail=reason=>({ok:false,reason});
 // Read from the actual validated GI2 snapshot, never a caller-selected receipt list.
 // This is a pure proposal; canonical owner must apply exact revision/bytes CAS.
 return function recover(snapshot,host,transition,limit=64){
  try{
   if(!snapshot?.ok||typeof snapshot.raw!=="string"||!Number.isSafeInteger(snapshot.revision)||!token(host.actorId)||!Number.isSafeInteger(limit)||limit<1||limit>64||host.verifySnapshot(snapshot)!==true)return fail("unverified-snapshot");
   const sr=transition(snapshot.raw,{kind:"snapshot"},host.gi).result;
   if(!sr.ok||sr.raw!==snapshot.raw||sr.revision!==snapshot.revision)return fail("invalid-snapshot");
   const rr=transition(snapshot.raw,{kind:"read"},host.gi).result;
   if(!rr.ok||rr.revision!==sr.revision)return fail("read-mismatch");
   const state=JSON.parse(rr.state),religion=settlement.validate(state.divinity),cursor=state.divinityReceiptCursor;
   if(!Number.isSafeInteger(cursor)||cursor<0||cursor>sr.revision||host.verifyCursor(cursor,state, snapshot)!==true)return fail("invalid-cursor");
   const page=transition(snapshot.raw,{kind:"receiptPage",actorId:host.actorId,afterRevision:cursor,limit},host.gi).result;
   if(!page.ok||page.highWater!==sr.revision||page.nextRevision!==Math.min(sr.revision,cursor+limit))return fail("invalid-page");
   let next=religion,material=0,credited=0;
   for(const receipt of page.receipts){
    if(own.has(receipt.request.source))continue; // no self-triggered infinite checkpoint loop
    const verdict=host.classify(receipt,snapshot,next);
    if(!verdict||host.verifyClassification(receipt,verdict,snapshot)!==true)return fail("unclassified-receipt");
    if(verdict.kind==="irrelevant")continue;
    if(verdict.kind!=="activity"||verdict.event?.kind!=="activity"||verdict.event.committed!==true||verdict.event.scope!==next.core.scope)return fail("invalid-activity");
    const step=settlement.transition(next,{...verdict.event,sequence:next.core.cursors.activity+1});
    next=step.next;material++;credited+=step.credited;
   }
   const proposed=JSON.stringify({...state,divinity:next,divinityReceiptCursor:page.nextRevision});
   if(proposed.length>65536||host.gi.validateState(proposed)!==true)return fail("state-capacity");
   return {ok:true,expectedRevision:sr.revision,expectedState:rr.state,nextState:proposed,through:page.nextRevision,highWater:page.highWater,hasMore:page.hasMore,material,credited,writeRecommended:material>0,acknowledgmentAuthorized:false};
  }catch{return fail("unavailable")}
 }
}
export const recoverReligionReceipts=makeRecovery(religionSettlement);
