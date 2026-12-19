// AD6 owner-authorized same-revision cancellation of an explicit retained trade reservation. No debit, grant or new store.
export function planAtomicTradeCancellation({raw,host,transition,request,rawState,ports}){
 try{
 const snap=transition(raw,{kind:"snapshot"},host).result,st=JSON.parse(rawState),p=st.adventure?.pendingTrade;
 if(!snap.ok||snap.raw!==raw||JSON.parse(raw).state!==rawState||!p||p.actionKind!=="trade"||request.actorId!==p.request.actorId||request.expectedRevision!==snap.revision||snap.revision!==p.request.expectedRevision||request.evidence!==JSON.stringify(p.request)||request.source===p.request.source||ports.verifySnapshot(snap,host.scope,request.actorId)!==true)return null;
 const row=JSON.parse(raw).receipts[snap.revision-1],o=JSON.parse(row.outcome);
 if(o.kind!=="trade-pending"||o.version!==1||JSON.stringify(o.pending)!==JSON.stringify(p)||ports.verifyReservationRow(row,p,snap)!==true||transition(raw,{kind:"recover",request:p.request},host).result.reason!=="not-committed"||ports.verifyAtomicCancellation(request,p,snap)!==true)return null;
 const claim=ports.clearClaim(request,p,{status:"denied"}),state=JSON.stringify({...st,adventure:{...st.adventure,pendingTrade:null}});
 if(typeof claim!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(claim)||host.validateState(state)!==true)return null;
 return {claim,state,outcome:JSON.stringify({kind:"trade-pending-cleared",version:1,reservationRevision:p.request.expectedRevision,pendingRevision:p.pendingRevision,attemptId:p.request.attemptId,status:"denied",actionRevision:null,atomicCancellation:true})};
 }catch{return null;}
}
