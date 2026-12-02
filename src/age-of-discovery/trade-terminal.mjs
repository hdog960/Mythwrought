// AD6 canonical monotonic revision fence and advisory headroom; owner must authorize clear and protect shared capacity. No lease or independent store.
export function reviewStaleReservation({raw,host,transition,pending,verifySnapshot,verifyPending}){
 try{
 const p=JSON.parse(JSON.stringify(pending)),q=p.request,s=transition(raw,{kind:"snapshot"},host).result;
 if(!s.ok||s.raw!==raw||!q||!Number.isSafeInteger(q.expectedRevision)||s.revision<=q.expectedRevision||verifySnapshot(s,host.scope,q.actorId)!==true||verifyPending(p,s)!==true)return {ok:false};
 const current=JSON.parse(JSON.parse(raw).state).adventure?.pendingTrade;
 if(JSON.stringify(current)!==JSON.stringify(p)||JSON.stringify(pending)!==JSON.stringify(p))return {ok:false};
 const result=transition(raw,{kind:"recover",request:q},host).result;
 // Existing exact attempt or conflicting attempt must be reconciled, not silently cancelled.
 if(result.reason!=="not-committed")return {ok:false};
 return {ok:true,status:"denied",reason:"canonical-revision-passed",expectedRevision:s.revision,pendingRevision:p.pendingRevision,attemptId:q.attemptId};
 }catch{return {ok:false};}
}

export function reviewClearHeadroom({raw,host,transition,actorId,addedChars,verifySnapshot,verifyHeadroom}){
 try{
 const s=transition(raw,{kind:"snapshot"},host).result;
 if(!s.ok||s.raw!==raw||!Number.isSafeInteger(addedChars)||addedChars<1||verifySnapshot(s,host.scope,actorId)!==true)return {ok:false};
 const a=JSON.parse(raw),extended=a.version===2&&a.acknowledgments.every(x=>x.through>=2048),maxReceipts=extended?4096:2048,maxChars=(extended?4:2)*1024*1024;
 const required=3;
 if(s.revision+required>maxReceipts||raw.length+addedChars>maxChars||verifyHeadroom({revision:s.revision,required,addedChars,maxReceipts,maxChars},s)!==true)return {ok:false};
 return {ok:true,revision:s.revision,required,addedChars,lease:false};
 }catch{return {ok:false};}
}
