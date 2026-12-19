function makePendingPlans(){
 const token=x=>typeof x==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x),int=x=>Number.isSafeInteger(x)&&x>=0;
 const exact=(o,ks)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
 const qkeys=["actorId","source","sourceRevision","attemptId","expectedRevision","evidence"],skeys=["worldId","profileId","generation","actorId"],pkeys=["scope","pendingRevision","action","request"];
 const actions=new Set(["offer","prayer","reward","join","leave"]);
 const signature=q=>JSON.stringify(qkeys.map(k=>q[k]));
 const copy=x=>JSON.parse(JSON.stringify(x));
 const validQ=q=>exact(q,qkeys)&&qkeys.slice(0,4).every(k=>token(q[k]))&&int(q.expectedRevision)&&typeof q.evidence==="string"&&q.evidence.length<=8192;
 const validPending=(p,host)=>exact(p,pkeys)&&exact(p.scope,skeys)&&skeys.every(k=>token(p.scope[k])&&p.scope[k]===host.scope[k])&&int(p.pendingRevision)&&p.pendingRevision>0&&actions.has(p.action)&&validQ(p.request)&&p.request.source==="divinity"&&p.request.actorId===p.scope.actorId&&p.request.expectedRevision===p.pendingRevision;
 const read=(raw,host)=>{if(typeof raw!=="string"||raw.length>65536||host.validateState(raw)!==true)throw Error("state");const a=JSON.parse(raw);if(!Object.hasOwn(a,"divinityPending")||(a.divinityPending!==null&&!validPending(a.divinityPending,host)))throw Error("pending");return a};
 const output=(a,claim,outcome,host)=>{const state=JSON.stringify(a);return token(claim)&&state.length<=65536&&host.validateState(state)===true?{claim,state,outcome:JSON.stringify(outcome)}:null};
 function reserve(q,raw,host){
  try{
   if(!validQ(q)||q.source!=="divinity-reserve"||q.actorId!==host.scope.actorId||q.expectedRevision>=4096)return null;
   const a=read(raw,host);if(a.divinityPending!==null)return null;
   const p=copy(host.resolveReservation(Object.freeze({...q}),raw));
   if(!validPending(p,host)||p.pendingRevision!==q.expectedRevision+1||host.verifyReservation(q,copy(p),raw)!==true||host.verifyHeadroom(q,raw,copy(p))!==true)return null;
   return output({...a,divinityPending:p},host.reservationClaim(q,copy(p)),{kind:"divinity-pending",pendingRevision:p.pendingRevision,attemptId:p.request.attemptId,envelopeVersion:1,pending:copy(p)},host);
  }catch{return null}
 }
 function execute(q,raw,host,settlement){
  try{
   const a=read(raw,host),p=a.divinityPending;
   if(!p||!validQ(q)||signature(q)!==signature(p.request)||host.verifyExecution(q,copy(p),raw)!==true)return null;
   const plan=settlement.plan(q,raw,host.settlementOwner);if(!plan)return null;
   const next=read(plan.state,host),out=JSON.parse(plan.outcome);
   if(JSON.stringify(next.divinityPending)!==JSON.stringify(p)||out.kind!==(p.action==="join"||p.action==="leave"?"switch":p.action)||host.verifyEffect(copy(p),copy(plan),raw)!==true)return null;
   return plan;
  }catch{return null}
 }
 function clear(q,raw,host,transition){
  try{
   if(!validQ(q)||q.source!=="divinity-clear"||q.actorId!==host.scope.actorId)return null;
   const a=read(raw,host),p=a.divinityPending;if(!p)return null;
   const snap=copy(host.resolveClearSnapshot(q,raw));
   if(!snap?.ok||host.verifySnapshot(copy(snap))!==true)return null;
   const checked=transition(snap.raw,{kind:"snapshot"},host.gi).result;
   if(!checked.ok||checked.revision!==q.expectedRevision||snap.revision!==checked.revision||checked.raw!==snap.raw||JSON.parse(checked.raw).state!==raw)return null;
   const result=transition(checked.raw,{kind:"recover",request:p.request},host.gi).result;
   let status;
   if(result.ok===true){
    const r=result.receipt,o=JSON.parse(r.outcome);
    if(signature(r.request)!==signature(p.request)||r.revision!==p.pendingRevision+1||o.kind!==(p.action==="join"||p.action==="leave"?"switch":p.action)||host.verifyCommitted(copy(p),copy(r),copy(snap))!==true)return null;
    status="committed";
   }else{
    // Clear itself advances canonical CAS, preventing any subsequent original commit.
    if(result.reason!=="not-committed"||q.expectedRevision<p.pendingRevision||host.authorizeCancellation(q,copy(p),copy(snap))!==true)return null;
    status="denied";
   }
   if(host.verifyClear(q,copy(p),status,copy(snap))!==true)return null;
   return output({...a,divinityPending:null},host.clearClaim(q,copy(p),status),{kind:"divinity-pending-cleared",pendingRevision:p.pendingRevision,attemptId:p.request.attemptId,status},host);
  }catch{return null}
 }
 return {reserve,execute,clear,validPending};
}
export const religionPendingPlans=makePendingPlans();
