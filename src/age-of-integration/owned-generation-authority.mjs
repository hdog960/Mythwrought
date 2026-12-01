// S73: exact generation-only rebind. No clock, policy, roster or receipt reset.
import {restoreOwnedManagers} from './canonical-owned-mixed.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x));
const keys=['worldId','profileId','generation'];
export function rebindOwnedState(raw,from,to){
 try{
  if(!from||!to||from.worldId!==to.worldId||from.profileId!==to.profileId||from.generation===to.generation)return null;
  const s=JSON.parse(raw),a=s.simulationContinuity,b=s.ownedContinuity;
  if(s.healthPending!=null||s.adventure?.pendingTrade!=null||s.divinityPending!=null||s.attackPending!=null||!s.roster||!s.simulationPolicy||
     !Array.isArray(a)||!Array.isArray(b)||!Array.isArray(a[1])||!same(a[1],b[1])||!same(a[1].slice(0,3),keys.map(k=>from[k])))return null;
  a[1][2]=to.generation;b[1][2]=to.generation;
  const next=JSON.stringify(s);return next.length<=65536?next:null;
 }catch{return null;}
}
export function createOwnedGenerationAuthority({world,sourceCommit,species,isCurrent,verifyTerrain,verifyTopology,verifyMount,authorizeGeneration}={}){
 if(![isCurrent,verifyTerrain,verifyTopology,verifyMount,authorizeGeneration].every(f=>typeof f==='function'))throw Error('Missing generation authority');
 return facts=>{
  let old,next;
  try{
   const a=JSON.parse(facts.prior),b=JSON.parse(facts.next),s=JSON.parse(a.state),t=JSON.parse(b.state),from=facts.previousScope,to=facts.scope;
   if(isCurrent()!==true||a.scope!==JSON.stringify(keys.map(k=>from[k]))||b.scope!==JSON.stringify(keys.map(k=>to[k]))||
      a.revision!==facts.revision||b.revision!==a.revision||!same(a.receipts,b.receipts)||!same({...a,scope:b.scope,state:b.state},b)||
      rebindOwnedState(a.state,from,to)!==b.state||s.ownedContinuity[1][3]!==sourceCommit||s.ownedContinuity[1][5]!==world.revision())return false;
   const verify=()=>isCurrent()===true&&world.revision()===s.ownedContinuity[1][5]&&verifyTerrain(copy(facts))===true&&verifyTopology(copy(facts))===true&&authorizeGeneration(copy(facts))===true;
   if(!verify())return false;
   const restore=(scope,v)=>restoreOwnedManagers({scope,sourceCommit,world,roster:v.roster,simulation:v.simulationContinuity,entry:v.ownedContinuity,species,verifyCommitted:(sc,r,e,o)=>same(sc,scope)&&r===v.roster&&same(e,v.simulationContinuity)&&same(o,v.ownedContinuity)&&verify(),verifyMount});
   old=restore(from,s);next=restore(to,t);
   return same(old.engine.privateCheckpoint(),next.engine.privateCheckpoint())&&same(old.ecology.checkpoint(),next.ecology.checkpoint())&&same(old.behavior.checkpoint(),next.behavior.checkpoint())&&same(old.companions.privateCheckpoint(),next.companions.privateCheckpoint())&&same(old.animals.privateCheckpoint(),next.animals.privateCheckpoint())&&same(old.combat.privateCheckpoint(),next.combat.privateCheckpoint())&&verify();
  }catch{return false;}finally{old?.engine.dispose();next?.engine.dispose();}
 };
}
