// Candidate composition with UNI's actual atomic commitGuard. Explicit quest/trade routes and owner-authorized atomic cancellation; no legacy implicit trade activation. No live route or shared lease granted.
export function createAdventureCommitGuard({upstreamGuard,authorize,route,headroom}){
 if(![upstreamGuard,authorize,route,headroom].every(f=>typeof f==="function"))throw Error("Missing shared owner");
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 return (before,after,q)=>{
 try{
 const a=JSON.parse(before),b=JSON.parse(after),s=JSON.parse(a.state),t=JSON.parse(b.state),p=s.adventure?.pendingTrade??null,n=t.adventure?.pendingTrade??null;
 if(upstreamGuard(before,after,q)!==true||authorize(before,after,q)!==true)return false;
 const kind=q?route(Object.freeze({...q})):null;
 if(!p&&!n)return !["reserve","action","clear","cancel"].includes(kind);
 if(!q||b.revision!==a.revision+1||s.healthPending||t.healthPending)return false;
 const row=b.receipts.at(-1),o=JSON.parse(row.outcome);
 if(!p&&n){
 if(kind!=="reserve"||!["quest","trade"].includes(n.actionKind)||n.request.expectedRevision!==b.revision||n.request.actorId!==q.actorId||o.kind!=="trade-pending"||o.version!==1||!same(o.pending,n))return false;
 const extended=b.version===2&&b.acknowledgments.every(x=>x.through>=2048);
 return b.revision+2<=(extended?4096:2048)&&after.length+1000000<=(extended?4194304:2097152)&&headroom(before,after,n)===true;
 }
 if(!["quest","trade"].includes(p.actionKind))return false;
 const clearKind=p.actionKind==="quest"?"quest-pending-cleared":"trade-pending-cleared";
 const reserve=a.receipts[p.request.expectedRevision-1],w=JSON.parse(reserve.outcome);
 if(reserve.request.actorId!==p.request.actorId||route(reserve.request)!=="reserve"||w.kind!=="trade-pending"||w.version!==1||!same(w.pending,p))return false;
 const settled=a.receipts.find(e=>same(e.request,p.request));
 if(kind==="action")return !settled&&same(q,p.request)&&same(n,p)&&(p.actionKind==="quest"?["adventure-quest-accept","adventure-quest-complete","adventure-quest-abandon"].includes(o.kind):o.kind==="adventure-trade"&&o.pendingRevision===p.pendingRevision&&o.quoteId===p.quoteId);
 if(kind==="cancel")return !settled&&a.revision===p.request.expectedRevision&&n===null&&q.actorId===p.request.actorId&&q.evidence===JSON.stringify(p.request)&&o.kind===clearKind&&o.version===1&&o.reservationRevision===p.request.expectedRevision&&o.pendingRevision===p.pendingRevision&&o.attemptId===p.request.attemptId&&o.status==="denied"&&o.actionRevision===null&&o.atomicCancellation===true&&same(t,{...s,adventure:{...s.adventure,pendingTrade:null}});
 if(kind==="clear")return n===null&&q.actorId===p.request.actorId&&o.kind===clearKind&&o.reservationRevision===p.request.expectedRevision&&o.pendingRevision===p.pendingRevision&&o.attemptId===p.request.attemptId&&!!settled&&o.status==="committed"&&o.actionRevision===settled.revision&&same(t,{...s,adventure:{...s.adventure,pendingTrade:null}});
 return false;
 }catch{return false;}
 };
}
