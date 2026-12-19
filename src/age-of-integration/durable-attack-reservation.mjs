// AU2/AU6: one durable attack reservation in the existing GI2 aggregate.
// Owner must mount these ports for every writer. No automatic attack retry.
import {gameplayTransition} from './gameplay-transactions.mjs';
const reserve='mob:attack-reserve',clear='mob:attack-clear',attacks=['mob:starter-nonlethal-hit','mob:starter-lethal-hit'];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const token=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,100}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const keys=['actorId','source','sourceRevision','attemptId','expectedRevision','evidence'];
const valid=q=>q&&Object.keys(q).length===6&&keys.every(k=>Object.hasOwn(q,k))&&keys.slice(0,4).every(k=>token(q[k]))&&nat(q.expectedRevision)&&typeof q.evidence==='string'&&q.evidence.length<=4096;
const other=s=>[s.healthPending,s.adventure?.pendingTrade,s.divinityPending].some(x=>x!=null);
const slot=s=>s.attackPending??null;
function pending(p,scope){
 try{const q=p.request,e=JSON.parse(q.evidence);
 return Object.keys(p).length===2&&p.version===1&&valid(q)&&attacks.includes(q.source)&&['worldId','profileId','generation'].every(k=>e[k]===scope[k])&&e.actorId===q.actorId&&e.attemptId===q.attemptId&&e.sourceRevision===q.sourceRevision&&token(e.hitId)&&typeof e.rosterChecksum==='string'&&e.mode==='survival'&&e.playerAlive===true;}catch{return false;}
}
const outcome=(kind,p,status)=>JSON.stringify({version:1,kind,pending:p,...(status?{status}:{})});
const signature=q=>JSON.stringify(keys.map(k=>q[k]));
const equal=(a,b)=>valid(a)&&valid(b)&&signature(a)===signature(b);
export function composeDurableAttackPorts({ports,authorizeReserve,authorizeCancel}={}){
 if(!ports?.base?.scope||!Array.isArray(ports.routes)||![authorizeReserve,authorizeCancel].every(f=>typeof f==='function')||ports.routes.some(r=>[reserve,clear].includes(r.source)))throw Error('Missing durable attack owner');
 const scope=Object.freeze({...ports.base.scope});
 const validState=raw=>{try{const s=JSON.parse(raw),p=slot(s);return ports.base.validateState(raw)===true&&(!p||pending(p,scope)&&!other(s));}catch{return false;}};
 const reserveRoute={source:reserve,plan(q,raw){try{const s=JSON.parse(raw),p=JSON.parse(q.evidence),r=p.request;
  if(slot(s)||other(s)||!pending(p,scope)||r.actorId!==q.actorId||r.sourceRevision!==q.sourceRevision||r.attemptId===q.attemptId||r.expectedRevision!==q.expectedRevision+1||JSON.parse(s.roster).checksum!==JSON.parse(r.evidence).rosterChecksum||authorizeReserve(q,p,raw)!==true)return null;
  return {claim:'mob:attack-reserve:'+q.expectedRevision,state:JSON.stringify({...s,attackPending:p}),outcome:outcome('attack-reserved',p)};
 }catch{return null;}}};
 const clearRoute={source:clear,plan(q,raw){try{const s=JSON.parse(raw),p=slot(s),e=JSON.parse(q.evidence);if(!p||!pending(p,scope)||q.actorId!==p.request.actorId||q.sourceRevision!==p.request.sourceRevision||e.signature!==signature(p.request)||!['committed','cancelled'].includes(e.status))return null;
  if(e.status==='cancelled'&&authorizeCancel(q,p,raw)!==true)return null;
  return {claim:'mob:attack-clear:'+q.expectedRevision,state:JSON.stringify({...s,attackPending:null}),outcome:outcome('attack-cleared',p,e.status)};
 }catch{return null;}}};
 const guard=(before,after,q)=>{
 try{
  if(ports.additionalCommitGuard!==undefined&&ports.additionalCommitGuard(before,after,q)!==true)return false;
  const a=JSON.parse(before),b=JSON.parse(after),s=JSON.parse(a.state),t=JSON.parse(b.state),p=slot(s),n=slot(t),src=q?.source;
  if(!p&&!n)return ![reserve,clear,...attacks].includes(src);
  if((p&&!pending(p,scope))||(n&&!pending(n,scope))||other(s)||other(t)||!q||b.revision!==a.revision+1)return false;
  const row=b.receipts.at(-1);
  if(!p&&n){
   const ext=b.version===2&&b.acknowledgments.every(x=>x.through>=2048);
   const hit=JSON.parse(n.request.evidence).hitId;
   if(a.receipts.some(x=>attacks.includes(x.request.source)&&(()=>{try{return JSON.parse(x.request.evidence).hitId===hit}catch{return false}})()))return false;
   return src===reserve&&n.request.expectedRevision===b.revision&&n.request.actorId===q.actorId&&n.request.sourceRevision===q.sourceRevision&&n.request.attemptId!==q.attemptId&&q.evidence===JSON.stringify(n)&&same(t,{...s,attackPending:n})&&row.claim==='mob:attack-reserve:'+q.expectedRevision&&row.outcome===outcome('attack-reserved',n)&&b.revision+2<=(ext?4096:2048)&&after.length+1000000<=(ext?4194304:2097152)&&authorizeReserve(q,n,a.state)===true;
  }
  const prior=a.receipts[p.request.expectedRevision-1];
  if(!prior||prior.request.source!==reserve||prior.request.actorId!==p.request.actorId||prior.request.sourceRevision!==p.request.sourceRevision||prior.request.evidence!==JSON.stringify(p)||prior.claim!=='mob:attack-reserve:'+prior.request.expectedRevision||prior.outcome!==outcome('attack-reserved',p))return false;
  const result=a.receipts.find(x=>equal(x.request,p.request));
  const kind=p.request.source===attacks[0]?'starter-mob-hit':'starter-mob-defeat';
  if(src===clear){
   const e=JSON.parse(q.evidence);if(n!==null||q.actorId!==p.request.actorId||q.sourceRevision!==p.request.sourceRevision||e.signature!==signature(p.request)||!same(t,{...s,attackPending:null})||row.claim!=='mob:attack-clear:'+q.expectedRevision||row.outcome!==outcome('attack-cleared',p,e.status))return false;
   return result?e.status==='committed'&&result.revision===p.request.expectedRevision+1&&JSON.parse(result.outcome).kind===kind:e.status==='cancelled'&&a.revision===p.request.expectedRevision&&authorizeCancel(q,p,a.state)===true;
  }
  return !result&&equal(q,p.request)&&same(n,p)&&JSON.parse(row.outcome).kind===kind;
 }catch{return false;}
 };
 return {...ports,base:{...ports.base,validateState:validState,canInitialize:()=>{try{return !slot(JSON.parse(ports.base.initialState))&&ports.base.canInitialize()===true}catch{return false}}},routes:[...ports.routes,reserveRoute,clearRoute],additionalCommitGuard:guard};
}
// Restart recovery only. No reconstruction of a physical input, no resubmission.
// Cancellation is a separate owner-authorized CAS clear and fences late actions.
export async function recoverDurableAttack({world,actorId,makeClearRequest,cancel=false}={}){
 const fail=reason=>({ok:false,reason});
 try{
  if(!world?.isCurrent()||typeof makeClearRequest!=='function')return fail('owner');
  const read=async()=>{const s=await world.transactions.snapshot();if(!world.isCurrent()||!s?.ok)return null;const c=gameplayTransition(s.raw,{kind:'snapshot'},world.host).result;return c.ok&&c.revision===s.revision&&c.raw===s.raw?JSON.parse(s.raw):null};
  const a=await read(),p=a&&slot(JSON.parse(a.state));if(!p||!pending(p,world.host.scope)||p.request.actorId!==actorId)return fail('no-pending');
  const result=gameplayTransition(JSON.stringify(a),{kind:'recover',request:p.request},world.host).result;
  if(!result.ok&&(!cancel||result.reason!=='not-committed'||a.revision!==p.request.expectedRevision))return fail('unresolved');
  const status=result.ok?'committed':'cancelled',evidence=JSON.stringify({signature:signature(p.request),status});
  const facts=Object.freeze({actorId,source:clear,sourceRevision:p.request.sourceRevision,expectedRevision:a.revision,evidence});
  const q=makeClearRequest(facts);if(!valid(q)||Object.keys(facts).some(k=>q[k]!==facts[k]))return fail('clear-request');
  try{await world.transactions.commit(q)}catch{}
  const b=await read();if(!b||slot(JSON.parse(b.state)))return fail('unresolved');
  const proof=gameplayTransition(JSON.stringify(b),{kind:'recover',request:q},world.host).result;
  if(!proof.ok||proof.receipt.outcome!==outcome('attack-cleared',p,status))return fail('unresolved');
  return Object.freeze({ok:true,status,receipt:result.ok?result.receipt:null,clearReceipt:proof.receipt});
 }catch{return fail('unavailable');}
}
export function attackReservationEvidence(request){return JSON.stringify({version:1,request});}

