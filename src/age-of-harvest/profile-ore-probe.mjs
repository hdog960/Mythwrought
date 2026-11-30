// GH3/GH6: current combined-profile original buried ore diagnostic.
// Natural readback is not residency, ownership, protection, or award authority.
import {FourRegionWorld,isEnvironmentGenerator} from '../manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../pack2-world.mjs';
import {v6BiomeAt} from '../manual-biomes/v6-balanced-biomes.mjs';
import {BLOCK,baseBlock,terrainHeight,worldKey} from '../voxel.mjs';
export function probeProfileOre(world,cell){
 if(!world||Object.getPrototypeOf(world)!==Pack2LiveWorld.prototype||
    !world.base||Object.getPrototypeOf(world.base)!==FourRegionWorld.prototype||
    !Array.isArray(cell)||cell.length!==3||!cell.every(Number.isSafeInteger)||cell[1]<=0||cell[1]>19)return null;
 const base=world.base,profile=base.generationProfile,[x,y,z]=cell;
 if(!profile||!isEnvironmentGenerator(profile.generator)||profile.seed!==base.seed||world.seed!==base.seed)return null;
 const key=worldKey(x,y,z);
 if(y>=terrainHeight(x,z,base.seed)-2||baseBlock(x,y,z,base.seed)!==BLOCK.ORE||
    base.edits.has(key)||world.pack2Cells.has(key)||!base.environmentCaves||
    base.environmentCaves.get(x,y,z)!==undefined||
    base.naturalAndLandmarkBlock(x,y,z)!==BLOCK.ORE||world.get(x,y,z)!==BLOCK.ORE)return null;
 const region=v6BiomeAt(x,z,base.seed);
 return Object.freeze({kind:'profile-ore-candidate',generator:profile.generator,seed:base.seed,
    cell:Object.freeze([...cell]),block:BLOCK.ORE,region:region?.name??'plains',eligibility:'unverified'});
}
