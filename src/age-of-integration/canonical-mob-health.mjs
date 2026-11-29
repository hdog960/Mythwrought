// AU2 single live-session projection of existing GI2 health. No storage key or ledger.
// Owner supplies actual lease and an event-to-request authorization, never a client receipt.
import {gameplayTransition} from './gameplay-transactions.mjs';
import {settleCanonicalHealth} from './health-commit-ack.mjs';
const deny=reason=>Object.freeze({status:'unresolved',reason,playEffect:false});
const healthValid=h=>h&&Number.isFinite(h.health)&&Number.isSafeInteger(h.healthMax)&&h.healthMax>0&&h.health>=0&&h.health<=h.healthMax&&typeof h.healthRevision==='string'&&Number.isSafeInteger(h.cooldownUntilMs)&&Number.isSafeInteger(h.lastActiveMs);
export async function openCanonicalMobHealth({transactions,host,lease,makeRequest}={}){
 if(typeof transactions?.snapshot!=='function'||typeof transactions.commit!=='function'||typeof lease!=='function'||typeof makeRequest!=='function')throw Error('Missing canonical health authority');
 let retired=false,projection=null,pending=null,busy=false;
 const current=()=>{if(retired)return false;try{if(lease()===true)return true;}catch{}retired=true;projection=null;return false;};
 async function read(){
  if(!current())return null;
  const snap=await transactions.snapshot();
  if(!current()||!snap?.ok)return null;
  const r=gameplayTransition(snap.raw,{kind:'read'},host).result;
  if(!r.ok||r.revision!==snap.revision)return null;
  const h=JSON.parse(r.state).health;
  if(!healthValid(h))return null;
  return {snapshot:snap,health:Object.freeze({...h})};
 }
 const initial=await read();
 if(!initial)throw Error('Canonical health unavailable');
 projection=initial.health;
 async function settle(event,kind,recoveryOnly=false){
  if(!current()||busy||(!recoveryOnly&&pending)|| (recoveryOnly&&!pending))return deny('lease-or-pending');
  busy=true;
  try{
   if(!recoveryOnly){
    const r=await read();
    if(!r)return deny('snapshot');
    projection=r.health;
    const q=makeRequest(Object.freeze({...event}),kind,r.snapshot,r.health);
    if(!q)return deny('owner-ineligible');
    if(!current()||q.sourceRevision!==r.health.healthRevision||q.expectedRevision!==r.snapshot.revision)return deny('stale-request');
    pending=Object.freeze({request:Object.freeze({...q}),kind});
   }
   if(!current())return deny('lease');
   const ack=await settleCanonicalHealth({transactions,host,...pending,recoveryOnly});
   if(!current())return deny('lease');
   if(ack.status==='committed'&&healthValid(ack.health)){
    projection=ack.health;pending=null;
    return ack;
   }
   // Unknown terminal result cannot release the request or submit another.
   // A later owner-fenced cancellation is not implemented here.
   return deny(ack.reason??'unknown');
  }catch{return deny('unavailable');}finally{busy=false;}
 }
 return Object.freeze({
  isCurrent:current,project:()=>current()?projection:null,
  settleDamage:event=>settle(event,'damage'),
  revive:()=>settle({type:'revive'},'revive'),
  recover:()=>settle(null,null,true),
  async refresh(){
   if(!current()||busy||pending)return false;
   busy=true;
   try{const r=await read();if(!r)return false;projection=r.health;return true;}catch{return false;}finally{busy=false;}
  },
  get pending(){return busy||pending!==null;},
  retire(){retired=true;projection=null;}
 });
}
