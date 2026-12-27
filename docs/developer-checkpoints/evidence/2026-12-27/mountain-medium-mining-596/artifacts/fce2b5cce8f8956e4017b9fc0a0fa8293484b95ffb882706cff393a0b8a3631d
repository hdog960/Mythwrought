// A quiet discovery cue only when the player physically reaches a natural cave corridor.
// Uses the current world and original seeded base; never creates entrances or edits terrain.
import {BLOCK,baseBlock,collides,worldKey} from './voxel.mjs';

const DIRECTIONS=[[1,0],[-1,0],[0,1],[0,-1]];
function untouchedPassageColumn(world,x,y,z,roof){
  for(let py=y-1;py<=y+(roof?2:1);py++){
    const key=worldKey(x,py,z),at=[x,py,z];
    if(world.edits?.has(key)||world.pack2Cells?.has(key)||world.pack3Runtime?.get?.(at)||
       world.manual14Layer?.get?.(at)||world.pack5Layer?.cell?.(at))return false;
  }
  return true;
}
function underworldPassage(world,base,x,y,z){
  const open=(a,c)=>base.naturalUnderworldCutAt(a,y,c)&&
    world.get(a,y,c)===BLOCK.AIR&&world.get(a,y+1,c)===BLOCK.AIR&&
    untouchedPassageColumn(world,a,y,c,false)&&
    collides(world,a+.5,y-.02,c+.5)&&!collides(world,a+.5,y,c+.5);
  if(!open(x,z))return false;
  return DIRECTIONS.some(([dx,dz])=>{
    for(let i=1;i<=3;i++)if(!open(x+dx*i,z+dz*i))return false;
    return true;
  });
}

export function naturalCaveCorridor(world,position){
  if(!world||!position||![position.x,position.feet,position.z].every(Number.isFinite))return false;
  const x=Math.floor(position.x),z=Math.floor(position.z),y=Math.floor(position.feet);
  const base=world.base??world;
  if(y<0&&base.naturalUnderworldCutAt&&underworldPassage(world,base,x,y,z))return true;
  const naturalAir=(a,b,c)=>baseBlock(a,b,c,world.seed)===BLOCK.AIR&&world.get(a,b,c)===BLOCK.AIR;
  const open=(a,c)=>naturalAir(a,y,c)&&naturalAir(a,y+1,c)&&
    world.get(a,y-1,c)!==BLOCK.AIR&&world.get(a,y+2,c)!==BLOCK.AIR&&
    untouchedPassageColumn(world,a,y,c,true);
  if(!open(x,z))return false;
  // Require a real, walkable two-block-high passage continuing beyond this cell.
  // One-cell recesses, painted cliffs and isolated holes cannot trigger discovery.
  return DIRECTIONS.some(([dx,dz])=>{
    for(let i=1;i<=3;i++){
      const a=x+dx*i,c=z+dz*i;
      if(!open(a,c))return false;
    }
    return true;
  });
}

export function updateCaveDiscovery(previous,inside,now){
  const state=previous||{inside:false,last:-Infinity,discoveries:0};
  const entered=Boolean(inside)&&!state.inside&&Number.isFinite(now)&&now-state.last>=12000;
  return {inside:Boolean(inside),last:entered?now:state.last,
    discoveries:state.discoveries+(entered?1:0),entered};
}
