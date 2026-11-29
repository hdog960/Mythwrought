import {religionPendingPlans} from './pending-plans.mjs';
function makeCanonicalActionPort(plans){
 const copy=x=>JSON.parse(JSON.stringify(x)),token=x=>typeof x==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
 const keys=["actorId","source","sourceRevision","attemptId","expectedRevision","evidence"];
 const sig=q=>JSON.stringify(keys.map(k=>q[k]));
 const actions=new Set(["offer","prayer","reward","join","leave"]);
 const unknown=()=>({ok:false,unknown:true});
 function checked(snapshot,host,transition){
  if(!snapshot?.ok||host.verifySnapshot(copy(snapshot))!==true)return null;
  const r=transition(snapshot.raw,{kind:"snapshot"},host.gi).result;
  if(!r.ok||r.raw!==snapshot.raw||r.revision!==snapshot.revision)return null;
  const record=JSON.parse(r.raw),state=JSON.parse(record.state),pending=state.divinityPending;
  if(!Object.hasOwn(state,"divinityPending")||(pending!==null&&!plans.validPending(pending,host)))return null;
  return {snapshot:r,record,state,pending};
 }
 function retained(view,q){
  const row=view.record.receipts[q.expectedRevision];
  return row&&sig(row.request)===sig(q)&&row.revision===q.expectedRevision+1?row:null;
 }
 function reviewReservation(view,p,host){
  const row=view.record.receipts[p.pendingRevision-1];
  if(!row||row.request.source!=="divinity-reserve"||row.request.actorId!==p.scope.actorId||row.revision!==p.pendingRevision)return null;
  const o=JSON.parse(row.outcome);
  if(o.kind!=="divinity-pending"||o.pendingRevision!==p.pendingRevision||o.attemptId!==p.request.attemptId||(o.envelopeVersion!==undefined&&(o.envelopeVersion!==1||JSON.stringify(o.pending)!==JSON.stringify(p)))||!token(row.claim)||host.verifyReservationReceipt(copy(p),copy(row),copy(view.snapshot))!==true)return null;
  return row;
 }
 function reviewClear(view,p,q,host){
  const row=retained(view,q);if(!row||row.request.source!=="divinity-clear"||row.request.actorId!==p.scope.actorId||view.pending!==null)return null;
  const o=JSON.parse(row.outcome);
  if(o.kind!=="divinity-pending-cleared"||o.pendingRevision!==p.pendingRevision||o.attemptId!==p.request.attemptId||!["committed","denied"].includes(o.status)||!reviewReservation(view,p,host))return null;
  const original=retained(view,p.request);
  if(o.status==="committed"){
   if(!original||original.revision>=row.revision||JSON.parse(original.outcome).kind!==(p.action==="join"||p.action==="leave"?"switch":p.action)||host.verifyActionReceipt(copy(p),copy(original),copy(view.snapshot))!==true)return null;
  }else if(original||row.revision<=p.pendingRevision)return null;
  if(host.verifyClearReceipt(copy(p),copy(row),copy(view.snapshot))!==true)return null;
  return {ok:o.status==="committed",terminal:true,status:o.status,claim:row.claim};
 }
 function controller(host,transition){
  let busy=false,ready=false,pending=null,unresolved=null;
  function blocked(){return busy||!ready||pending!==null||unresolved!==null}
  async function read(){
   const v=checked(await host.readSnapshot(),host,transition);
   if(!v)throw Error("unverified snapshot");pending=v.pending;return v;
  }
  async function resolve(){
   let v=await read();
   if(unresolved?.clear&&v.pending===null){
    const proof=reviewClear(v,unresolved.pending,unresolved.clear,host);
    if(proof){unresolved=null;ready=true;return proof}return unknown();
   }
   if(!v.pending){
    // A known lost reservation may be terminally absent only with an owner fence.
    if(unresolved){if(host.verifyAbsentReservation(copy(unresolved),copy(v.snapshot))!==true)return unknown();unresolved=null}
    ready=true;return {ok:false,terminal:true,status:"idle"};
   }
   const p=copy(v.pending);
   if(!reviewReservation(v,p,host))return unknown();
   if(unresolved?.pending&&JSON.stringify(unresolved.pending)!==JSON.stringify(p))return unknown();
   const request=copy(await host.prepareClear(copy(p),copy(v.snapshot)));
   if(request.source!=="divinity-clear"||request.actorId!==p.scope.actorId||request.expectedRevision!==v.record.revision||host.verifyClearRequest(copy(request),copy(p),copy(v.snapshot))!==true)return unknown();
   unresolved={pending:p,clear:request};
   try{await host.commit(copy(request))}catch{}
   v=await read();
   const proof=reviewClear(v,p,request,host);
   if(proof){unresolved=null;ready=true;return proof}
   // If clear definitively did not commit and pending remains identical, future
   // recovery may obtain a fresh clear CAS, never a rewritten action request.
   return unknown();
  }
  async function recover(){
   if(busy)return unknown();busy=true;ready=false;
   try{return await resolve()}catch{return unknown()}finally{busy=false}
  }
  async function submit(command){
   if(blocked()||!command||!actions.has(command.kind))return unknown();
   busy=true;ready=false;
   try{
    const v=await read();if(v.pending)return unknown();
    const prepared=copy(await host.prepareReservation(copy(command),copy(v.snapshot))),q=prepared.request,p=prepared.pending;
    if(!plans.validPending(p,host)||q.source!=="divinity-reserve"||q.actorId!==p.scope.actorId||q.expectedRevision!==v.record.revision||p.pendingRevision!==q.expectedRevision+1||p.action!==command.kind||host.verifyCommand(copy(command),copy(prepared),copy(v.snapshot))!==true)return unknown();
    unresolved={reservation:copy(q),pending:copy(p)};
    try{await host.commit(copy(q))}catch{}
    const after=await read();
    if(JSON.stringify(after.pending)!==JSON.stringify(p)||!retained(after,q)||!reviewReservation(after,p,host))return unknown();
    // Never rebase the action. Reservation may have been followed by another writer.
    try{await host.commit(copy(p.request))}catch{}
    return await resolve();
   }catch{return unknown()}finally{busy=false}
  }
  return {blocked,submit,recover};
 }
 return {controller,checked,reviewReservation,reviewClear};
}
export const canonicalReligionActions=makeCanonicalActionPort(religionPendingPlans);
