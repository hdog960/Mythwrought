import {FourRegionWorld,isEnvironmentGenerator} from '../../../manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../../../pack2-world.mjs';
import {OASIS_WATER} from '../../../manual-biomes/environment-oasis.mjs';
import {worldKey} from '../../../voxel.mjs';
import {createFishingWaterObservation} from './fishing-observation.mjs';

// Same natural-source checks as Gathering's original-engine diagnostic, now
// behind the liquid-owner observation. This is not a host mount. No world scan.
export function createOriginalOasisFishing({world,readAuthority}={}){
  if(!world||Object.getPrototypeOf(world)!==Pack2LiveWorld.prototype||
     !world.base||Object.getPrototypeOf(world.base)!==FourRegionWorld.prototype||
     typeof readAuthority!=='function')throw new TypeError('Original world and authoritative host read required');
  const base=world.base;
  function readNatural(cell){
    const [x,y,z]=cell;
    if(world.base!==base||y<2||y>13)return null;
    const profile=base.generationProfile;
    if(!profile||!isEnvironmentGenerator(profile.generator)||profile.seed!==base.seed||world.seed!==base.seed)return null;
    const key=worldKey(x,y,z);
    if(base.edits.has(key)||world.pack2Cells.has(key))return null;
    if(base.environmentWaterState(x,y,z)!==OASIS_WATER||world.getPack2State(x,y,z)!==OASIS_WATER||
       base.naturalAndLandmarkBlock(x,y,z)!==OASIS_WATER.id||world.get(x,y,z)!==OASIS_WATER.id)return null;
    return {natural:true,placed:false,liquid:'water',generator:profile.generator,seed:base.seed,units:8-OASIS_WATER.level};
  }
  return createFishingWaterObservation({readNatural,readAuthority:cell=>{
    const lease=readAuthority(cell);
    return lease?.worldRef===world&&world.base===base?lease:null;
  }});
}
