// AU3/GI2: exact original Endurance recipes using the inherited CP reducer.
// A trusted host supplies the canonical inventory projection and actual preparation evidence.
import {craftPreview} from '../age-of-artifice/cp/craft.mjs';
import {approvedStarterRecipes} from '../age-of-endurance/approved-starter-recipes.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createReservedCraftPlan({scope,knownIds,readInventory,replaceInventory,resolveAttempt}={}){
 if(!scope||!['worldId','profileId','generation'].every(k=>id(scope[k]))||!Array.isArray(knownIds)||new Set(knownIds).size!==knownIds.length||![readInventory,replaceInventory,resolveAttempt].every(f=>typeof f==='function'))throw Error('Missing owner ports');
 const identity=Object.freeze({...scope}),known=Object.freeze([...knownIds]);
 return(q,raw)=>{
  try{
   const recipe=approvedStarterRecipes.find(x=>x.id===q.source);
   if(!recipe||![q.actorId,q.attemptId,q.sourceRevision].every(id)||typeof raw!=='string')return null;
   const before=readInventory(raw,q.actorId);
   if(!before||!Number.isSafeInteger(before.revision)||String(before.revision)!==q.sourceRevision)return null;
   const v=resolveAttempt(q,raw);
   if(!v||!['worldId','profileId','generation'].every(k=>v[k]===identity[k])||v.actorId!==q.actorId||v.attemptId!==q.attemptId||v.recipeId!==recipe.id||v.inventoryRevision!==before.revision||!id(v.claim)||!id(v.stationId)||!id(v.preparationId)||v.stationApproved!==true||v.preparationApproved!==true||v.ingredientsApproved!==true||v.acquisitionApproved!==true)return null;
   if(recipe.id==='artifice:recipe:sealed-water-flask'&&(v.potableProvenanceApproved!==true||v.foodSafeVesselApproved!==true))return null;
   // The original CP station is a preview identifier, never itself evidence of a real station.
   const preview=craftPreview(before,{authority:'isolated-preview',expectedRevision:before.revision,transactionId:q.attemptId,recipeId:recipe.id,stationRef:recipe.stationRef,elapsedTicks:v.elapsedTicks},approvedStarterRecipes,known);
   if(!preview.ok)return null;
   const next=replaceInventory(raw,q.actorId,preview.state);
   if(typeof next!=='string'||next===raw||!same(readInventory(next,q.actorId),preview.state)||replaceInventory(next,q.actorId,before)!==raw)return null;
   return {claim:v.claim,state:next,outcome:JSON.stringify({version:1,kind:'reserved-craft',recipeId:recipe.id,ingredients:recipe.ingredients,outputs:recipe.outputs,inventoryRevision:preview.state.revision,stationId:v.stationId,preparationId:v.preparationId})};
  }catch{return null;}
 };
}
