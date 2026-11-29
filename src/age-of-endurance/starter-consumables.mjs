// Creator-transferred TC5 definitions (#539/#526). Candidate only; no acquisition or live registration.
const prefix='artifice:consumable:';
const make=(slug,name,description,food,water)=>Object.freeze({
 schemaVersion:1,id:prefix+slug,name,description,category:'food',rarity:'common',tier:0,stackMax:16,
 icon:'assets/age-of-artifice/tc/endurance-'+slug+'.svg',tags:Object.freeze(['starter',food?'food':'drink']),
 acquisition:Object.freeze({status:'pending-owner-mapping'}),authority:'candidate-only',
 effect:Object.freeze({version:1,kind:'item',sourceId:prefix+slug,revision:'endurance-starter-v1',units:1,food,water})
});
export const starterConsumables=Object.freeze([
 make('sealed-water-flask','Sealed Water Flask','A sealed portion of prepared drinking water.',0,25000),
 make('trail-ration','Trail Ration','A compact ordinary meal for a long journey.',25000,0)
]);
// For composition by an authorized host only. Never grants inventory or confirms availability.
export function starterDescriptor(id){return starterConsumables.find(x=>x.id===id)?.effect??null;}
