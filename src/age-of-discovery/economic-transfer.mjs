// AD5/AD7 finite owner-backed economic acquisition and sink proposals. No currency issuance, service catalog, wallet or settlement engine.
export function planEconomicTransfer(request,frame,verify){
 const fail=reason=>({ok:false,reason});
 try{
 const tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const nat=v=>Number.isSafeInteger(v)&&v>=0;
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>tok(a[k])&&a[k]===b[k]);
 const bytes=JSON.stringify([request,frame]);
 if(!same(request?.scope,frame?.scope)||!tok(request.attemptId)||!tok(frame.currencyRef)||request.currencyRef!==frame.currencyRef||!tok(frame.policyRevision)||request.policyRevision!==frame.policyRevision||!tok(frame.sourceRevision)||request.sourceRevision!==frame.sourceRevision||!tok(frame.sourceRef)||request.sourceRef!==frame.sourceRef||!tok(frame.fundRef)||request.fundRef!==frame.fundRef||frame.mode!=="survival"||frame.active!==true||frame.authorized!==true||!nat(frame.aggregateRevision)||request.expectedAggregateRevision!==frame.aggregateRevision||!nat(frame.playerBalance)||!nat(frame.fundBalance)||!nat(frame.units)||frame.units===0||request.expectedUnits!==frame.units||!["acquisition","sink"].includes(frame.kind)||frame.kind!==request.kind||frame.claimed!==false||!tok(frame.semanticId)||typeof verify!=="function"||verify(request,frame)!==true||JSON.stringify([request,frame])!==bytes)return fail("unverified-transfer");
 if(frame.kind==="acquisition"&&(!["quest","hunting","gathering","production","exploration","renewable-production"].includes(frame.activity)||frame.sourceCommitted!==true||frame.sourceReviewOnly!==false||!tok(frame.sourceReceiptId)))return fail("unverified-acquisition");
 if(frame.kind==="sink"&&(!tok(frame.serviceRef)||frame.accessible!==true||frame.confirmed!==true))return fail("unverified-sink");
 const d=frame.kind==="acquisition"?frame.units:-frame.units;
 const p=BigInt(frame.playerBalance)+BigInt(d),f=BigInt(frame.fundBalance)-BigInt(d);
 if(p<0n||f<0n||p>BigInt(Number.MAX_SAFE_INTEGER)||f>BigInt(Number.MAX_SAFE_INTEGER))return fail("capacity");
 return {ok:true,plan:{scope:{...frame.scope},attemptId:request.attemptId,expectedAggregateRevision:frame.aggregateRevision,policyRevision:frame.policyRevision,sourceRevision:frame.sourceRevision,sourceRef:frame.sourceRef,fundRef:frame.fundRef,currencyRef:frame.currencyRef,semanticId:frame.semanticId,kind:frame.kind,playerDelta:d,fundDelta:-d}};
 }catch{return fail("unavailable");}
}
