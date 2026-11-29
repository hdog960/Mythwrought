// Focused new cross-owner balance/identity seam; not a host or settlement test.
// Inject exact owner exports. Prior Liquid 1..8 fixture evidence is reused, not rerun.
export function qualifyPreparedWaterMapping({A,S,L,H},assert){
 const p=A.preparedWaterPreparation, eq=(a,b)=>assert(a===b,'mismatch '+String(a)+' vs '+String(b));
 eq(p.version,1);eq(p.unitsPerPortion,2);eq(p.liquid,'water');
 eq(p.credit.item,L.PREPARED_WATER_ITEM);eq(p.credit.item,A.preparedWaterPortion.id);eq(p.credit.quantity,1);
 eq(A.starterRecipes.length,1);const r=A.starterRecipes.find(x=>x.id==='artifice:recipe:sealed-water-flask');
 assert(!!r,'flask exists');eq(r.ingredients.find(i=>i.itemId===p.credit.item).quantity,p.credit.quantity);
 eq(r.outputs[0].quantity,1);eq(S.starterDescriptor(r.outputs[0].itemId).water,25000);
 eq(p.vesselRef,null);eq(p.stationRef,null);eq(p.heatRef,null);
 eq(p.status,'pending-owner-mapping');eq(A.preparedWaterPortion.acquisition.sourceRef,null);
 eq(A.pendingTrailRation.authority,'design-only');eq(p.authority,'isolated-candidate');
 assert(Object.isFrozen(p)&&Object.isFrozen(p.credit)&&Object.isFrozen(p.requires),'immutable mapping');
 assert(p.requires.includes('verified-heat-completion')&&p.requires.includes('verified-vessel')&&p.requires.includes('canonical-atomic-settlement'),'required authority');
 const fire=H.civicAsset(177);eq(fire.key,'hearthstone-fireplace');eq(fire.engines.fire,false);
 // Construction fixture is not a heat source. No live station registration.
}
