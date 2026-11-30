// AU2/AU6: owner-captured attack input for the existing exclusive roster routes.
// No engine.damage, sidecar write, client-supplied damage or alternate inventory.
import {gameplayTransition} from './gameplay-transactions.mjs';
const routes=['mob:starter-nonlethal-hit','mob:starter-lethal-hit'];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,100}$/.test(x);
const point=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const denied=reason=>Object.freeze({ok:false,reason});
export function createCanonicalAttackCapture({scope,actorId,lease,verifyRetiredWriters,readInput,verifyInput}={}){
 if(!scope||Object.keys(scope).length!==3||!['worldId','profileId','generation'].every(k=>id(scope[k]))||!id(actorId)||![lease,verifyRetiredWriters,readInput,verifyInput].every(f=>typeof f==='function'))throw Error('Missing attack owner');
 const identity=Object.freeze({...scope});
 let retired=false,busy=false,pending=null,mount=null,channel=null;
 const current=()=>{if(retired)return false;try{if(lease(identity)===true&&verifyRetiredWriters(identity)===true)return true;}catch{}retired=true;channel=null;return false;};
 const validInput=v=>v&&Object.keys(v).length===7&&['attemptId','hitId','sourceRevision'].every(k=>id(v[k]))&&point(v.eye)&&point(v.forward)&&Math.abs(Math.hypot(...v.forward)-1)<=1e-6&&nat(v.worldRevision)&&v.playerAlive===true;
 const matches=q=>channel&&routes.includes(q?.source)&&q.actorId===actorId&&q.attemptId===channel.event.attemptId&&q.sourceRevision===channel.event.sourceRevision&&q.expectedRevision===channel.revision&&q.evidence===channel.evidence;
 const readAttack=q=>current()&&matches(q)?JSON.parse(channel.evidence):null;
 const verifyAttack=(event,q,raw)=>{try{return current()&&matches(q)&&same(event,channel.event)&&raw===channel.state&&verifyInput(channel.input,identity)===true&&same(readInput(identity),channel.input)&&current();}catch{return false;}};
 function attach(world){
  if(mount||!current()||!world||!same(world.host?.scope,identity)||typeof world.isCurrent!=='function'||!world.isCurrent()||typeof world.transactions?.snapshot!=='function'||typeof world.transactions?.commit!=='function')throw Error('Invalid attack mount');
  mount=world;return controller;
 }
 const active=()=>current()&&mount?.isCurrent()===true;
 async function snapshot(){
  if(!active())return null;
  const s=await mount.transactions.snapshot();if(!active()||!s?.ok)return null;
  const checked=gameplayTransition(s.raw,{kind:'snapshot'},mount.host).result;
  return checked.ok&&checked.revision===s.revision&&checked.raw===s.raw&&mount.host.readContext()?.actorId===actorId?JSON.parse(s.raw):null;
 }
 async function reconcile(){
  if(!pending)return denied('no-pending');
  const snap=await snapshot();if(!snap)return denied('unresolved');
  const q=pending;
  const recovered=gameplayTransition(JSON.stringify(snap),{kind:'recover',request:q},mount.host).result;
  if(recovered.ok){pending=null;channel=null;return Object.freeze({ok:true,recovered:true,receipt:recovered.receipt});}
  if(recovered.reason==='not-committed'&&snap.revision>q.expectedRevision){pending=null;channel=null;return denied('terminal-uncommitted');}
  return denied('unresolved');
 }
 async function attack(){
  if(busy||pending||!active())return denied('lease-or-pending');
  busy=true;
  try{
   const snap=await snapshot();if(!snap)return denied('snapshot');
   const input=readInput(identity);
   if(!validInput(input)||verifyInput(input,identity)!==true)return denied('input');
   const captured=JSON.parse(JSON.stringify(input));
   const state=JSON.parse(snap.state),roster=JSON.parse(state.roster);
   if(typeof roster.checksum!=='string'||!roster.checksum)return denied('roster');
   // A hit identity cannot be reused across lethal and nonlethal routes.
   for(const r of snap.receipts)if(routes.includes(r.request.source)){
    try{if(JSON.parse(r.request.evidence)?.hitId===captured.hitId)return denied('hit-replayed');}catch{/* older receipts are still governed by their own semantic claim */}
   }
   const event={...identity,actorId,attemptId:captured.attemptId,sourceRevision:captured.sourceRevision,mode:'survival',playerAlive:true,rosterChecksum:roster.checksum,hitId:captured.hitId,eye:captured.eye,forward:captured.forward,worldRevision:captured.worldRevision};
   const evidence=JSON.stringify(event);
   channel={input:captured,event,evidence,state:snap.state,revision:snap.revision};
   const requests=routes.map(source=>Object.freeze({actorId,source,sourceRevision:event.sourceRevision,attemptId:event.attemptId,expectedRevision:snap.revision,evidence}));
   // The actual guarded route plans decide classification from the restored roster.
   // Preflight is pure GI2; never invoke the old attack API or apply draft bytes.
   const admitted=requests.filter(q=>{const t=gameplayTransition(JSON.stringify(snap),{kind:'commit',request:q},mount.host);return t.result.ok===true&&t.result.replayed===false&&typeof t.next==='string';});
   if(admitted.length!==1||!active()||!verifyAttack(event,admitted[0],snap.state))return denied('attack-denied');
   pending=admitted[0];
   try{await mount.transactions.commit(pending);}catch{/* outcome unknown; verify durable receipt */}
   return await reconcile();
  }catch{return denied('unavailable');}finally{busy=false;if(!pending)channel=null;}
 }
 async function recover(){if(busy||!active())return denied('lease-or-pending');busy=true;try{return await reconcile();}catch{return denied('unresolved');}finally{busy=false;}}
 const controller=Object.freeze({attach,attack,recover,readAttack,verifyAttack,isCurrent:current,hasPending:()=>pending!==null,retire(){retired=true;channel=null;}});
 return controller;
}
