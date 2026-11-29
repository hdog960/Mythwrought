// Read-only diagnostic for original legacy geology, NOT an eligibility port.
import {BLOCK, VoxelWorld, baseBlock, terrainHeight, worldKey} from '../voxel.mjs';
export function probeLegacyOre(world,cell){
 if(!world||Object.getPrototypeOf(world)!==VoxelWorld.prototype||world.generationProfile!==undefined||
    !Array.isArray(cell)||cell.length!==3||!cell.every(Number.isSafeInteger)||cell[1]<=0||cell[1]>19||
    !Number.isSafeInteger(world.seed)||world.seed!==(world.seed|0))return null;
 const [x,y,z]=cell;
 if(y>=terrainHeight(x,z,world.seed)-2||baseBlock(x,y,z,world.seed)!==BLOCK.ORE||
    world.edits.has(worldKey(x,y,z))||world.naturalAndLandmarkBlock(x,y,z)!==BLOCK.ORE||world.get(x,y,z)!==BLOCK.ORE)return null;
 return Object.freeze({kind:'legacy-ore-candidate',seed:world.seed,cell:Object.freeze([...cell]),block:BLOCK.ORE,eligibility:'unverified'});
}
