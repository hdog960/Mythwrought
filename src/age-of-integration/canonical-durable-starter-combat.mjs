// AU2/AU6 fixed composition of original starter routes and durable GI2 reservation.
// The owner supplies actual input, terrain queries, migration and writer retirement.
import {gameplayTransition} from './gameplay-transactions.mjs';
import {createStarterCombatPorts} from './starter-combat-ports.mjs';
import {composeDurableAttackPorts,recoverDurableAttack,attackReservationEvidence} from './durable-attack-reservation.mjs';
const routes=['mob:starter-nonlethal-hit','mob:starter-lethal-hit'];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,100}$/.test(x);
const point=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const fail=reason=>Object.freeze({ok:false,reason});
export function createCanonicalDurableStarterCombat({ports,actorId,readInput,verifyInput,makeBookkeeping,authorizeReserve,authorizeCancel,combat}={}){
 if(!ports?.base?.scope||!Array.isArray(ports.routes)||ports.makeRosterOwner!==undefined||ports.makeRosterRoutes!==undefined||!id(actorId)||![ports.lease,ports.verifyAllWriters,readInput,verifyInput,makeBookkeeping,authorizeReserve,authorizeCancel].every(f=>typeof f==='function'))throw Error('Missing exclusive attack owner');
 const scope=Object.freeze({...ports.base.scope});
 let mount=null,channel=null,busy=false,retired=false;
 const current=()=>{if(retired)return false;try{if(ports.lease(scope)===true&&ports.verifyAllWriters(scope)===true)return true;}catch{}retired=true;channel=null;return false;};
 const active=()=>current()&&mount?.isCurrent()===true;
 const validInput=v=>v&&Object.keys(v).length===7&&['attemptId','hitId','sourceRevision'].every(k=>id(v[k]))&&point(v.eye)&&point(v.forward)&&Math.abs(Math.hypot(...v.forward)-1)<=1e-6&&Number.isSafeInteger(v.worldRevision)&&v.worldRevision>=0&&v.playerAlive===true;
 const verifyCurrent=()=>active()&&channel&&verifyInput(channel.input,scope)===true&&same(readInput(scope),channel.input)&&active();
 const match=q=>channel&&same(q,channel.request);
 const readAttack=q=>current()&&match(q)?JSON.parse(channel.request.evidence):null;
 const verifyAttack=(event,q,raw)=>{try{return match(q)&&same(event,JSON.parse(q.evidence))&&raw===channel.actionState&&verifyCurrent();}catch{return false;}};
 const starter=createStarterCombatPorts({...combat,readAttack,verifyAttack});
 const composed=composeDurableAttackPorts({ports:{...ports,...starter},authorizeReserve(q,p,raw){try{return verifyCurrent()&&same(q,channel.reservation)&&same(p.request,channel.request)&&raw===channel.prior&&authorizeReserve(q,p,raw)===true;}catch{return false;}},authorizeCancel:(q,p,raw)=>current()&&authorizeCancel(q,p,raw)===true});
 function attach(world){if(mount||!current()||!world?.isCurrent()||!same(world.host.scope,scope)||typeof world.host.plan!=='function')throw Error('Invalid attack mount');mount=world;return api;}
 async function snapshot(){
  if(!active())return null;
  const s=await mount.transactions.snapshot();if(!active()||!s?.ok)return null;
  const r=gameplayTransition(s.raw,{kind:'snapshot'},mount.host).result;
  return r.ok&&r.revision===s.revision&&r.raw===s.raw&&mount.host.readContext()?.actorId===actorId?JSON.parse(s.raw):null;
 }
 const book=f=>{const q=makeBookkeeping(Object.freeze({...f}));return q&&Object.keys(q).length===6&&id(q.attemptId)&&Object.keys(f).every(k=>q[k]===f[k])?Object.freeze({...q}):null;};
 const settle=cancel=>recoverDurableAttack({world:mount,actorId,cancel,makeClearRequest:book});
 async function attack(){
  if(busy||!active())return fail('lease-or-busy');busy=true;
  try{
   const a=await snapshot();if(!a)return fail('snapshot');const state=JSON.parse(a.state);
   if(state.attackPending!=null||state.healthPending!=null||state.adventure?.pendingTrade!=null||state.divinityPending!=null)return fail('pending');
   const v=readInput(scope);if(!validInput(v)||verifyInput(v,scope)!==true)return fail('input');
   const input=JSON.parse(JSON.stringify(v)),checksum=JSON.parse(state.roster).checksum;
   if(typeof checksum!=='string'||!checksum)return fail('roster');
   if(a.receipts.some(r=>routes.includes(r.request.source)&&(()=>{try{return JSON.parse(r.request.evidence).hitId===input.hitId}catch{return false}})()))return fail('hit-replayed');
   const evidence=JSON.stringify({...scope,actorId,attemptId:input.attemptId,sourceRevision:input.sourceRevision,mode:'survival',playerAlive:true,rosterChecksum:checksum,hitId:input.hitId,eye:input.eye,forward:input.forward,worldRevision:input.worldRevision});
   const admitted=[];
   for(const source of routes){
    const request=Object.freeze({actorId,source,sourceRevision:input.sourceRevision,attemptId:input.attemptId,expectedRevision:a.revision+1,evidence});
    const actionState=JSON.stringify({...state,attackPending:{version:1,request}});
    channel={input,request,actionState,prior:a.state};
    const plan=mount.host.plan(request,actionState);
    if(plan&&mount.host.validateState(plan.state)===true)admitted.push(channel);
   }
   if(admitted.length!==1)return fail('attack-denied');channel=admitted[0];
   const q=channel.request;
   channel.reservation=book({actorId,source:'mob:attack-reserve',sourceRevision:q.sourceRevision,expectedRevision:a.revision,evidence:attackReservationEvidence(q)});
   if(!channel.reservation||channel.reservation.attemptId===q.attemptId||!verifyCurrent())return fail('reserve-request');
   try{await mount.transactions.commit(channel.reservation)}catch{}
   const b=await snapshot();if(!b)return fail('reserve-unresolved');
   const proof=gameplayTransition(JSON.stringify(b),{kind:'recover',request:channel.reservation},mount.host).result;
   if(!proof.ok||b.revision!==q.expectedRevision||b.state!==channel.actionState||!verifyCurrent())return fail('reserve-unresolved');
   // Only the original fresh owner input may execute; a restart may recover or cancel, never reconstruct input.
   try{await mount.transactions.commit(q)}catch{}
   return await settle(false);
  }catch{return fail('unavailable');}finally{busy=false;channel=null;}
 }
 async function recover({cancel=false}={}){if(busy||!active())return fail('lease-or-busy');busy=true;try{return await settle(cancel===true);}finally{busy=false;}}
 const api=Object.freeze({ports:composed,attach,attack,recover,retire(){retired=true;channel=null;}});
 return api;
}
