// AU2 durable reserve/action/clear controller over the existing GI2 aggregate.
// Exclusive owner supplies real authorization, request identity and guard-mounted transactions.
import {gameplayTransition} from './gameplay-transactions.mjs';
import {healthReservationEvidence,healthClearanceEvidence} from './health-reservation.mjs';
import {settleCanonicalHealth} from './health-commit-ack.mjs';
const deny=reason=>Object.freeze({status:'unresolved',reason,playEffect:false});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const healthOK=h=>h&&Number.isFinite(h.health)&&Number.isSafeInteger(h.healthMax)&&h.healthMax>0&&h.health>=0&&h.health<=h.healthMax&&typeof h.healthRevision==='string'&&Number.isSafeInteger(h.cooldownUntilMs);
export async function openReservedMobHealth({transactions,host,lease,makeRequest,makeBookkeeping,verifyMount}={}){
 if(typeof transactions?.snapshot!=='function'||typeof transactions.commit!=='function'||typeof host?.commitGuard!=='function'||![lease,makeRequest,makeBookkeeping,verifyMount].every(f=>typeof f==='function'))throw Error('Missing guarded owner ports');
 let retired=false,busy=false,projection=null,pending=null,unknownReserve=null,unknownClear=null;
 const current=()=>{if(retired)return false;try{if(lease()===true&&verifyMount()===true)return true;}catch{}retired=true;projection=null;return false;};
 const recover=(s,q)=>gameplayTransition(s.raw,{kind:'recover',request:q},host).result;
 async function read(){
  if(!current())return null;
  const s=await transactions.snapshot();if(!current()||!s?.ok)return null;
  const r=gameplayTransition(s.raw,{kind:'read'},host).result;
  if(!r.ok||r.revision!==s.revision)return null;
  const state=JSON.parse(r.state),h=state.health,p=state.healthPending??null;
  if(!healthOK(h))return null;
  if(p!==null){
   const envelope=healthReservationEvidence(p.kind,p.request),row=JSON.parse(s.raw).receipts[p.request.expectedRevision-1];
   if(!row||row.request.source!=='health:reserve'||row.request.actorId!==p.request.actorId||row.request.sourceRevision!==p.request.sourceRevision||row.request.evidence!==envelope||row.claim!=='health-reserve:'+row.request.expectedRevision||row.outcome!==JSON.stringify({version:1,kind:'health-reservation',pending:p})||!recover(s,row.request).ok)return null;
  }
  projection=Object.freeze({...h});pending=p===null?null:Object.freeze({...p,request:Object.freeze({...p.request})});
  return Object.freeze({raw:s.raw,revision:s.revision,health:projection,pending});
 }
 async function submit(q){try{return await transactions.commit(q);}catch{return null;}}
 function book(source,p,s){
  const evidence=source==='health:reserve'?healthReservationEvidence(p.kind,p.request):healthClearanceEvidence(p.request);
  const q=makeBookkeeping(Object.freeze({source,pending:p,revision:s.revision,evidence}));
  if(!q||q.source!==source||q.actorId!==p.request.actorId||q.sourceRevision!==p.request.sourceRevision||q.expectedRevision!==s.revision||q.evidence!==evidence)return null;
  return Object.freeze({...q});
 }
 async function verifyClear(p,s,q){
  if(!s||s.pending!==null)return false;
  const r=recover(s,q);
  return r.ok&&r.receipt.outcome===JSON.stringify({version:1,kind:'health-clearance',pending:p});
 }
 async function finish(s,{execute=false,cancel=false,fresh=false}={}){
  const p=s.pending;
  if(!p)return deny('no-pending');
  let ack=await settleCanonicalHealth({transactions,host,request:p.request,kind:p.kind,recoveryOnly:true});
  if(!current())return deny('lease');
  if(ack.status!=='committed'&&execute&&!cancel){
   ack=await settleCanonicalHealth({transactions,host,request:p.request,kind:p.kind});
  }
  if(!current())return deny('lease');
  if(ack.status!=='committed'&&!cancel)return deny('action-unresolved');
  const after=await read();if(!after||!same(after.pending,p))return deny('pending-changed');
  const clear=unknownClear?.request??book('health:clear',p,after);
  if(!clear||clear.expectedRevision!==after.revision||(unknownClear&&!same(unknownClear.pending,p)))return deny('clear-owner');
  unknownClear=Object.freeze({request:clear,pending:p,ack:ack.status==='committed'?ack:null});
  const reply=await submit(clear);
  const last=await read();if(!await verifyClear(p,last,clear))return deny('clear-unresolved');
  unknownClear=null;
  if(ack.status==='committed')return Object.freeze({...ack,health:last.health,revision:last.revision,playEffect:fresh&&ack.playEffect===true&&reply?.ok===true&&reply.replayed===false&&same(reply.receipt,recover(last,clear).receipt)&&last.health.healthRevision===ack.health.healthRevision});
  return Object.freeze({status:'cancelled',revision:last.revision,health:last.health,playEffect:false});
 }
 async function locked(fn){if(!current()||busy)return deny('lease-or-busy');busy=true;try{return await fn();}catch{return deny('unavailable');}finally{busy=false;}}
 async function reconcile(){
  const s=await read();if(!s)return null;
  if(unknownReserve){
   const r=recover(s,unknownReserve.request);
   if(r.ok){if(!same(s.pending,unknownReserve.pending))return null;unknownReserve=null;}
   else if(r.reason==='not-committed'&&s.revision>unknownReserve.request.expectedRevision&&s.pending===null)unknownReserve=null;
   else return null;
  }
  if(unknownClear){
   const u=unknownClear;
   if(s.pending===null){if(!await verifyClear(u.pending,s,u.request))return null;unknownClear=null;}
   else if(!same(s.pending,u.pending)||s.revision!==u.request.expectedRevision)return null;
  }
  return s;
 }
 const initial=await read();if(!initial)throw Error('Canonical guarded health unavailable');
 const start=(event,kind)=>locked(async()=>{
  const s=await reconcile();if(!s||s.pending||unknownClear)return deny('pending');
  const request=makeRequest(Object.freeze({...event}),kind,s,s.health);
  if(!request||request.source!=='health:event'||request.expectedRevision!==s.revision+1||request.sourceRevision!==s.health.healthRevision)return deny('owner-ineligible');
  const p=Object.freeze({version:1,kind,request:Object.freeze({...request})});
  const reserve=book('health:reserve',p,s);if(!reserve||!current())return deny('reserve-owner');
  unknownReserve=Object.freeze({request:reserve,pending:p});
  const reply=await submit(reserve),next=await reconcile();
  if(!next||!same(next.pending,p))return deny('reserve-unresolved');
  // Lost reserve reply can be recovered, but only a fresh acknowledged
  // reservation may automatically execute this frame's authorized event.
  if(reply?.ok!==true||reply.replayed!==false||!same(reply.receipt,recover(next,reserve).receipt))return deny('reserve-recovered');
  return finish(next,{execute:true,fresh:true});
 });
 return Object.freeze({isCurrent:current,project:()=>current()?projection:null,
  settleDamage:e=>start(e,'damage'),revive:()=>start({type:'revive'},'revive'),
  recover:()=>locked(async()=>{const u=unknownClear,s=await reconcile();if(!s)return deny('snapshot');if(u&&s.pending===null)return u.ack?Object.freeze({...u.ack,health:s.health,revision:s.revision,playEffect:false}):Object.freeze({status:'cancelled',revision:s.revision,playEffect:false});return finish(s);}),
  cancelPending:()=>locked(async()=>{const s=await reconcile();return s?finish(s,{cancel:true}):deny('snapshot');}),
  async refresh(){const r=await locked(async()=>!!await reconcile());return r===true;},
  get pending(){return busy||pending!==null||unknownReserve!==null||unknownClear!==null;},
  retire(){retired=true;projection=null;}
 });
}
