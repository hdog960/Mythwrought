// Legacy natural grove provenance diagnostic. Natural WOOD alone is not enough:
// landmarks, court geometry and authored edits must not count as tree sources.
import {VoxelWorld,BLOCK,worldKey} from '../voxel.mjs';
import {LIVE_DISTRICT_SIZE} from '../live-voxel-world.mjs';
export function probeLegacyTimber(world,cell){
 if(!world||Object.getPrototypeOf(world)!==VoxelWorld.prototype||world.generationProfile!==undefined||
    !Array.isArray(cell)||cell.length!==3||!cell.every(Number.isSafeInteger)||cell[1]<0||cell[1]>19)return null;
 const [x,y,z]=cell,key=worldKey(x,y,z);
 if(world.edits.has(key)||world.naturalAndLandmarkBlock(x,y,z)!==BLOCK.WOOD||world.get(x,y,z)!==BLOCK.WOOD)return null;
 const district=world.liveDistrictCache.get(Math.floor(x/LIVE_DISTRICT_SIZE)+','+Math.floor(z/LIVE_DISTRICT_SIZE));
 const tree=district?.trees.find(p=>p.cells.some(([a,b,c,id])=>a===x&&b===y&&c===z&&id===BLOCK.WOOD));
 if(!tree)return null;
 return Object.freeze({kind:'legacy-grove-timber-candidate',seed:world.seed,cell:Object.freeze([...cell]),
   treeOrigin:Object.freeze([...tree.origin]),block:BLOCK.WOOD,eligibility:'unverified'});
}
