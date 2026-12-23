import {pavingProtection} from '../../src/civilization/prestige-road-detour.mjs';

// The movement view may hide authenticated tree voxels, but cannot own a
// construction receipt. The private stock caller supplies its real owner world.
export function inspectActualTheaterPaving(view,ownerWorld,cells){
 const ownerNames=['manual14Layer','pack3Runtime','pack5Layer'];
 if(!view||!ownerWorld||view.seed!==ownerWorld.seed||view.base!==ownerWorld.base||
    ownerNames.some(k=>view[k]!==ownerWorld[k]||(ownerWorld[k]?.world!==undefined&&ownerWorld[k].world!==ownerWorld)))
  return {reason:'foreign-paving-owner'};
 for(const {at,prior} of cells){
  if(ownerWorld.get(...at)!==prior||view.get(...at)!==prior)
   return {reason:'unmounted-paving-floor',at};
  const protection=pavingProtection(ownerWorld,at);
  if(protection)return {reason:protection,at};
 }
 return null;
}
