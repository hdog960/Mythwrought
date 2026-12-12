// Read-only exact GI2 pending-request recovery. No pending store; owner must persist before submit, fence in-flight denial and CAS clear only after terminal proof.
export function reviewPendingTrade({raw,host,transition,pending,verifySnapshot,verifyPending,verifyOutcome,verifyFinalDenial}){
 const fail=reason=>({ok:false,status:"unresolved",reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const original=JSON.stringify(pending),copy=JSON.parse(original),q=Object.freeze(copy.request),scope=Object.freeze(copy.scope);
 Object.freeze(copy);
 const unchanged=()=>JSON.stringify(pending)===original;
 if(!q||!scope||!["worldId","profileId","generation"].every(k=>token(scope[k])&&scope[k]===host.scope[k])||!["actorId","source","sourceRevision","attemptId"].every(k=>token(q[k]))||!Number.isSafeInteger(q.expectedRevision)||q.expectedRevision<0||typeof q.evidence!=="string"||q.evidence.length>65536||Object.keys(q).length!==6||!token(pending.quoteId)||!token(pending.pendingRevision)||verifyPending(copy)!==true||!unchanged())return fail("unverified-pending");
 const exact=JSON.stringify(q),snap=transition(raw,{kind:"snapshot"},host).result;
 if(!snap.ok||snap.raw!==raw||verifySnapshot(snap,scope,q.actorId)!==true||!unchanged())return fail("unverified-snapshot");
 const result=transition(raw,{kind:"recover",request:JSON.parse(exact)},host).result;
 if(result.ok&&result.replayed===true&&result.receipt&&verifyOutcome(result.receipt,copy,snap)===true&&unchanged())return {ok:true,status:"committed",expectedPendingRevision:copy.pendingRevision,receiptRevision:result.receipt.revision,attemptId:q.attemptId};
 // Missing receipt alone does not prove that a concurrent or retrying submit cannot commit.
 if(result.reason==="not-committed"&&verifyFinalDenial(copy,snap)===true&&unchanged())return {ok:true,status:"denied",expectedPendingRevision:copy.pendingRevision,attemptId:q.attemptId};
 return fail(result.reason??"unverified-outcome");
 }catch{return fail("unavailable");}
}
