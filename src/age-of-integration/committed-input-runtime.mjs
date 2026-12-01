// Isolated production-facing owned renderer/controller; only committed bytes.
// The embedding owner must explicitly supply current world and retired-writer
// authority. No legacy fallback, new persistence, or automatic timer.
import {gameplayTransition} from './gameplay-transactions.mjs';
import {restoreOwnedManagers,OWNED_SOURCE,BATCH_SOURCE} from './canonical-owned-input.mjs';
import {MULTI_SOURCE,MIXED_SOURCE} from './mixed-group-transition.mjs';
import {readOwnedArchiveBudget} from './owned-mixed-batch-settlement.mjs';
import {createLiveMobRenderer} from '../mobs/live-render.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),empty=()=>({draws:0,actors:0,bytes:0}),fail=reason=>({ok:false,reason});
const point=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
export function createCommittedInputRuntime({world,terrain,gl,scope,sourceCommit,species,actorId,verifyRetiredWriters,verifyCommittedRevision,verifyMount,verifyRequest,verifyAttackInput}={}){
 if(!world?.host||!same(world.host.scope,scope)||typeof terrain?.revision!=='function'||!['snapshot','archiveStatus','commit','recover','commitCompanionFrame','recoverCompanionFrame'].every(k=>typeof world.transactions?.[k]==='function')||
    ![verifyRetiredWriters,verifyCommittedRevision,verifyMount,verifyRequest,verifyAttackInput].every(x=>typeof x==='function')||world.isCurrent()!==true||verifyRetiredWriters(scope)!==true)throw Error('Missing current owned runtime authority');
 const identity=Object.freeze({...scope}),renderer=createLiveMobRenderer(gl),tx=world.transactions;
 let closed=false,busy=false,staged=null,closing=null;
 const current=()=>{try{return !closed&&world.isCurrent()===true&&verifyRetiredWriters(identity)===true&&world.host.readContext()?.actorId===actorId&&!gl.isContextLost();}catch{return false;}};
 function close(){
  if(closing)return closing;closed=true;staged=null;let err=false,drain;
  try{drain=world.close();}catch(e){drain=Promise.reject(e);}
  try{renderer.dispose();}catch{err=true;}
  closing=Promise.resolve(drain).then(()=>err?fail('renderer-dispose'):{ok:true},()=>fail('world-close'));return closing;
 }
 const matches=f=>current()&&terrain.revision()===f.worldRevision&&verifyCommittedRevision(f)===true&&current()&&terrain.revision()===f.worldRevision;
 async function run(fn,write=false){
  if(busy)return fail('busy');
  if(!current()){await close();return fail('owner-lease');}
  busy=true;staged=null;
  try{const result=await fn();return current()?result:fail(write?'commit-unresolved':'owner-lease');}
  catch{if(write)await close();return fail(write?'commit-unresolved':'unavailable');}
  finally{busy=false;if(!current())await close();}
 }
 async function refresh(){return run(async()=>{
  const version=terrain.revision(),snapshot=await tx.snapshot();if(!snapshot?.ok||!current())return false;
  const checked=gameplayTransition(snapshot.raw,{kind:'snapshot'},world.host).result;
  if(!checked.ok||checked.raw!==snapshot.raw||checked.revision!==snapshot.revision)return false;
  const s=JSON.parse(JSON.parse(snapshot.raw).state),f=Object.freeze({scope:identity,actorId,revision:snapshot.revision,worldRevision:version,checksum:JSON.parse(s.roster).checksum});
  if(!matches(f)||s.ownedContinuity?.[1]?.[5]!==version)return false;
  const d=restoreOwnedManagers({scope:identity,sourceCommit,world:terrain,roster:s.roster,simulation:s.simulationContinuity,entry:s.ownedContinuity,species,
    verifyCommitted:(sc,r,e,o)=>matches(f)&&same(sc,identity)&&r===s.roster&&same(e,s.simulationContinuity)&&same(o,s.ownedContinuity),verifyMount});
  let entities;
  try{
   entities=d.engine.all().filter(m=>m.state!=='dormant'&&m.state!=='removed').map(m=>({...m,visual:d.behavior.state(m.id)}));
   for(const p of d.combat.projectiles){if(!point(p.position)||!point(p.velocity))return false;entities.push({...p,species:{id:p.visual},state:'active',juvenile:false,yaw:Math.atan2(p.velocity[0],p.velocity[2]),visual:'projectile'});}
  }finally{d.engine.dispose();}
  const after=await tx.snapshot();
  if(!after?.ok||after.raw!==snapshot.raw||after.revision!==snapshot.revision||!matches(f))return false;
  staged={facts:f,entities};return true;
 });}
 const attacks=['mob:starter-nonlethal-hit','mob:starter-lethal-hit'];
 const id=x=>typeof x==='string'&&/^[A-Za-z0-9:_-]{1,96}$/.test(x);
 async function attack(input){
  // Direct single atomic GI2 settlement, not the older multi-step reserved
  // attack protocol. A lost reply returns the exact request for recovery.
  let v;try{v=JSON.parse(JSON.stringify(input));}catch{return fail('input');}
  if(!v||Object.keys(v).length!==7||!['attemptId','hitId','sourceRevision'].every(k=>id(v[k]))||!point(v.eye)||!point(v.forward)||Math.abs(Math.hypot(...v.forward)-1)>1e-6||v.playerAlive!==true||!Number.isSafeInteger(v.worldRevision))return fail('input');
  return run(async()=>{
   const before=await tx.snapshot(),status=await tx.archiveStatus(),after=await tx.snapshot();
   if(!before?.ok||!after?.ok||before.raw!==after.raw)return fail('snapshot');
   const a=JSON.parse(before.raw),s=JSON.parse(a.state),b=readOwnedArchiveBudget(before,world.host,status);
   if(!b||b.pending||s.attackPending!=null||b.receiptHeadroom<1||b.byteHeadroom<1)return fail('budget-or-pending');
   if(s.health?.health<=0||s.health?.healthRevision!==v.sourceRevision||terrain.revision()!==v.worldRevision)return fail('input');
   const verify=()=>current()&&terrain.revision()===v.worldRevision&&verifyAttackInput(JSON.parse(JSON.stringify(v)),identity,before.raw)===true;
   if(!verify())return fail('authority');
   if(a.receipts.some(r=>attacks.includes(r.request.source)&&JSON.parse(r.request.evidence).hitId===v.hitId))return fail('hit-replayed');
   const evidence=JSON.stringify({...identity,actorId,attemptId:v.attemptId,sourceRevision:v.sourceRevision,mode:'survival',playerAlive:true,rosterChecksum:JSON.parse(s.roster).checksum,hitId:v.hitId,eye:v.eye,forward:v.forward,worldRevision:v.worldRevision});
   const admitted=[];
   for(const source of attacks){
    const q=Object.freeze({actorId,source,sourceRevision:v.sourceRevision,attemptId:v.attemptId,expectedRevision:a.revision,evidence});
    const p=world.host.plan(q,a.state);
    if(p&&world.host.validateState(p.state)===true)admitted.push(q);
   }
   if(admitted.length!==1)return fail('attack-denied');
   const request=admitted[0];
   if(verifyRequest(request,before.raw)!==true||!verify())return fail('authority');
   try{return {...await tx.commit(request),request};}catch{return {...fail('commit-unresolved'),request};}
  },true);
 }
 const allowed=q=>q?.actorId===actorId&&[OWNED_SOURCE,BATCH_SOURCE,MULTI_SOURCE,MIXED_SOURCE].includes(q.source);
 async function budget(){return run(async()=>{
  const s=await tx.snapshot(),status=await tx.archiveStatus(),after=await tx.snapshot();
  return s?.ok&&after?.ok&&s.raw===after.raw&&current()?readOwnedArchiveBudget(s,world.host,status):null;
 });}
 function submit(q,recoveryOnly=false){
  if(!allowed(q)&&!(recoveryOnly&&q?.actorId===actorId&&attacks.includes(q.source)))return Promise.resolve(fail('runtime-route'));
  const request=Object.freeze({...q});
  return run(async()=>{
   const recover=[MULTI_SOURCE,MIXED_SOURCE].includes(request.source)?tx.recoverCompanionFrame:tx.recover;
   const prior=await recover(request);
   if(prior.ok||prior.reason!=='not-committed'||recoveryOnly)return prior;
   const before=await tx.snapshot(),status=await tx.archiveStatus(),after=await tx.snapshot();
   if(!before?.ok||!after?.ok||before.raw!==after.raw||before.revision!==request.expectedRevision)return fail('stale-revision');
   const b=readOwnedArchiveBudget(before,world.host,status);
   if(!b?.canAttempt||(request.source===MULTI_SOURCE&&!b.canAttemptCompanionGroup)||(request.source===MIXED_SOURCE&&!b.canAttemptMixedGroup))return fail('budget-or-pending');
   if(verifyRequest(request,before.raw)!==true||!current())return fail('authority');
   try{return [MULTI_SOURCE,MIXED_SOURCE].includes(request.source)?await tx.commitCompanionFrame(request):await tx.commit(request);}
   catch{return fail('commit-unresolved');} // no automatic resubmit or effect
  },!recoveryOnly);
 }
 function render(camera){
  if(!current()){void close();return empty();}
  if(busy||!staged)return empty();
  if(!matches(staged.facts)){staged=null;return empty();}
  try{return renderer.render(staged.entities,camera);}catch{void close();return empty();}
 }
 return Object.freeze({refresh,budget,attack,commit:q=>submit(q),recover:q=>submit(q,true),render,stats:()=>renderer.stats(),isCurrent:current,close});
}