// The caller supplies an already validated GI2 receipt history. Project the
// confirmed damage outcomes for Path of Mastery without issuing experience.
export function readSettledStarterDamage(receipts, scope, actorId) {
 const damage = [], confirmedHits = new Set();
 try {
  for (const receipt of receipts) {
   const q = receipt.request;
   if (q.source !== clear) continue;
   const { pending: attack, status } = JSON.parse(receipt.outcome);
   if (!attack || !pending(attack, scope) || !['committed', 'cancelled'].includes(status)) return null;
   const request = attack.request;
   if (q.actorId !== actorId || request.actorId !== actorId || q.sourceRevision !== request.sourceRevision ||
       q.evidence !== JSON.stringify({ signature: signature(request), status }) ||
       receipt.claim !== 'mob:attack-clear:' + q.expectedRevision ||
       receipt.outcome !== outcome('attack-cleared', attack, status)) return null;
   const held = receipts[request.expectedRevision - 1];
   if (held?.request.source !== reserve || held.request.actorId !== actorId ||
       held.request.sourceRevision !== request.sourceRevision || held.request.evidence !== JSON.stringify(attack) ||
       held.claim !== 'mob:attack-reserve:' + held.request.expectedRevision ||
       held.outcome !== outcome('attack-reserved', attack)) return null;
   if (status === 'cancelled') {
    if (q.expectedRevision !== request.expectedRevision) return null;
    continue;
   }
   const applied = receipts[request.expectedRevision];
   if (!applied || q.expectedRevision !== applied.revision || !equal(applied.request, request)) return null;
   const { rosterChecksum, hitId } = JSON.parse(request.evidence);
   const hit = JSON.parse(applied.outcome);
   const permanentDefeat = request.source === attacks[1];
   const targetId = permanentDefeat ? hit.deathId : hit.mobId;
   if (!token(targetId) || confirmedHits.has(hitId) || hit.actorId !== actorId || hit.rosterBefore !== rosterChecksum ||
       !Number.isFinite(hit.healthBefore) || !Number.isFinite(hit.healthAfter) ||
       hit.healthAfter < 0 || hit.healthBefore <= hit.healthAfter ||
       (hit.healthAfter === 0) !== permanentDefeat ||
       hit.kind !== (permanentDefeat ? 'starter-mob-defeat' : 'starter-mob-hit') ||
       applied.claim !== (permanentDefeat ? 'loot:' + targetId : 'mob:hit:' + hitId)) return null;
   confirmedHits.add(hitId);
   damage.push(Object.freeze({ actorId, targetId, hitId, healthRevision: applied.revision,
      appliedDamage: hit.healthBefore - hit.healthAfter, permanentDefeat }));
  }
  return Object.freeze(damage);
 } catch { return null; }
}
