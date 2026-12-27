// AU2/AU6: owner-verified nonlethal hit in the same canonical roster; never grants loot.
import {saveFingerprint} from '../persistence.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,100}$/.test(x);
export function createNonlethalStarterHitPlan({scope,owner,resolveHit,verifyHit}={}){
 if(!scope||!owner||!['readRoster','replaceRoster','validateRoster','verifyContinuity'].every(k=>typeof owner[k]==='function')||typeof resolveHit!=='function'||typeof verifyHit!=='function')throw Error('Missing hit owner');
 const identity=Object.freeze({...scope});
 return(q,raw)=>{
  try{
   if(q?.source!=='mob:starter-nonlethal-hit'||!id(q.actorId)||!id(q.attemptId))return null;
   const bytes=owner.readRoster(raw);
   if(!owner.validateRoster(bytes)||!owner.verifyContinuity(identity,bytes,raw))return null;
   const env=JSON.parse(bytes),state=JSON.parse(env.payload),hit=resolveHit(q,raw);
   if(!hit||!['worldId','profileId','generation'].every(k=>hit[k]===identity[k])||hit.actorId!==q.actorId||hit.creditedActorId!==q.actorId||hit.sourceRevision!==q.sourceRevision||hit.mode!=='survival'||hit.natural!==true||hit.rosterChecksum!==env.checksum||!id(hit.hitId)||verifyHit(Object.freeze({...hit}),q,raw)!==true)return null;
   const target=state.engine.entities.find(e=>e.id===hit.mobId);
   if(!target||!['goblin','zombie','skeleton','giant-spider'].includes(target.species)||!['active','idle'].includes(target.state)||target.important!==false||target.juvenile!==false||target.encounter===true||state.creativeSpawnIds?.includes(target.id)||state.companions?.slots?.some(x=>x.id===target.id)||state.tamed?.some(x=>x[0]===target.id)||!Number.isFinite(hit.amount)||hit.amount<=0||!Number.isFinite(target.health)||target.health!==hit.healthBefore||hit.amount>=target.health)return null;
   const health=target.health-hit.amount;
   const payload=JSON.stringify({...state,engine:{...state.engine,entities:state.engine.entities.map(e=>e.id===target.id?{...e,health}:e)}}),nextRoster=JSON.stringify({...env,payload,checksum:saveFingerprint(payload)});
   if(!owner.validateRoster(nextRoster))return null;
   const next=owner.replaceRoster(raw,nextRoster);
   if(owner.readRoster(next)!==nextRoster||owner.replaceRoster(next,bytes)!==raw)return null;
   return {claim:'mob:hit:'+hit.hitId,state:next,outcome:JSON.stringify({kind:'starter-mob-hit',mobId:target.id,actorId:q.actorId,healthBefore:target.health,healthAfter:health,rosterBefore:env.checksum,rosterAfter:saveFingerprint(payload)})};
  }catch{return null;}
 };
}
