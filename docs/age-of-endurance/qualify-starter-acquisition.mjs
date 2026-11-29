export function qualifyStarterAcquisition({A,S,R,C,G},assert){
 const eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),'equal '+JSON.stringify(a)+' vs '+JSON.stringify(b));
 const combined=[...R.catalog,...G.harvestCatalog,A.preparedWaterPortion,...S.starterConsumables];
 const known=R.validateItemCatalog(combined);eq(known.length,15);eq(new Set(known).size,15);
 for(const row of [A.preparedWaterPortion,...S.starterConsumables]){assert(known.includes(row.id),'known id');eq(row.acquisition.status,'pending-owner-mapping');assert(Object.isFrozen(row),'frozen');}
 eq(S.starterDescriptor('artifice:consumable:trail-ration').food,25000);eq(S.starterDescriptor('artifice:consumable:sealed-water-flask').water,25000);
 const allRecipes=[...C.recipes,...A.starterRecipes];eq(new Set(allRecipes.map(x=>x.id)).size,5);
 const recipe=A.starterRecipes[0],water=A.preparedWaterPortion.id,clay='artifice:material:clay-lump',out='artifice:consumable:sealed-water-flask';
 const ids=[...new Set([...C.known,...known])],state={revision:0,applied:[],stock:{[water]:2,[clay]:2,[out]:0},capacity:{[water]:16,[clay]:64,[out]:16}};
 const q={authority:'isolated-preview',expectedRevision:0,transactionId:'se17-1',recipeId:recipe.id,stationRef:recipe.stationRef,elapsedTicks:recipe.durationTicks};
 const before=JSON.stringify(state),p=C.craftPreview(state,q,allRecipes,ids);eq(p.ok,true);eq(p.state.stock[water],1);eq(p.state.stock[clay],1);eq(p.state.stock[out],1);eq(p.state.revision,1);eq(p.state.applied,['se17-1']);eq(JSON.stringify(state),before);
 for(const patch of [{expectedRevision:1},{authority:'live'},{elapsedTicks:23},{stationRef:'wrong'},{recipeId:A.pendingTrailRation.id}]){const x=C.craftPreview(state,{...q,...patch},allRecipes,ids);eq(x.ok,false);eq(x.state,state);}
 for(const patch of [{stock:{...state.stock,[water]:0}},{stock:{...state.stock,[clay]:0}},{stock:{...state.stock,[out]:16}}]){const s={...state,...patch},x=C.craftPreview(s,q,allRecipes,ids);eq(x.ok,false);eq(x.state,s);}
 eq(C.craftPreview(p.state,{...q,expectedRevision:1},allRecipes,ids).ok,false);
 eq(C.craftPreview(state,q,allRecipes,ids.filter(x=>x!==water)).ok,false);
 assert(G.harvestCatalog.some(x=>x.id===A.pendingTrailRation.proposedIngredientId),'actual GH ID');
 eq(A.pendingTrailRation.status,'pending-harvest-food-mapping');eq(A.pendingTrailRation.authority,'design-only');
 eq(A.preparedWaterPortion.acquisition.sourceRef,null);eq(A.starterRecipes.length,1);
 let rejected=false;try{R.validateItemCatalog([...combined,S.starterConsumables[0]])}catch{rejected=true;}assert(rejected,'duplicate catalog rejected');
}
