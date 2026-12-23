import {groundShape} from '../../src/block-packs/pack-2/ground.mjs';
import {BODY_RADIUS} from '../../src/voxel.mjs';

// A route row is an integer walkable voxel, not necessarily the actor's
// support height. Only resolve a paver from its exact already-verified road
// receipt cell, and keep the whole body inside that authenticated cell.
export function pinnedPaverFootTarget(target,roadCells){
  if(!Array.isArray(target)||target.length!==3||!target.every(Number.isFinite)||!Number.isInteger(target[1])||
      !Array.isArray(roadCells))return null;
  const [x,feet,z]=target,bx=Math.floor(x),bz=Math.floor(z),by=feet-1;
  const supports=roadCells.filter(row=>Array.isArray(row?.at)&&row.at.length===3&&
    row.at[0]===bx&&row.at[1]===by&&row.at[2]===bz);
  if(supports.length!==1)return null;
  const row=supports[0],dx=x-bx,dz=z-bz;
  if(dx-BODY_RADIUS<0||dx+BODY_RADIUS>1||dz-BODY_RADIUS<0||dz+BODY_RADIUS>1||
    row.state?.id!==71||!Number.isSafeInteger(row.state.rotation))return null;
  let collision;
  try{collision=groundShape(row.state.id,row.state.rotation);}catch{return null;}
  const intersect=collision.boxes.filter(b=>b[0]<dx+BODY_RADIUS&&b[3]>dx-BODY_RADIUS&&b[2]<dz+BODY_RADIUS&&b[5]>dz-BODY_RADIUS);
  return intersect.length?Object.freeze([x,by+Math.max(...intersect.map(b=>b[4])),z]):null;
}

