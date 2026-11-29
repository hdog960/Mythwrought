function makeActionRecovery(){
 const token=x=>typeof x==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x),int=x=>Number.isSafeInteger(x)&&x>=0,keys=["actorId","source","sourceRevision","attemptId","expectedRevision","evidence"],scopeKeys=["worldId","profileId","generation","actorId"];
 const signature=q=>JSON.stringify(keys.map(k=>q[k]));
 const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const kinds=new Set(["offer","prayer","reward","join","leave"]);
 function valid(p,host){
  return p&&int(p.pendingRevision)&&p.scope&&scopeKeys.every(k=>token(p.scope[k])&&p.scope[k]===host.scope[k])&&p.request&&Object.keys(p.request).length===keys.length&&keys.every(k=>Object.hasOwn(p.request,k))&&p.request.source==="divinity"&&p.request.actorId===p.scope.actorId&&keys.slice(0,4).every(k=>token(p.request[k]))&&int(p.request.expectedRevision)&&typeof p.request.evidence==="string"&&p.request.evidence.length<=65536&&kinds.has(p.action)&&host.verifyPending(p)===true;
 }
 function inspect(pending,snapshot,host,transition){
  try{
   if(!valid(pending,host)||!snapshot?.ok||host.verifySnapshot(snapshot)!==true)return null;
   const original=JSON.stringify(pending),q=Object.freeze({...pending.request}),r=transition(snapshot.raw,{kind:"snapshot"},host.gi).result;
   if(!r.ok||r.revision!==snapshot.revision||r.raw!==snapshot.raw)return null;
   const result=transition(r.raw,{kind:"recover",request:q},host.gi).result;
   if(result.ok===true){
    const row=result.receipt,out=JSON.parse(row.outcome),expected=pending.action==="join"||pending.action==="leave"?"switch":pending.action;
    if(!row||signature(row.request)!==signature(q)||row.revision!==q.expectedRevision+1||!token(row.claim)||out.kind!==expected||host.verifyCommitted(pending,row,snapshot)!==true||JSON.stringify(pending)!==original)return null;
    return {status:"committed",pendingRevision:pending.pendingRevision,request:q,receipt:row};
   }
   // Missing receipt alone does NOT establish a terminal denial.
   if(result.reason==="not-committed"&&host.verifyFencedDenial(pending,snapshot)===true&&JSON.stringify(pending)===original)return {status:"denied",pendingRevision:pending.pendingRevision,request:q};
   return null;
  }catch{return null}
 }
 function controller(host,transition){
  let busy=false,uncertain=false;
  const unknown=()=>({ok:false,unknown:true});
  function blocked(){try{return busy||uncertain||host.readPending()!==null}catch{return true}}
  async function recoverInner(){
   const p=host.readPending();if(!p||!valid(p,host)){uncertain=true;return unknown()}
   const saved=JSON.stringify(p),snapshot=await host.readSnapshot(),proof=inspect(p,snapshot,host,transition);
   if(!proof||JSON.stringify(host.readPending())!==saved){uncertain=true;return unknown()}
   if(await host.clearPending(p,proof)!==true||host.readPending()!==null){uncertain=true;return unknown()}
   uncertain=false;return {ok:proof.status==="committed",terminal:true,status:proof.status};
  }
  async function submit(command){
   if(blocked()||!command||!kinds.has(command.kind))return unknown();
   busy=true;
   try{
    // Owner must reserve the exact canonical request durably and exclusively BEFORE sending it.
    const p=await host.reservePending(Object.freeze({...command}));
    if(!p||!valid(p,host)||p.action!==command.kind||host.verifyCommand(command,p)!==true||!exact(host.readPending(),p)){uncertain=true;return unknown()}
    uncertain=true;
    try{await host.submit(p.request)}catch{} // result is never trusted without retained proof
    return await recoverInner();
   }catch{uncertain=true;return unknown()}finally{busy=false}
  }
  async function recover(){
   if(busy)return unknown();busy=true;
   try{return await recoverInner()}catch{uncertain=true;return unknown()}finally{busy=false}
  }
  return {blocked,submit,recover};
 }
 return {inspect,controller};
}
export const religionActionRecovery=makeActionRecovery();
