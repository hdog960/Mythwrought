// AU2/AU6: one factory for the actual roster owner and both attack plans.
// Pass these ports to openExclusiveGameplayWorld; owner is constructed under its lock.
import {createCanonicalRosterOwner} from './canonical-roster-owner.mjs';
import {createStarterAttackProducer} from './starter-attack-producer.mjs';
import {createNonlethalStarterHitPlan} from './nonlethal-starter-hit.mjs';
import {createAtomicStarterDefeatPlan} from './atomic-starter-defeat.mjs';
export function createStarterCombatPorts({world,readLegacy,verifyLegacy,readAttack,verifyAttack,verifyNatural,readInventory,replaceInventory,combatOptions,engineOptions}={}){
 if(!world||![readLegacy,verifyLegacy,readAttack,verifyAttack,verifyNatural,readInventory,replaceInventory].every(f=>typeof f==='function'))throw Error('Missing starter combat authority');
 const owners=new WeakMap();
 return Object.freeze({
  makeRosterOwner({scope,lease,verifyAllWriters}){
   const owner=createCanonicalRosterOwner({scope,lease,verifyAllWriters,world,readLegacy,verifyLegacy,combatOptions,engineOptions});
   owners.set(owner,Object.freeze({...scope}));return owner;
  },
  makeRosterRoutes(owner){
   const scope=owners.get(owner);
   if(!scope||!owner.isCurrent())throw Error('Unrecognized roster owner');
   const producer=createStarterAttackProducer({scope,owner,world,readAttack,verifyAttack,verifyNatural,combatOptions,engineOptions});
   const nonlethal=createNonlethalStarterHitPlan({scope,owner,...producer});
   const lethal=createAtomicStarterDefeatPlan({scope,...owner,...producer,readInventory,replaceInventory});
   return Object.freeze([Object.freeze({source:'mob:starter-nonlethal-hit',plan:nonlethal}),Object.freeze({source:'mob:starter-lethal-hit',plan:lethal})]);
  }
 });
}
