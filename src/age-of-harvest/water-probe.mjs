// Original natural oasis diagnostic, not fishing permission or residency proof.
import {FourRegionWorld,isEnvironmentGenerator} from '../manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../pack2-world.mjs';
import {OASIS_WATER} from '../manual-biomes/environment-oasis.mjs';
import {worldKey} from '../voxel.mjs';
export function probeNaturalOasisWater(world,cell){
 if(!world||Object.getPrototypeOf(world)!==Pack2LiveWorld.prototype||
    !world.base||Object.getPrototypeOf(world.base)!==FourRegionWorld.prototype||
    !Array.isArray(cell)||cell.length!==3||!cell.every(Number.isSafeInteger)||cell[1]<2||cell[1]>13)return null;
 const base=world.base,profile=base.generationProfile;
 if(!profile||!isEnvironmentGenerator(profile.generator)||profile.seed!==base.seed||world.seed!==base.seed)return null;
 const key=worldKey(...cell);
 if(base.edits.has(key)||world.pack2Cells.has(key))return null;
 if(base.environmentWaterState(...cell)!==OASIS_WATER||world.getPack2State(...cell)!==OASIS_WATER||
    base.naturalAndLandmarkBlock(...cell)!==OASIS_WATER.id||world.get(...cell)!==OASIS_WATER.id)return null;
 return Object.freeze({kind:'natural-oasis-water-candidate',generator:profile.generator,seed:base.seed,
    cell:Object.freeze([...cell]),block:OASIS_WATER.id,eligibility:'unverified'});
}
