import {BLOCK,worldKey} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as material} from '../environment-ground.mjs';
import {GLEAMSTEP_RUSH_ID} from '../veilreach/flora.mjs';

const bedrock=new Set([BLOCK.DEEPSTONE,material.gneiss,material.slate,material.scree]);

export function planGleamstepLens(source){
  const ravine=source.ravine;
  if(!ravine)return null;
  const {x,z,floor}=ravine;
  const cuts=new Map();
  function add(cell){cuts.set(worldKey(...cell),Object.freeze(cell));}
  function open(dx,dz,height,roof){
    const px=x+dx,pz=z+dz;
    if(!bedrock.has(source.get(px,floor,pz))||
       roof&&!bedrock.has(source.get(px,floor+height+1,pz)))return false;
    for(let y=floor+1;y<=floor+height;y++){
      const id=source.get(px,y,pz);
      if(id===BLOCK.AIR)continue;
      if(!bedrock.has(id)&&id!==GLEAMSTEP_RUSH_ID)return false;
      add([px,y,pz]);
      if(source.get(px,y+1,pz)===GLEAMSTEP_RUSH_ID)add([px,y+1,pz]);
    }
    return true;
  }

  // Two entrances open onto the fault floor. Each joins a different end of
  // the sheltered chamber, with one retained stone pier against the wall.
  for(const mouth of [-7,6])
    for(let dx=3;dx<=12;dx++)for(let dz=mouth-1;dz<=mouth+1;dz++)
      if(!open(dx,dz,dz===mouth?3:2,false))return null;
  for(let dx=12;dx<=17;dx++)for(let dz=-8;dz<=7;dz++){
    if(dx===15&&dz===-2)continue;
    const distance=Math.hypot((dx-14.5)/3.8,(dz+.5)/9);
    if(!open(dx,dz,distance<.58?4:3,true))return null;
  }

  return Object.freeze({
    id:'veilreach:gleamstep-lens',
    mouths:Object.freeze([-7,6].map(dz=>Object.freeze([x+4,floor+1,z+dz]))),
    chamber:Object.freeze([x+12,floor+1,z]),
    cells:Object.freeze([...cuts.values()])
  });
}

export function observeGleamstepLens(source,world,player,isResident){
  const route=source.lens;
  if(!route||!player?.onGround)return null;
  const [cx,feet,cz]=route.chamber;
  if(Math.abs(player.x-cx-.5)>1.25||Math.abs(player.feet-feet)>.025||
     Math.abs(player.z-cz-.5)>2)return null;
  const x=Math.floor(player.x),z=Math.floor(player.z);
  for(const [y,air] of [[feet-1,false],[feet,true],[feet+4,false]]){
    const cell=[x,y,z],key=worldKey(...cell),id=source.get(...cell);
    if((id===BLOCK.AIR)!==air||!isResident(...cell)||world.get(...cell)!==id||
       world.edits?.has(key)||world.getPack2State?.(...cell)||world.pack3Runtime?.get?.(cell)||
       world.manual14Layer?.get?.(cell)||world.pack5Layer?.cell?.(cell))return null;
  }
  return {id:'gleamstep-lens',point:[...route.chamber]};
}
