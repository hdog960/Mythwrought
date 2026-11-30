// AU2: bounded durable simulation policy and actual ecology residency reconciliation.
// No durable AI clock, spawn/replenish schedule, frame loop or production owner admission.
import {restoreRoster,serializeRoster} from '../mobs/roster-persistence.mjs';
import {PopulationManager} from '../mobs/ecology.mjs';
const residency='mob:residency-checkpoint',motion='mob:motion-checkpoint',sources=new Set([residency,motion]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),nat=x=>Number.isSafeInteger(x)&&x>=0;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,100}$/.test(x);
const immutable=e=>Object.fromEntries(Object.entries(e).filter(([k])=>!['state','velocity'].includes(k)));
export function createCanonicalResidencyPlan({scope,owner,world,readResidency,verifyResidency}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||!['readRoster','replaceRoster','validateRoster','verifyContinuity','isCurrent'].every(k=>typeof owner?.[k]==='function')||!['revision','residentAt','volume','grounded'].every(k=>typeof world?.[k]==='function')||![readResidency,verifyResidency].every(f=>typeof f==='function'))throw Error('Missing residency owner');
 return(q,raw)=>{
  let restored;
  try{
   if(q?.source!==residency||!owner.isCurrent())return null;
   const bytes=owner.readRoster(raw),env=JSON.parse(bytes),before=JSON.parse(env.payload),event=readResidency(q,raw);
   if(!event||!['worldId','profileId','generation'].every(k=>event[k]===scope[k])||event.actorId!==q.actorId||event.sourceRevision!==q.sourceRevision||event.attemptId!==q.attemptId||event.mode!=='survival'||!id(event.frameId)||!nat(event.worldRevision)||event.worldRevision!==world.revision()||event.rosterChecksum!==env.checksum||!Array.isArray(event.observer)||event.observer.length!==3||!event.observer.every(Number.isFinite)||q.evidence!==JSON.stringify(event)||!owner.verifyContinuity(scope,bytes,raw)||verifyResidency(event,q,raw)!==true)return null;
   const original=JSON.stringify(event);
   // A single original half-second reconciliation, no regions, no spawn or
   // accumulated away clock. Owned/creative/encounter actors are preserved.
   restored=restoreRoster(bytes,world);
   const protectedIds=new Set([...restored.creativeSpawnIds,...(before.companions?.slots??[]).map(x=>x.id),...(before.tamed??[]).map(x=>x[0]),...before.engine.entities.filter(e=>e.important||e.encounter||e.juvenile).map(e=>e.id)]);
   const ecology=new PopulationManager(restored.engine,world,{seed:before.engine.seed,isProtected:m=>protectedIds.has(m.id)});
   const result=ecology.advance(.5,[...event.observer],[]);
   if(result.evaluated!==0||result.spawned!==null)return null;
   const successor=serializeRoster(restored),after=JSON.parse(JSON.parse(successor).payload);
   if(successor===bytes||!same({...before,engine:{...before.engine,entities:[]}},{...after,engine:{...after.engine,entities:[]}})||before.engine.entities.length!==after.engine.entities.length)return null;
   let changes=0;
   for(let i=0;i<before.engine.entities.length;i++){
    const a=before.engine.entities[i],b=after.engine.entities[i];
    if(!same(immutable(a),immutable(b)))return null;
    if(protectedIds.has(a.id)){if(!same(a,b))return null;continue;}
    if(same(a,b))continue;
    if(!((['idle','active'].includes(a.state)&&b.state==='dormant'&&b.velocity.every(x=>x===0))||(a.state==='dormant'&&b.state==='idle'&&same(a.velocity,b.velocity))))return null;
    changes++;
   }
   if(!changes||!owner.validateRoster(successor)||!owner.isCurrent()||world.revision()!==event.worldRevision||JSON.stringify(event)!==original||!same(readResidency(q,raw),event)||verifyResidency(event,q,raw)!==true||world.revision()!==event.worldRevision||!owner.isCurrent())return null;
   const next=owner.replaceRoster(raw,successor);
   if(next.length>65536||owner.readRoster(next)!==successor||owner.replaceRoster(next,bytes)!==raw)return null;
   return {claim:'mob:residency:'+event.frameId,state:next,outcome:JSON.stringify({kind:'ordinary-residency-checkpoint',changes,rosterBefore:env.checksum,rosterAfter:JSON.parse(successor).checksum})};
  }catch{return null;}finally{restored?.engine.dispose();}
 };
}
// Explicit creator/owner-selected policy, no assumed production values.
// Lifetime quota follows immutable lineage receipts, not a resettable clock.
export function composeSimulationCheckpointPorts({ports,world,readResidency,verifyResidency,policy}={}){
 if(!ports?.base?.scope||typeof ports.makeRosterOwner!=='function'||typeof ports.makeRosterRoutes!=='function'||!policy||!nat(policy.maxCheckpoints)||policy.maxCheckpoints<1||policy.maxCheckpoints>512||!nat(policy.minRevisionGap)||policy.minRevisionGap<1||policy.minRevisionGap>2048||!nat(policy.reserveReceipts)||policy.reserveReceipts<3||policy.reserveReceipts>=2048||!nat(policy.reserveBytes)||policy.reserveBytes<1000000||policy.reserveBytes>=2097152||![readResidency,verifyResidency].every(f=>typeof f==='function'))throw Error('Missing bounded simulation policy');
 const limits=Object.freeze({...policy});
 return {...ports,makeRosterRoutes(owner){
  const routes=ports.makeRosterRoutes(owner);
  if(!Array.isArray(routes)||routes.some(r=>r.source===residency))throw Error('Duplicate residency route');
  return [...routes,Object.freeze({source:residency,plan:createCanonicalResidencyPlan({scope:ports.base.scope,owner,world,readResidency,verifyResidency})})];
 },additionalCommitGuard(before,after,q){
  try{
   if(ports.additionalCommitGuard!==undefined&&ports.additionalCommitGuard(before,after,q)!==true)return false;
   if(!sources.has(q?.source))return true;
   const a=JSON.parse(before),b=JSON.parse(after),prior=a.receipts.filter(r=>sources.has(r.request.source));
   const extended=b.version===2&&b.acknowledgments.every(x=>x.through>=2048);
   return prior.length<limits.maxCheckpoints&&(!prior.length||b.revision-prior.at(-1).revision>=limits.minRevisionGap)&&b.revision+limits.reserveReceipts<=(extended?4096:2048)&&after.length+limits.reserveBytes<=(extended?4194304:2097152);
  }catch{return false;}
 }};
}
