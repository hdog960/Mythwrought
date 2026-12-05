// AU2: await the existing GI2 authority; no second health ledger.
// Recovery projects current canonical health without replaying old combat effects.
import {gameplayTransition} from './gameplay-transactions.mjs';
const deny=reason=>Object.freeze({status:'unresolved',reason,playEffect:false});
export async function settleCanonicalHealth({transactions,host,request,kind,recoveryOnly=false}={}){
 if(!['damage','revive'].includes(kind)||typeof transactions?.snapshot!=='function'||(!recoveryOnly&&typeof transactions.commit!=='function')||!request)return deny('ports');
 const q=Object.freeze({...request});
 let reply;
 if(!recoveryOnly){try{reply=await transactions.commit(q);}catch{/* Unknown result: recover the exact attempt, never submit a new one. */}}
 try{
  const snapshot=await transactions.snapshot();
  if(!snapshot?.ok)return deny('snapshot');
  const committed=gameplayTransition(snapshot.raw,{kind:'recover',request:q},host).result;
  const current=gameplayTransition(snapshot.raw,{kind:'read'},host).result;
  if(!current.ok||current.revision!==snapshot.revision)return deny('snapshot');
  if(!committed.ok)return deny(committed.reason);
  const receipt=committed.receipt,o=JSON.parse(receipt.outcome),h=JSON.parse(current.state).health;
  if(o.version!==1||o.kind!==kind||o.healthRevision!=='health:'+receipt.revision||
     ![o.healthBefore,o.healthAfter,o.healthMax].every(Number.isFinite)||o.healthMax<1||
     o.healthBefore<0||o.healthBefore>o.healthMax||o.healthAfter<0||o.healthAfter>o.healthMax||
     o.down!==(o.healthAfter===0)||
     (kind==='damage'?o.healthBefore<=o.healthAfter:o.healthBefore!==0||o.healthAfter!==o.healthMax)||
     !h||!Number.isFinite(h.health)||!Number.isFinite(h.healthMax)||h.health<0||h.health>h.healthMax||
     typeof h.healthRevision!=='string')return deny('health-receipt');
  const playEffect=!recoveryOnly&&reply?.ok===true&&reply.replayed===false&&JSON.stringify(reply.receipt)===JSON.stringify(receipt)&&
     h.healthRevision===o.healthRevision&&h.health===o.healthAfter&&h.healthMax===o.healthMax&&h.cooldownUntilMs===o.cooldownUntilMs;
  return Object.freeze({status:'committed',playEffect,revision:current.revision,
    health:Object.freeze({...h}),outcome:Object.freeze({...o}),receiptRevision:receipt.revision});
 }catch{return deny('unverified');}
}
