// AU2/AU6: atomic lethal starter damage + original loot in ONE GI2 aggregate.
// Existing roster bytes are projected by the canonical owner, never written to localStorage here.
import {saveFingerprint} from '../persistence.mjs';
import {createStarterLootPlan} from './starter-loot-settlement.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sources=new Set(['zombie','skeleton','giant-spider','goblin']);
export function createAtomicStarterDefeatPlan({scope,readRoster,replaceRoster,validateRoster,readInventory,replaceInventory,resolveHit,verifyHit,verifyContinuity}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||![readRoster,replaceRoster,validateRoster,readInventory,replaceInventory,resolveHit,verifyHit,verifyContinuity].every(f=>typeof f==='function'))throw Error('Missing canonical defeat owner');
 const identity=Object.freeze({...scope});
 return(q,raw)=>{
  try{
   if(q?.source!=='mob:starter-lethal-hit'||![q.actorId,q.attemptId,q.sourceRevision].every(id)||typeof raw!=='string')return null;
   const bytes=readRoster(raw),env=JSON.parse(bytes),state=JSON.parse(env.payload),engine=state.engine;
   if(env.schema!==1||env.checksum!==saveFingerprint(env.payload)||validateRoster(bytes)!==true||!Array.isArray(engine.entities)||!Number.isSafeInteger(engine.seed)||engine.seed!==(engine.seed|0)||!Number.isSafeInteger(engine.next)||engine.next<1||verifyContinuity(identity,bytes,raw)!==true)return null;
   const hit=resolveHit(q,raw);
   if(!hit||!['worldId','profileId','generation'].every(k=>hit[k]===identity[k])||hit.actorId!==q.actorId||hit.creditedActorId!==q.actorId||hit.sourceRevision!==q.sourceRevision||hit.mode!=='survival'||hit.natural!==true||hit.rosterChecksum!==env.checksum||!id(hit.mobId)||!Number.isFinite(hit.amount)||hit.amount<=0||verifyHit(Object.freeze({...hit}),q,raw)!==true)return null;
   const target=engine.entities.find(x=>x.id===hit.mobId),prefix='mob-'+(engine.seed>>>0).toString(36)+'-',serial=Number.parseInt(hit.mobId.slice(prefix.length),36);
   if(!target||!hit.mobId.startsWith(prefix)||!Number.isSafeInteger(serial)||serial<1||serial>engine.next||prefix+serial.toString(36)!==hit.mobId||!sources.has(target.species)||!['active','idle'].includes(target.state)||target.important!==false||target.juvenile!==false||target.encounter===true||!Number.isFinite(target.health)||target.health<=0||target.health!==hit.healthBefore||hit.amount<target.health||hit.recoverable!==false||state.creativeSpawnIds?.includes(target.id)||state.companions?.slots?.some(x=>x.id===target.id)||state.tamed?.some(x=>x[0]===target.id))return null;
   // Match the existing ordinary terminal damage rule: remove a non-important,
   // non-encounter, non-recoverable actor. Keep the monotonic spawn counter.
   const after={...state,engine:{...engine,entities:engine.entities.filter(x=>x.id!==target.id)}};
   const payload=JSON.stringify(after),nextRoster=JSON.stringify({...env,payload,checksum:saveFingerprint(payload)});
   if(validateRoster(nextRoster)!==true)return null;
   const beforeInventory=readInventory(raw,q.actorId);
   if(!beforeInventory)return null;
   // Loot derives only from this verified hit and pre-hit roster; no separately trusted death supplied by a caller.
   const death={...identity,actorId:q.actorId,creditedActorId:q.actorId,sourceRevision:q.sourceRevision,deathId:target.id,seed:'seed-'+(engine.seed>>>0).toString(36),mode:'survival',natural:true,defeated:true,speciesId:target.species,inventoryRevision:beforeInventory.revision};
   const loot=createStarterLootPlan({scope:identity,readInventory,replaceInventory,resolveDeath:()=>death,verifyDeath:v=>same(v,death)});
   const plan=loot({...q,source:'artifice:loot:mob-death'},raw);
   if(!plan||readRoster(plan.state)!==bytes)return null;
   const next=replaceRoster(plan.state,nextRoster);
   if(typeof next!=='string'||readRoster(next)!==nextRoster||replaceRoster(next,bytes)!==plan.state||!same(readInventory(next,q.actorId),readInventory(plan.state,q.actorId)))return null;
   return {claim:plan.claim,state:next,outcome:JSON.stringify({...JSON.parse(plan.outcome),kind:'starter-mob-defeat',actorId:q.actorId,healthBefore:target.health,healthAfter:0,rosterBefore:env.checksum,rosterAfter:saveFingerprint(payload)})};
  }catch{return null;}
 };
}
