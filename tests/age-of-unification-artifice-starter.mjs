import {buildStarterCatalog} from '../src/age-of-artifice/starter-catalog.mjs';
import {catalog as rm} from '../src/age-of-artifice/rm/catalog.mjs';
import {catalog as wa} from '../src/age-of-artifice/wa/catalog.mjs';
import {catalog as tc} from '../src/age-of-artifice/tc/catalog.mjs';
import {recipes,craftPreview} from '../src/age-of-artifice/cp/craft.mjs';
import {lootTables,resolvePreview} from '../src/age-of-artifice/lr/loot.mjs';
let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}));};
const view=buildStarterCatalog(),ids=view.items.map(x=>x.id);eq(view.authority,'candidate-only');eq(ids.length,20);eq(view.recipeCoverage.length,8);eq(view.recipes.length,16);eq(view.lootTables.length,4);eq(Object.isFrozen(view.items[0]),true);
for(const row of view.recipeCoverage){
 const recipe=view.recipes.find(x=>x.id===row.recipeId);
 const stock=Object.fromEntries(recipe.ingredients.map(x=>[x.itemId,x.quantity])),capacity=Object.fromEntries(ids.map(x=>[x,64]));
 const state={revision:0,applied:[],stock,capacity},q={authority:'isolated-preview',expectedRevision:0,transactionId:'test',recipeId:recipe.id,stationRef:recipe.stationRef,elapsedTicks:recipe.durationTicks};
 const result=craftPreview(state,q,view.recipes,ids);eq(result.ok,true);eq(result.state.stock[row.itemId],1);eq(state.stock[row.itemId],undefined);
 for(const line of recipe.ingredients)eq(result.state.stock[line.itemId],0);
 eq(craftPreview(result.state,q,view.recipes,ids).ok,false);
 eq(craftPreview({...state,capacity:{...capacity,[row.itemId]:0}},q,view.recipes,ids).ok,false);
}
for(const t of view.lootTables){const event={authority:'isolated-preview',sourceRef:t.sourceRef,seed:'fixed',claimId:'claim'};const a=resolvePreview(t,event,ids,[t.sourceRef]);eq(a.ok,true);eq(JSON.stringify(a),JSON.stringify(resolvePreview(t,event,ids,[t.sourceRef])));eq(resolvePreview(t,event,ids,[]).ok,false);eq(resolvePreview(t,{...event,authority:'live'},ids,[t.sourceRef]).ok,false);}
for(const options of [{wa:[...wa,wa[0]]},{cp:recipes.filter(r=>r.id!==view.recipeCoverage[0].recipeId)},{lr:[...lootTables,lootTables[0]]},{rm:rm.filter(r=>r.id!=='artifice:material:flint-shard')}]){
 let denied=false;try{buildStarterCatalog(options)}catch{denied=true;}eq(denied,true);
}
console.log('AU3 starter catalog and recipe/reward consistency:',n);
