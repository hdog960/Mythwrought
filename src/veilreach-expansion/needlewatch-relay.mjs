import {ENVIRONMENT_GROUND as material} from '../environment-ground.mjs';
import {BLOCK} from '../voxel.mjs';

const foundation=new Set([BLOCK.DEEPSTONE,material.gneiss,material.slate,material.scree]);

export function planNeedlewatchRelay(source){
  const aerie=source.needlewalk;
  if(!aerie)return null;
  const x=aerie.x-5,z=aerie.z-8,deck=aerie.floor+2;
  const cells=[];
  const put=(px,y,pz,id)=>cells.push(Object.freeze([px,y,pz,id]));

  // Anchor the low deck and its ruined perimeter in the aerie's native ledge.
  // Refuse existing upper material and spans that need unsupported fill.
  for(let dx=-4;dx<=4;dx++)for(let dz=-1;dz<=2;dz++){
    const px=x+dx,pz=z+dz;
    for(let y=deck+1;y<=deck+3;y++)if(source.get(px,y,pz)!==BLOCK.AIR)return null;
    let support=deck;
    while(support>=deck-3&&source.get(px,support,pz)===BLOCK.AIR)support--;
    if(support<deck-3||!foundation.has(source.get(px,support,pz))||
       !foundation.has(source.get(px,support-1,pz)))return null;
    for(let y=support+1;y<=deck;y++)put(px,y,pz,material.slate);
    const wall=Math.abs(dx)===4||dz===-1||dz===2&&Math.abs(dx)>1;
    if(wall)put(px,deck+1,pz,material.gneiss);
    if(Math.abs(dx)===4&&(dz===-1||dz===2))put(px,deck+2,pz,material.slate);
    if(dx===-4&&dz===-1)put(px,deck+3,pz,material.slate);
  }
  for(let dx=-1;dx<=1;dx++){
    const px=x+dx,pz=z+3;
    if(!foundation.has(source.get(px,deck-1,pz))||
       source.get(px,deck,pz)!==BLOCK.AIR||source.get(px,deck+1,pz)!==BLOCK.AIR)return null;
  }
  return Object.freeze({
    id:'veilreach:needlewatch-relay',
    classification:'tower-observatory',
    entrance:Object.freeze([x,deck+1,z+2]),
    sightingLine:Object.freeze([x,deck+1,z]),
    inscription:'Sight along the open pins. When the lower mark disappears, descend through Windcut before the weather closes.',
    cells:Object.freeze(cells)
  });
}
