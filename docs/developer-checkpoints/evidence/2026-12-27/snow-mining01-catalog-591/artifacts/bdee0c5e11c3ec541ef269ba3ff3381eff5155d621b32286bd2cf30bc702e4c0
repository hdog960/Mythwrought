import {BLOCK,worldKey} from '../voxel.mjs';
import {WATER_CANDIDATE_ID} from '../block-packs/pack-2/water.mjs';

function naturalCell(world,query,cell){
  if(!query.residentAt(cell))return BLOCK.AIR;
  const key=worldKey(...cell);
  if(world.edits?.has(key)||world.pack2Cells?.has(key))return BLOCK.AIR;
  const id=world.get(...cell);
  return world.naturalAndLandmarkBlock?.(...cell)===id?id:BLOCK.AIR;
}

export function observeLivestockCareSource(world,query,mob,command){
  if(!['cow','horse'].includes(mob.species.id)||!query.grounded(mob.position,mob.species.body))return null;
  const [x,feet,z]=mob.position;
  const cell=[Math.floor(x),Math.floor(feet-.02),Math.floor(z)];
  if(command==='graze')
    return naturalCell(world,query,cell)===BLOCK.GRASS?'grass:'+cell.join('/'):null;
  if(command!=='drink')return null;
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
    if(!dx&&!dz)continue;
    const water=[cell[0]+dx,cell[1],cell[2]+dz];
    if(Math.hypot(water[0]+.5-x,water[2]+.5-z)>1.35)continue;
    const id=naturalCell(world,query,water);
    if(id!==WATER_CANDIDATE_ID||world.getPack2State?.(...water)?.source!==true)continue;
    if(query.lineOfSight([x,feet+.35,z],[water[0]+.5,water[1]+1.03,water[2]+.5]))
      return 'water:'+water.join('/');
  }
  return null;
}
