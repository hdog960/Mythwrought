// AU2/AU6 opt-in exclusive canonical runtime; no automatic legacy mounting.
// All write authority is supplied by the actual world owner, never inferred.
import {openExclusiveGameplayWorld} from './exclusive-gameplay-world.mjs';
import {createCanonicalDurableStarterCombat} from './canonical-durable-starter-combat.mjs';
import {composeCanonicalRosterMotionPorts} from './canonical-roster-motion.mjs';
import {composeDurableSimulationPolicy} from './canonical-simulation-policy.mjs';
import {createCanonicalRosterRenderer} from './canonical-roster-renderer.mjs';
const sim=new Set(['mob:motion-checkpoint','mob:residency-checkpoint']);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),nat=x=>Number.isSafeInteger(x)&&x>=0;
const fail=reason=>Object.freeze({ok:false,reason});
// Explicit monotonic owner clock. The first accepted simulation receipt binds
// cadence for this lineage; historical receipts lacking a clock are not migrated.
export function fenceSimulationCadence({ports,minTickGap,verifyClock}={}){
 if(!ports?.base?.scope||!nat(minTickGap)||minTickGap<1||minTickGap>1000000||typeof verifyClock!=='function')throw Error('Missing simulation clock');
 const scope=Object.freeze({...ports.base.scope});
 const clock=r=>{const e=JSON.parse(r.evidence);return e.cadence;};
 const valid=c=>c&&Object.keys(c).length===2&&nat(c.tick)&&c.minTickGap===minTickGap;
 return {...ports,additionalCommitGuard(before,after,q){
  try{
   if(ports.additionalCommitGuard!==undefined&&ports.additionalCommitGuard(before,after,q)!==true)return false;
   if(!sim.has(q?.source))return true;
   const a=JSON.parse(before),b=JSON.parse(after),c=clock(q);
   if(!valid(c)||!equal(b.receipts.at(-1).request,q)||verifyClock(Object.freeze({...c}),scope,q,a.state)!==true)return false;
   let prev=null;
   for(const r of a.receipts){
    if(!sim.has(r.request.source))continue;
    const old=clock(r.request);
    if(!valid(old)||(prev!==null&&old.tick-prev<minTickGap))return false;
    prev=old.tick;
   }
   return prev===null||c.tick-prev>=minTickGap;
  }catch{return false;}
 }};
}
export async function openCanonicalRosterRuntime({locks,indexedDB,gl,ports,actorId,combat,attack,motion,residency,policy,authorizePolicy,minTickGap,verifyClock}={}){
 if(!combat?.world||!ports?.base?.scope||!attack||!motion||!residency||typeof ports.verifyAllWriters!=='function'||typeof ports.lease!=='function')throw Error('Missing runtime authority');
 const terrain=combat.world,scope=Object.freeze({...ports.base.scope});
 const capture=createCanonicalDurableStarterCombat({ports,actorId,combat,readInput:attack.readInput,verifyInput:attack.verifyInput,makeBookkeeping:attack.makeBookkeeping,authorizeReserve:attack.authorizeReserve,authorizeCancel:attack.authorizeCancel});
 const movement=composeCanonicalRosterMotionPorts({ports:capture.ports,world:terrain,readMotion:motion.read,verifyMotion:motion.verify});
 const configured=composeDurableSimulationPolicy({ports:movement,world:terrain,readResidency:residency.read,verifyResidency:residency.verify,policy,authorizePolicy});
 const guarded=fenceSimulationCadence({ports:configured,minTickGap,verifyClock});
 const world=await openExclusiveGameplayWorld({locks,indexedDB,ports:guarded});
 let renderer,closed=false,busy=false,witness=null,closing=null;
 const current=()=>!closed&&world.isCurrent()===true;
 function healthy(){try{return current()&&renderer?.isCurrent()===true;}catch{return false;}}
 function close(){
  if(closing)return closing;
  closed=true;witness=null;capture.retire();
  // Retire the exclusive host synchronously; always drain even if GPU cleanup fails.
  let draining;try{draining=world.close();}catch(error){draining=Promise.reject(error);}
  let cleanupFailed=false;
  try{renderer?.dispose();}catch{cleanupFailed=true;}
  closing=Promise.resolve(draining).then(()=>cleanupFailed?fail('renderer-dispose'):{ok:true},()=>fail('world-close'));
  return closing;
 }
 try{
  capture.attach(world);
  renderer=createCanonicalRosterRenderer({gl,world,terrain,scope,actorId,verifyRetiredWriters:s=>current()&&ports.verifyAllWriters(s)===true,verifyCommittedRevision:f=>current()&&equal(f,witness)});
 }catch(error){await close();throw error;}
 async function run(fn,{write=false}={}){
  if(busy)return fail('busy');
  if(!healthy()){await close();return fail('lease-or-renderer');}
  busy=true;witness=null;
  try{const result=await fn();return healthy()?result:fail(write?'commit-unresolved':'lease-or-renderer');}
  catch{if(write){await close();return fail('commit-unresolved');}return fail('unavailable');}finally{busy=false;if(!healthy())await close();}
 }
 const tx=world.transactions;
 async function refresh(){
  return run(async()=>{
   const s=await tx.snapshot();if(!s?.ok)return false;
   const roster=JSON.parse(JSON.parse(s.raw).state).roster;
   if(typeof roster!=='string')return false;
   witness=Object.freeze({scope,actorId,revision:s.revision,worldRevision:terrain.revision(),checksum:JSON.parse(roster).checksum});
   const ok=await renderer.refresh();
   if(!ok)witness=null;
   return ok;
  });
 }
 const admitted=new Set(['mob:adopt-legacy-roster','mob:simulation-policy',...sim,...ports.routes.map(r=>r.source).filter(s=>!s.startsWith('mob:')&&!s.startsWith('health:'))]);
 // No arbitrary mob writes, direct starter damage or private world handle.
 function commit(q){if(!admitted.has(q?.source)||q.actorId!==actorId)return Promise.resolve(fail('runtime-route'));const request=Object.freeze({...q});return run(()=>tx.commit(request),{write:true});}
 // Recovery is a receipt lookup only, never a retry or a reconstructed action.
 function recoverCommit(q){if(!admitted.has(q?.source)||q.actorId!==actorId)return Promise.resolve(fail('runtime-route'));const request=Object.freeze({...q});return run(()=>tx.recover(request));}
 return Object.freeze({
  initialize:()=>run(()=>tx.initialize()),
  activateLineage:decision=>run(()=>typeof tx.activateLineage==='function'?tx.activateLineage(decision):fail('lineage-unavailable')),
  commit,recoverCommit,attack:()=>run(()=>capture.attack()),recoverAttack:decision=>run(()=>capture.recover(decision)),
  refresh,render(camera){const blank={draws:0,actors:0,bytes:0};if(!healthy()){void close();return blank;}if(busy||!witness)return blank;try{return renderer.render(camera);}catch{void close();return blank;}},
  inspect:()=>run(()=>tx.snapshot()),stats:()=>renderer.stats(),isCurrent:healthy,close
 });
}
