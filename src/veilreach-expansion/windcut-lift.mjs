import {BLOCK,collides} from '../voxel.mjs';

const routes=new WeakMap();
const radius=.32;

export function windcutVent(gate){
  return {x:gate.x+.5,z:gate.z-20.7,upper:gate.floor+1.12};
}

export function readWindcutLift(world,player){
  const base=world.base??world,gate=base.celestialFrontierGate;
  if(!gate)return null;
  const vent=windcutVent(gate);
  if(Math.hypot(player.x-vent.x,player.z-vent.z)>radius||player.feet>vent.upper+.4)return null;
  if(!routes.has(world)){
    // Recover the ordinary surface at this one natural column without
    // treating a build, cave floor or generated crown as a launch surface.
    const natural={get:(...point)=>base.naturalAndLandmarkBlock(...point)};
    let lower=null;
    for(let y=Math.min(100,gate.floor-35);y>=1;y--){
      const id=natural.get(Math.floor(vent.x),y-1,Math.floor(vent.z));
      if(![BLOCK.GRASS,BLOCK.DIRT,BLOCK.STONE].includes(id)||
        collides(natural,vent.x,y,vent.z)||!collides(natural,vent.x,y-.002,vent.z))continue;
      lower=y;
      break;
    }
    if(lower!==null){
      for(let y=lower;y<=vent.upper;y+=.5)if(collides(natural,vent.x,y,vent.z)){
        lower=null;
        break;
      }
    }
    routes.set(world,lower===null?null:Object.freeze({...vent,lower}));
  }
  const route=routes.get(world);
  return route&&player.feet>=route.lower-.03?route:null;
}
