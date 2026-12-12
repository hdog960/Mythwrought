import {BLOCK,collides} from '../voxel.mjs';

const routes=new WeakMap();
const radius=.32;
const ordinaryGround=new Set([BLOCK.GRASS,BLOCK.DIRT,BLOCK.STONE]);
// The original Frostbound snow caps, permafrost and rime.
const ravineGround=new Set([...ordinaryGround,272,276,278,279]);

export function windcutVent(gate){
  return {x:gate.x+.5,z:gate.z-20.7,upper:gate.floor+1.12};
}

export function readWindcutLift(world,player){
  const base=world.base??world,gate=base.celestialFrontierGate;
  if(!gate)return null;
  return readLift(world,base,player,'windcut',windcutVent(gate),ordinaryGround);
}

export function gleamstepVent(site,side){
  return {x:site.x+.5,z:site.z+side*22.7,upper:site.floor+1.12,name:'Gleamstep Updraft'};
}

export function readFrontierLift(world,player){
  const gate=readWindcutLift(world,player);
  if(gate)return gate;
  const base=world.base??world,ravine=base.celestialFrontierRavine;
  if(!ravine)return null;
  const side=player.z<ravine.z?-1:1;
  return readLift(world,base,player,side,gleamstepVent(ravine,side),ravineGround);
}

function readLift(world,base,player,key,vent,ground){
  if(Math.hypot(player.x-vent.x,player.z-vent.z)>radius||player.feet>vent.upper+.4)return null;
  if(!routes.has(world))routes.set(world,new Map());
  const cache=routes.get(world);
  if(!cache.has(key)){
    // Recover the ordinary surface at this one natural column without
    // treating a build, cave floor or generated crown as a launch surface.
    const natural={get:(...point)=>base.naturalAndLandmarkBlock(...point)};
    let lower=null;
    for(let y=Math.min(100,Math.floor(vent.upper)-36);y>=1;y--){
      const id=natural.get(Math.floor(vent.x),y-1,Math.floor(vent.z));
      if(!ground.has(id)||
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
    cache.set(key,lower===null?null:Object.freeze({...vent,lower}));
  }
  const route=cache.get(key);
  return route&&player.feet>=route.lower-.03?route:null;
}
