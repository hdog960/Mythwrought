import {religionSettlement} from './settlement.mjs';
function makeRecovery(settlement){
 const token=x=>typeof x==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x),own=new Set(["divinity","divinity-discovery","divinity-recovery","divinity-reserve","divinity-clear"]),fail=reason=>({ok:false,reason});
 // The GI2 decoder authenticates the entire bounded retained history once.
 // Scan all global rows in 64-row batches without repeatedly decoding it.
 // No caller-supplied receipt list, no alternate store, no read-cursor acknowledgment.
 function recover(snapshot,host,transition,limit=64){
  try{
   if(!snapshot?.ok||typeof snapshot.raw!=="string"||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0||snapshot.revision>4096||!token(host.actorId)||!Number.isSafeInteger(limit)||limit<1||limit>64||host.verifySnapshot(snapshot)!==true)return fail("unverified-snapshot");
   const context=host.gi.readContext();
   if(context.actorId!==host.actorId||context.mode!=="survival"||context.active!==true||context.writable!==true)return fail("context");
   const sr=transition(snapshot.raw,{kind:"snapshot"},host.gi).result;
   if(!sr.ok||sr.raw!==snapshot.raw||sr.revision!==snapshot.revision)return fail("invalid-snapshot");
   const record=JSON.parse(sr.raw),state=JSON.parse(record.state),religion=settlement.validate(state.divinity),cursor=state.divinityReceiptCursor;
   if(!Number.isSafeInteger(cursor)||cursor<0||cursor>sr.revision||host.verifyCursor(cursor,state,snapshot)!==true)return fail("invalid-cursor");
   let next=religion,material=0,credited=0,pages=0;
   for(let start=cursor;start<sr.revision;start+=limit){
    pages++;
    for(const receipt of record.receipts.slice(start,Math.min(sr.revision,start+limit))){
     const verdict=host.classify(receipt,snapshot,next);
     if(!verdict||host.verifyClassification(receipt,verdict,snapshot)!==true)return fail("unclassified-receipt");
     // Even own and other-actor rows require an explicit verified classification.
     if(verdict.kind==="irrelevant")continue;
     if(own.has(receipt.request.source)||receipt.request.actorId!==host.actorId||verdict.kind!=="activity"||verdict.claim!==receipt.claim||verdict.event?.kind!=="activity"||verdict.event.committed!==true||verdict.event.scope!==next.core.scope)return fail("invalid-activity");
     const step=settlement.transition(next,{...verdict.event,sequence:next.core.cursors.activity+1});
     next=step.next;material++;credited+=step.credited;
    }
   }
   const proposed=JSON.stringify({...state,divinity:next,divinityReceiptCursor:sr.revision});
   if(proposed.length>65536||host.gi.validateState(proposed)!==true)return fail("state-capacity");
   return {ok:true,expectedRevision:sr.revision,expectedState:record.state,nextState:proposed,from:cursor,through:sr.revision,highWater:sr.revision,hasMore:false,pages,material,credited,writeRecommended:material>0,acknowledgmentAuthorized:false};
  }catch{return fail("unavailable")}
 }
 // Trusted owner resolves exact original snapshot and verifies the request/claim.
 // Recompute, rather than trust a caller's proposed nextState.
 function plan(q,raw,host,transition){
  try{
   if(q?.source!=="divinity-recovery"||q.actorId!==host.actorId||typeof raw!=="string")return null;
   const s=host.resolveRecovery(q,raw);
   if(!s||!token(s.claim)||host.verifyRecoveryRequest(q,s,raw)!==true)return null;
   const p=recover(s.snapshot,host,transition);
   if(!p.ok||!p.writeRecommended||p.expectedRevision!==q.expectedRevision||p.expectedState!==raw)return null;
   return {claim:s.claim,state:p.nextState,outcome:JSON.stringify({kind:"religion-recovery",from:p.from,through:p.through,material:p.material,credited:p.credited})};
  }catch{return null}
 }
 // A candidate witness of a committed recovery transaction, not an ack command.
 // The canonical owner must independently authenticate the durable snapshot,
 // exact row, prefix classification and registered consumer policy.
 function inspectCommitted(snapshot,receiptRevision,host,transition){
  try{
   if(!snapshot?.ok||host.verifySnapshot(snapshot)!==true||!Number.isSafeInteger(receiptRevision)||receiptRevision<1)return null;
   const checked=transition(snapshot.raw,{kind:"snapshot"},host.gi).result;
   if(!checked.ok||checked.revision!==snapshot.revision||receiptRevision>checked.revision)return null;
   const r=JSON.parse(checked.raw),row=r.receipts[receiptRevision-1],out=JSON.parse(row.outcome),state=JSON.parse(r.state);
   settlement.validate(state.divinity);
   if(row.request.source!=="divinity-recovery"||row.request.actorId!==host.actorId||out.kind!=="religion-recovery"||!Number.isSafeInteger(out.from)||out.from<0||out.from>=out.through||out.through!==receiptRevision-1||!Number.isSafeInteger(out.material)||out.material<1||out.material>out.through-out.from||!Number.isSafeInteger(out.credited)||out.credited<0||state.divinityReceiptCursor<out.through||state.divinityReceiptCursor>r.revision||host.verifyCommittedRecovery(row,out,state,snapshot)!==true)return null;
   return {receiptRevision,claim:row.claim,through:out.through,from:out.from,acknowledgmentAuthorized:false};
  }catch{return null}
 }
 return {recover,plan,inspectCommitted};
}
export const religionReceiptRecovery=makeRecovery(religionSettlement);
export const recoverReligionReceipts=religionReceiptRecovery.recover;
