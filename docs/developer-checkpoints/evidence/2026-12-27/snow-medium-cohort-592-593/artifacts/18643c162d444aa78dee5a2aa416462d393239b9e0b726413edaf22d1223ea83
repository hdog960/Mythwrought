// AU2/AU6: read-only trusted attack selection from the committed roster.
// Preserve original live attack geometry and damage, no new player-facing controls.
import {restoreRoster} from '../mobs/roster-persistence.mjs';
const point=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,100}$/.test(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createStarterAttackProducer({scope,owner,world,readAttack,verifyAttack,verifyNatural,combatOptions,engineOptions}={}){
 if(!scope||!owner||!['readRoster','verifyContinuity','isCurrent'].every(k=>typeof owner[k]==='function')||!['lineOfSight','revision'].every(k=>typeof world?.[k]==='function')||![readAttack,verifyAttack,verifyNatural].every(f=>typeof f==='function'))throw Error('Missing attack owner');
 const identity=Object.freeze({...scope});
 function resolveHit(q,raw){
  let restored;
  try{
   if(!owner.isCurrent()||!['mob:starter-nonlethal-hit','mob:starter-lethal-hit'].includes(q?.source))return null;
   const bytes=owner.readRoster(raw),env=JSON.parse(bytes),event=readAttack(q);
   if(!event||!['worldId','profileId','generation'].every(k=>event[k]===identity[k])||event.actorId!==q.actorId||event.sourceRevision!==q.sourceRevision||event.attemptId!==q.attemptId||event.mode!=='survival'||event.playerAlive!==true||event.rosterChecksum!==env.checksum||!id(event.hitId)||!point(event.eye)||!point(event.forward)||Math.abs(Math.hypot(...event.forward)-1)>1e-6||!Number.isSafeInteger(event.worldRevision)||event.worldRevision!==world.revision()||!owner.verifyContinuity(identity,bytes,raw)||verifyAttack(event,q,raw)!==true)return null;
   const original=JSON.stringify(event);
   restored=restoreRoster(bytes,world,null,combatOptions,engineOptions);
   let best=null,bestDistance=2.6;
   for(const mob of restored.engine.all()){
    if(!['active','idle'].includes(mob.state))continue;
    const center=[mob.position[0],mob.position[1]+mob.species.body.height*.58,mob.position[2]],ray=center.map((x,i)=>x-event.eye[i]),distance=Math.hypot(...ray);
    if(distance>bestDistance||distance<.05)continue;
    const dot=ray.reduce((sum,x,i)=>sum+x*event.forward[i],0)/distance;
    if(dot<.965||!world.lineOfSight(event.eye,center))continue;
    best=mob;bestDistance=distance;
   }
   // Do not target a creature behind a nearer ineligible creature.
   if(!best||!['goblin','zombie','skeleton','giant-spider'].includes(best.species.id)||best.important||best.juvenile||best.encounter||restored.creativeSpawnIds.includes(best.id)||verifyNatural(best,event,raw)!==true)return null;
   const amount=best.species.classification==='hostile'?8:4;
   if((amount>=best.health)!==(q.source==='mob:starter-lethal-hit')||!owner.isCurrent()||world.revision()!==event.worldRevision||JSON.stringify(event)!==original||!same(readAttack(q),event)||verifyAttack(event,q,raw)!==true)return null;
   return Object.freeze({...identity,actorId:q.actorId,creditedActorId:q.actorId,sourceRevision:q.sourceRevision,mode:'survival',natural:true,rosterChecksum:env.checksum,hitId:event.hitId,mobId:best.id,healthBefore:best.health,amount,recoverable:false});
  }catch{return null;}finally{restored?.engine.dispose();}
 }
 return Object.freeze({resolveHit,verifyHit:(hit,q,raw)=>same(hit,resolveHit(q,raw))});
}
