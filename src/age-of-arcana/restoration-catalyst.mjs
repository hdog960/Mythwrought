// MA3 candidate descriptor: ownership transferred from TC6 under #541/#526/#521.
import {reviewLegacyRestoration} from './restoration-review.mjs';
export const MENDERS_SIGIL=Object.freeze({
 schemaVersion:1,id:'artifice:consumable:menders-sigil',name:"Mender's Sigil",
 description:'A single-use inscribed catalyst for a deliberate noncombat self-restoration.',
 category:'healing',rarity:'common',tier:0,stackMax:16,
 icon:'assets/age-of-arcana/consumables/menders-sigil.svg',
 tags:Object.freeze(['magic','restoration','catalyst','starter']),
 cost:Object.freeze({quantity:1,settlement:'only-on-positive-committed-effect'}),
 candidateEffect:Object.freeze({kind:'magical-restoration',target:'self',maxHealthPoints:20,noncombat:true,requiresLivingDeficit:true}),
 acquisition:Object.freeze({status:'pending-owner-mapping'}),
 authority:'candidate-only'
});
// Quote a bounded request using the already-qualified legacy observation only.
// The request cannot settle itself; ownership of actual health and inventory remains external.
export function reviewMendersSigil(readers){
 const observation=reviewLegacyRestoration(readers);
 if(observation.kind!=='restoration-deficit-review')return observation;
 return Object.freeze({...observation,reason:'acquisition-and-owner-settlement-unavailable',
  itemId:MENDERS_SIGIL.id,requestedUnits:MENDERS_SIGIL.cost.quantity,
  requestedHealthPoints:Math.min(observation.observedDeficit,MENDERS_SIGIL.candidateEffect.maxHealthPoints)});
}
