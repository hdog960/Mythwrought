// AU3/SE2: candidate food-use approval #539 comment7256991389; original reservation #521.
import {pendingTrailRation,starterRecipes} from './starter-acquisition.mjs';
import {findHarvestItem} from '../age-of-harvest/item-catalog.mjs';
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const ingredient=findHarvestItem(pendingTrailRation.proposedIngredientId);
if(!ingredient||ingredient.id!=='artifice:material:button-mushroom'||pendingTrailRation.ownerSource!=='7e8bf41fe8e7dc17cd2a861f0ace689ee3c371d4')throw Error('Reserved Harvest ingredient mismatch');
// Provisional 24 simulation ticks; exact original proposed quantity. No raw edible or live source grant.
export const trailRationRecipe=freeze({schemaVersion:1,id:pendingTrailRation.id,stationRef:'artifice:candidate-station:handcraft',ingredients:[{itemId:ingredient.id,quantity:pendingTrailRation.proposedQuantity}],outputs:[{itemId:pendingTrailRation.outputId,quantity:1}],durationTicks:24,requirements:{status:'pending-owner-mapping',conditions:['verified exact Harvest item acquisition','owner-approved food preparation','approved station and atomic settlement']},unlock:{kind:'candidate-starter'},authority:'isolated-candidate'});
export const approvedStarterRecipes=freeze([...starterRecipes,trailRationRecipe]);
