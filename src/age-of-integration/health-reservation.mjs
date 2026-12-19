// AU2 health-only durable reservation in the existing GI2 aggregate.
// This opt-in host composition MUST be used by every writer under one owner lease.
// No new database, no receipt pruning, no external consumer registration.
const keys=['actorId','source','sourceRevision','attemptId','expectedRevision','evidence'];
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
const valid=q=>q&&Object.keys(q).length===keys.length&&keys.every(k=>Object.hasOwn(q,k))&&keys.slice(0,4).every(k=>id(q[k]))&&Number.isSafeInteger(q.expectedRevision)&&q.expectedRevision>=0&&typeof q.evidence==='string'&&q.evidence.length<=4096;
const signature=q=>JSON.stringify(keys.map(k=>q[k]));
const same=(a,b)=>valid(a)&&valid(b)&&signature(a)===signature(b);
const slot=s=>s.healthPending??null;
const pendingValid=p=>p&&p.version===1&&Object.keys(p).length===3&&['damage','revive'].includes(p.kind)&&valid(p.request)&&p.request.source==='health:event';
const names=Object.freeze({reserve:'health:reserve',action:'health:event',clear:'health:clear'});
export function createHealthReservationHost({plan,authorizeReserve,authorizeClear}={}){
 if(![plan,authorizeReserve,authorizeClear].every(f=>typeof f==='function'))throw Error('Missing health reservation owner');
 const route=(q,raw)=>{
  try{
   const s=JSON.parse(raw),p=slot(s);
   if(p!==null&&!pendingValid(p))return null;
   if(q.source===names.reserve){
    if(p!==null||s.health?.healthRevision!==q.sourceRevision)return null;
    const x=JSON.parse(q.evidence);
    if(!pendingValid(x)||x.request.actorId!==q.actorId||x.request.sourceRevision!==q.sourceRevision||x.request.expectedRevision!==q.expectedRevision+1||x.request.attemptId===q.attemptId)return null;
    if(authorizeReserve(Object.freeze({...q}),Object.freeze({...x,request:Object.freeze({...x.request})}),raw)!==true)return null;
    return {claim:'health-reserve:'+q.expectedRevision,state:JSON.stringify({...s,healthPending:x}),outcome:JSON.stringify({version:1,kind:'health-reservation',pending:x})};
   }
   if(q.source===names.clear){
    if(!p||q.actorId!==p.request.actorId||q.sourceRevision!==p.request.sourceRevision||q.evidence!==signature(p.request))return null;
    if(authorizeClear(Object.freeze({...q}),Object.freeze({...p,request:Object.freeze({...p.request})}),raw)!==true)return null;
    return {claim:'health-clear:'+q.expectedRevision,state:JSON.stringify({...s,healthPending:null}),outcome:JSON.stringify({version:1,kind:'health-clearance',pending:p})};
   }
   if(p&&!same(q,p.request))return null;
   if(!p&&q.source===names.action)return null;
   const result=plan(q,raw);
   if(!result)return null;
   const next=JSON.parse(result.state);
   if(JSON.stringify(slot(next))!==JSON.stringify(p))return null;
   if(p&&JSON.parse(result.outcome)?.kind!==p.kind)return null;
   return result;
  }catch{return null;}
 };
 // Exact GI2 raw snapshots, supplied only by its atomic transition.
 // Reserve conservative space for two further bounded receipts/state growth.
 // No unrelated commit or acknowledgement may consume that headroom.
 const guard=(before,after,q)=>{
  try{
   const a=JSON.parse(before),b=JSON.parse(after),s=JSON.parse(a.state),t=JSON.parse(b.state),p=slot(s),n=slot(t);
   if(p!==null&&!pendingValid(p)||n!==null&&!pendingValid(n))return false;
   if(!p&&!n)return q?.source!==names.reserve&&q?.source!==names.clear;
   if(!p&&n){
    if(q?.source!==names.reserve||b.revision!==a.revision+1)return false;
    const extended=b.version===2&&b.acknowledgments.every(x=>x.through>=2048);
    // 2 x (bounded evidence/outcome, JSON escaping worst case, state growth).
    const capacity=extended?4096:2048,bytes=extended?4194304:2097152;
    return b.revision+2<=capacity&&after.length+1000000<=bytes;
   }
   if(!q||b.revision!==a.revision+1)return false;
   const reservation=a.receipts[p.request.expectedRevision-1];
   if(!reservation||reservation.revision!==p.request.expectedRevision||
      reservation.request.source!==names.reserve||reservation.request.actorId!==p.request.actorId||
      reservation.request.sourceRevision!==p.request.sourceRevision||
      reservation.claim!=='health-reserve:'+reservation.request.expectedRevision||
      reservation.request.evidence!==JSON.stringify(p)||
      reservation.outcome!==JSON.stringify({version:1,kind:'health-reservation',pending:p}))return false;
   const row=a.receipts.find(e=>same(e.request,p.request));
   if(q.source===names.clear){
    if(n!==null||q.evidence!==signature(p.request))return false;
    // Either exact committed health action or atomic CAS cancellation at
    // original action revision. No late submit can cross the clear receipt.
    if(row){const o=JSON.parse(row.outcome);return o.kind===p.kind&&o.healthRevision==='health:'+row.revision;}
    return a.revision===p.request.expectedRevision;
   }
   return !row&&same(q,p.request)&&JSON.stringify(n)===JSON.stringify(p);
  }catch{return false;}
 };
 return Object.freeze({plan:route,commitGuard:guard});
}
export function healthReservationEvidence(kind,request){
 const p={version:1,kind,request:{...request}};
 if(!pendingValid(p))throw Error('Invalid health reservation');
 return JSON.stringify(p);
}
export function healthClearanceEvidence(request){if(!valid(request))throw Error('Invalid health request');return signature(request);}
