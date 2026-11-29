// Snapshot-bound candidate recovery using the actual owner transition. Caller must commit plan with exact aggregate CAS; own-only tail is not a reason to write.
import {planReceiptPage} from './receipt-recovery.mjs';
import {validateCompleteRuns} from './run-validation.mjs';
export function recoverAdventureSnapshot({raw,host,actorId,transition,readState,ports,verifySnapshot,limit=64}){
 const fail=reason=>({ok:false,reason});
 try{
 const snap=transition(raw,{kind:"snapshot"},host).result;
 if(!snap.ok||snap.raw!==raw||verifySnapshot(snap,host.scope,actorId)!==true)return fail("unverified-snapshot");
 const scope={...host.scope,actorId};
 const state=readState(snap,scope);
 if(!state||ports.verifyCompleteState(state,scope)!==true||!validateCompleteRuns(scope,state.runs,()=>true)||!Number.isSafeInteger(state.cursor)||state.cursor<0||state.cursor>snap.revision)return fail("unverified-state");
 if(state.cursor===snap.revision)return {ok:true,upToDate:true,revision:snap.revision};
 const page=transition(raw,{kind:"receiptPage",actorId,afterRevision:state.cursor,limit},host).result;
 if(!page.ok||page.highWater!==snap.revision)return fail("invalid-page");
 // Never commit a recovery transaction just to consume its own previous recovery receipt.
 // The owner classifier must independently prove every skipped own receipt.
 const envelope={...page,afterRevision:state.cursor};
 const result=planReceiptPage(scope,state,envelope,{...ports,verifyPage:p=>p===envelope});
 if(!result.ok)return result;
 const ownOnly=page.receipts.length>0&&page.receipts.every(r=>ports.isOwnRecoveryReceipt(r,scope)===true);
 return {ok:true,upToDate:false,expectedAggregateRevision:snap.revision,ownOnly,writeRecommended:result.plan.additions.length>0,plan:result.plan};
 }catch{return fail("unavailable");}
}
