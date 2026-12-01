// S77: Aetherwilds progression uses the existing exclusive GI2 owner.
// Original controller is injected from the exact transferred source; no new
// database, independent progression writer, or fabricated live pose.
import {gameplayTransition} from './gameplay-transactions.mjs';
export const AW_SOURCE='aetherwilds:progression';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x)),nat=x=>Number.isSafeInteger(x)&&x>=0;
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const point=v=>exact(v,['x','y','z'])&&Object.values(v).every(Number.isFinite)&&Math.abs(v.x)<2**30&&Math.abs(v.z)<2**30&&v.y>=-209&&v.y<=254;
const token=v=>typeof v==='string'&&v.length>0&&v.length<=512;
const progress=p=>exact(p,['revision','stageRevision','primary','open','returns','room','puzzle','frontierComplete'])&&nat(p.revision)&&nat(p.stageRevision)&&p.stageRevision>=1&&nat(p.room)&&p.room<=3&&Array.isArray(p.primary)&&p.primary.length<=3&&p.primary.every((x,i)=>x===i)&&p.room===p.primary.length&&Array.isArray(p.open)&&p.open.length<=8&&p.open.every(token)&&new Set(p.open).size===p.open.length&&Array.isArray(p.returns)&&p.returns.length<=4&&p.returns.every(token)&&new Set(p.returns).size===p.returns.length&&p.stageRevision===1+p.primary.length+p.open.length+p.returns.length&&typeof p.frontierComplete==='boolean'&&p.frontierComplete===(p.open.length===8&&p.returns.length===4)&&!!p.puzzle&&typeof p.puzzle==='object';
const fail=reason=>({ok:false,reason});
export function composeRestorableAetherwildsProgression({ports,actorId,siteId,identity,initialProgress,sourceCommit,readObservation,verifyCommand,verifyRestoreHistory}={}){
 if(!ports?.base||!Array.isArray(ports.routes)||ports.routes.some(r=>r.source===AW_SOURCE)||!exact(identity,['profileId','generationId','residencyId','terrainEpoch'])||!token(siteId)||identity.profileId!==ports.base.scope.profileId||identity.generationId!==ports.base.scope.generation||!token(identity.residencyId)||!nat(identity.terrainEpoch)||!progress(initialProgress)||initialProgress.stageRevision!==1||!token(sourceCommit)||![readObservation,verifyCommand,verifyRestoreHistory].every(f=>typeof f==='function'))throw Error('Invalid Aetherwilds owner');
 const scope=Object.freeze({...ports.base.scope}),id=Object.freeze({...identity}),initial=copy(initialProgress);
 let controller=null,submitted=false;
 const validateRow=r=>exact(r,['sourceCommit','siteId','identity','progress','lastRequestId','destination'])&&r.sourceCommit===sourceCommit&&r.siteId===siteId&&same(r.identity,id)&&progress(r.progress)&&r.progress.revision>=initial.revision&&r.progress.revision<=initial.revision+18&&r.progress.stageRevision<=16&&(r.lastRequestId===null?r.destination===null&&same(r.progress,initial):token(r.lastRequestId)&&point(r.destination));
 const validate=raw=>{try{return ports.base.validateState(raw)===true&&validateRow(JSON.parse(raw).aetherwildsProgression);}catch{return false;}};
 function plan(q,raw){
  try{
   if(q.source!==AW_SOURCE||q.actorId!==actorId||!validate(raw))return null;
   const s=JSON.parse(raw),r=s.aetherwildsProgression,c=JSON.parse(q.evidence);
   if(!exact(c,['type','id','identity','siteId','expectedRevision','expectedProgress','nextProgress','event','source','destination','requiresAtomicOwnerCommit'])||c.type!=='request-canonical-aetherwilds-progression'||!token(c.id)||c.siteId!==siteId||!same(c.identity,id)||c.expectedRevision!==q.expectedRevision||q.sourceRevision!==String(r.progress.revision)||!same(c.expectedProgress,r.progress)||!progress(c.nextProgress)||c.nextProgress.revision!==r.progress.revision+1||!point(c.source)||!point(c.destination)||c.requiresAtomicOwnerCommit!==true||!same(controller?.pending(),c))return null;
   const observe=()=>{const o=readObservation();return o&&o.dimension==='aetherwilds_v1'&&o.siteId===siteId&&same(o.identity,id)&&o.resident===true&&o.ownerActive===true&&same(o.player,c.source);};
   if(!observe()||verifyCommand(copy(c),q,raw)!==true||!observe()||!same(controller.pending(),c))return null;
   const next={...r,progress:c.nextProgress,lastRequestId:c.id,destination:c.destination};
   const state=JSON.stringify({...s,aetherwildsProgression:next});
   if(!validate(state)||state.length>65536)return null;
   return {claim:'aw:progress:'+r.progress.revision,state,outcome:JSON.stringify({kind:AW_SOURCE,siteId,sourceCommit,id:c.id,progress:c.nextProgress,destination:c.destination})};
  }catch{return null;}
 }
 const initialState=JSON.stringify({...JSON.parse(ports.base.initialState),aetherwildsProgression:{sourceCommit,siteId,identity:id,progress:initial,lastRequestId:null,destination:null}});
 const composed={...ports,base:{...ports.base,initialState,validateState:validate},routes:[...ports.routes,{source:AW_SOURCE,plan}],additionalCommitGuard:(before,after,q)=>{
  try{
   if(ports.additionalCommitGuard&&ports.additionalCommitGuard(before,after,q)!==true)return false;
   const a=JSON.parse(before),b=JSON.parse(after);
   if(q?.source!==AW_SOURCE)return same(JSON.parse(a.state).aetherwildsProgression,JSON.parse(b.state).aetherwildsProgression);
   const p=plan(q,a.state),last=b.receipts.at(-1);return !!p&&p.state===b.state&&p.claim===last.claim&&p.outcome===last.outcome&&same(last.request,q);
  }catch{return false;}
 }};
 function readSnapshot(snap,world){
  try{
   if(world.isCurrent()!==true||!same(world.host.scope,scope)||world.host.readContext()?.actorId!==actorId||!snap?.ok)return null;
   const checked=gameplayTransition(snap.raw,{kind:'snapshot'},world.host).result;
   if(!checked.ok||checked.raw!==snap.raw||checked.revision!==snap.revision)return null;
   const a=JSON.parse(snap.raw),r=JSON.parse(a.state).aetherwildsProgression;if(!validateRow(r))return null;
   const history=a.receipts.filter(e=>e.request.source===AW_SOURCE);let prior=initial,last=null,destination=null;
   if(history.length>18)return null;
   for(const row of history){
    const q=row.request,c=JSON.parse(q.evidence),out=JSON.parse(row.outcome);
    if(q.actorId!==actorId||q.sourceRevision!==String(prior.revision)||q.expectedRevision!==c.expectedRevision||row.revision!==q.expectedRevision+1||row.claim!=='aw:progress:'+prior.revision||c.type!=='request-canonical-aetherwilds-progression'||!token(c.id)||c.siteId!==siteId||!same(c.identity,id)||!same(c.expectedProgress,prior)||!progress(c.nextProgress)||c.nextProgress.revision!==prior.revision+1||c.requiresAtomicOwnerCommit!==true||!point(c.source)||!point(c.destination)||c.event?.expectedRevision!==prior.revision||c.event?.expectedStageRevision!==prior.stageRevision||out.kind!==AW_SOURCE||out.siteId!==siteId||out.sourceCommit!==sourceCommit||out.id!==c.id||!same(out.progress,c.nextProgress)||!same(out.destination,c.destination))return null;
    const next=c.nextProgress,kind=c.event.kind;
    if(kind==='puzzle'){if(prior.room!==1||next.stageRevision!==prior.stageRevision||!same({...prior,revision:next.revision,puzzle:next.puzzle},next)||next.puzzle.revision!==prior.puzzle.revision+1)return null;}
    else{
     const field=kind==='gate'?'primary':kind==='branch'?'open':kind==='return'?'returns':null;
     if(!field||next[field].length!==prior[field].length+1||!same(next[field].slice(0,-1),prior[field])||next.stageRevision!==prior.stageRevision+1||!same(next[field].at(-1),kind==='gate'?c.event.gate:c.event.branch)||!same({...prior,revision:next.revision,stageRevision:next.stageRevision,[field]:next[field],room:next.room,frontierComplete:next.frontierComplete},next))return null;
    }
    prior=next;last=c.id;destination=c.destination;
   }
   if(!same(prior,r.progress)||last!==r.lastRequestId||!same(destination,r.destination))return null;
   return {a,r,history};
  }catch{return null;}
 }
 // Only one controller binding for this owner adapter lifetime.
 function bind(c){if(controller||!c||!['prepare','pending','snapshot','settle','abort','inspect','close'].every(k=>typeof c[k]==='function'))return false;controller=c;return true;}
 async function submit(world,command,attemptId){
  if(submitted||!same(controller?.pending(),command)||!command||typeof attemptId!=='string'||!/^[A-Za-z0-9:._/-]{1,128}$/.test(attemptId))return fail('pending-or-input');
  submitted=true;
  let request;
  try{
   const snap=await world.transactions.snapshot(),v=readSnapshot(snap,world);
   if(!v||snap.revision!==command.expectedRevision||!same(v.r.progress,command.expectedProgress))return fail('stale-progression');
   request={actorId,source:AW_SOURCE,sourceRevision:String(v.r.progress.revision),attemptId,expectedRevision:snap.revision,evidence:JSON.stringify(command)};
   const result=await world.transactions.commit(request);return {...result,request};
  }catch{return {...fail('commit-unresolved'),request};}finally{submitted=false;}
 }
 // A receipt is exposed to the local staging controller only after an exact
 // validated canonical snapshot. Recovery is strictly read-only; never retries.
 async function recover(world,request){
  try{
   if(request?.actorId!==actorId||request.source!==AW_SOURCE)return fail('request');
   const first=await world.transactions.snapshot(),v=readSnapshot(first,world),c=JSON.parse(request.evidence);
   if(!v||c.siteId!==siteId||!same(c.identity,id)||request.sourceRevision!==String(c.expectedProgress.revision)||request.expectedRevision!==c.expectedRevision)return fail('unresolved');
   const r=await world.transactions.recover(request),after=await world.transactions.snapshot();
   if(!readSnapshot(after,world)||first.raw!==after.raw)return fail('unresolved');
   if(r.ok&&same(r.receipt.request,request)&&v.r.lastRequestId===c.id&&same(v.r.progress,c.nextProgress)&&same(v.r.destination,c.destination)&&first.revision===r.receipt.revision){
    return {ok:true,status:'committed',receipt:r.receipt,controllerReceipt:{id:c.id,durable:true,outcome:'committed',revision:first.revision},progress:copy(v.r.progress),destination:copy(v.r.destination)};
   }
   if(r.reason==='not-committed'&&first.revision===request.expectedRevision&&same(v.r.progress,c.expectedProgress)){
    return {ok:true,status:'not-committed',controllerReceipt:{id:c.id,durable:true,outcome:'not-committed',revision:first.revision}};
   }
   return fail('unresolved');
  }catch{return fail('unresolved');}
 }
 async function inspect(world){const s=await world.transactions.snapshot(),v=readSnapshot(s,world);return v?{revision:s.revision,record:copy(v.r)}:null;}
 async function restoreController(world,construct){
  if(controller||typeof construct!=='function')return null;
  let c;
  try{
   const snap=await world.transactions.snapshot(),v=readSnapshot(snap,world);
   if(!v||!v.history.length)return null;
   const ticket=Object.freeze({revision:snap.revision,lastRequestId:v.r.lastRequestId,progress:copy(v.r.progress)}),encoded=JSON.stringify(ticket);
   const verify=t=>world.isCurrent()===true&&JSON.stringify(t)===encoded&&verifyRestoreHistory(copy({scope,sourceCommit,siteId,identity:id,raw:snap.raw,history:v.history,record:v.r}))===true&&world.isCurrent()===true;
   if(!verify(ticket))return null;
   c=construct(ticket,verify);
   if(!c||!same(c.snapshot().revision,v.r.progress.revision)||c.snapshot().stageRevision!==v.r.progress.stageRevision)return null;
   const after=await world.transactions.snapshot();
   if(!readSnapshot(after,world)||snap.raw!==after.raw||!verify(ticket)||!bind(c)){c.close(c.snapshot());return null;}
   return c;
  }catch{c?.close(c.snapshot());return null;}
 }
 return Object.freeze({ports:composed,bind,submit,recover,inspect,restoreController});
}
