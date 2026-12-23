// SE2 transferred CP6/RM1 candidate definitions only. No live acquisition or station authority.
const deepFreeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))deepFreeze(v);Object.freeze(x);}return x;};
export const preparedWaterPortion=deepFreeze({
 schemaVersion:1,id:'artifice:material:prepared-water-portion',name:'Prepared Water Portion',
 description:'A measured portion of independently verified prepared drinking water; not raw world water.',
 category:'foundational',rarity:'common',tier:0,stackMax:16,
 icon:'assets/age-of-artifice/rm/endurance-prepared-water-portion.svg',
 tags:['water','preparation','starter'],properties:['requires-approved-potable-provenance'],
 acquisition:{status:'pending-owner-mapping',sourceRef:null,reason:'Finite preparation authorized; actual eligible source, heat, vessel, station and canonical settlement pending.'},
 intendedUses:['packaged-drink'],authority:'candidate-only'
});
// Survival-owned candidate balance: one portion = two finite simulation units.
// This is not a real-world volume, heat duration, station grant or Liquid mutation.
// Actual vessel and heat/station identities must be supplied by the responsible host.
export const preparedWaterPreparation=deepFreeze({
 version:1,policyId:'endurance-prepared-water-v1',liquid:'water',unitsPerPortion:2,
 credit:{item:preparedWaterPortion.id,quantity:1},
 vesselRef:null,stationRef:null,heatRef:null,authority:'isolated-candidate',
 status:'pending-owner-mapping',
 requires:['finite-eligible-source','verified-vessel','verified-heat-completion','verified-station','canonical-atomic-settlement']
});
const recipe=(slug,ingredients,durationTicks,conditions)=>deepFreeze({
 schemaVersion:1,id:'artifice:recipe:'+slug,stationRef:'artifice:candidate-station:handcraft',
 ingredients,outputs:[{itemId:'artifice:consumable:'+slug,quantity:1}],durationTicks,
 requirements:{status:'pending-owner-mapping',conditions},unlock:{kind:'candidate-starter'},authority:'isolated-candidate'
});
// Only the flask has an owner-defined preview recipe in this batch. Clay is a packaging precursor,
// never food or drink. Actual food-safe vessel preparation, potable supply and station remain pending.
export const starterRecipes=deepFreeze([
 recipe('sealed-water-flask',[
  {itemId:preparedWaterPortion.id,quantity:1},{itemId:'artifice:material:clay-lump',quantity:1}
 ],24,['verified prepared potable water supply','food-safe fired vessel preparation and seal','approved station and atomic settlement'])
]);
// Preserve the reserved ration design without admitting unapproved edible-source mapping into CP.
export const pendingTrailRation=deepFreeze({
 id:'artifice:recipe:trail-ration',outputId:'artifice:consumable:trail-ration',
 proposedIngredientId:'artifice:material:button-mushroom',proposedQuantity:2,
 ownerSource:'7e8bf41fe8e7dc17cd2a861f0ace689ee3c371d4',
 status:'pending-harvest-food-mapping',authority:'design-only',
 conditions:['Harvest owner confirms candidate food use','approved preparation and acquisition','approved station and atomic settlement']
});
