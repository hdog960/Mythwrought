import {BLOCK,collides,worldKey} from '../voxel.mjs';
import {observeNeedlewatchRelay} from './needlewatch-source.mjs';

const routes=new WeakMap();
const radius=.32;
const ordinaryGround=new Set([BLOCK.GRASS,BLOCK.DIRT,BLOCK.STONE]);
// The original Frostbound snow caps, permafrost and rime.
const ravineGround=new Set([...ordinaryGround,272,276,278,279]);

export function isFrontierLaunchGround(id,gleamstep){
  return (gleamstep?ravineGround:ordinaryGround).has(id);
}

export function windcutVent(gate){
  return {x:gate.x+.5,z:gate.z-20.7,upper:gate.floor+1.12};
}

export function readWindcutLift(world,player){
  const base=world.base??world,gate=base.celestialFrontierGate;
  if(!gate)return null;
  return readLift(world,base,player,'windcut',windcutVent(gate),ordinaryGround,gate.launch);
}

export function gleamstepVent(site,side){
  return {x:site.x+.5,z:site.z+side*22.7,upper:site.floor+1.12,name:'Gleamstep Updraft'};
}

export function readArchipelagoLift(source,pose){
  const vent=source.archipelago?.approach;
  return vent&&Math.hypot(vent.x-pose.x,vent.z-pose.z)<=.32&&
    pose.feet>=vent.lower-.03&&pose.feet<=vent.upper+.4?vent:null;
}

export function readFrontierLift(world,player){
  const gate=readWindcutLift(world,player);
  if(gate)return gate;
  const base=world.base??world,ravine=base.celestialFrontierRavine;
  if(ravine){
    const side=player.z<ravine.z?-1:1;
    const lift=readLift(world,base,player,side,gleamstepVent(ravine,side),ravineGround,ravine.launches?.[side<0?0:1]);
    if(lift)return lift;
  }
  const archipelago=base.celestialFrontierArchipelago;
  const wind=archipelago?readArchipelagoLift({archipelago},player):null;
  if(wind&&player.feet>=wind.upper-.4&&collides(world,player.x,wind.upper-.22,player.z))return null;
  return wind;
}

export function observeFrontierUpdraft(world,player,isResident){
  if(!player.onGround)return null;
  const wind=readFrontierLift(world,player);
  if(!wind||Math.abs(player.feet-wind.lower)>.025)return null;
  const base=world.base??world;
  const x=Math.floor(wind.x),y=wind.lower,z=Math.floor(wind.z),support=[x,y-1,z];
  const key=worldKey(...support);
  if(!isResident(x,y,z)||!isResident(...support)||world.edits?.has(key)||world.pack2Cells?.has(key)||
     world.pack3Runtime?.get?.(support)||world.manual14Layer?.get?.(support)||world.pack5Layer?.cell?.(support)||
     world.get(...support)!==base.naturalAndLandmarkBlock(...support))return null;
  const id=wind===base.celestialFrontierArchipelago?.approach?'frontier-archipelago-updraft':!wind.name?'windcut-updraft':
    wind.z<base.celestialFrontierRavine.z?'gleamstep-north-updraft':'gleamstep-south-updraft';
  return {id,point:[x,y,z]};
}

export function observeFrontierWindReading(world,player,isResident){
  const updraft=observeFrontierUpdraft(world,player,isResident);
  if(updraft){
    const lift=readFrontierLift(world,player);
    return {kind:'updraft',id:updraft.id,point:updraft.point,rise:lift.upper-lift.lower};
  }
  const base=world.base??world,gate=base.celestialFrontierGate;
  const relay=gate&&observeNeedlewatchRelay(world,player,isResident);
  if(!relay||!Number.isSafeInteger(gate.launch))return null;
  const lift=windcutVent(gate);
  const dx=lift.x-player.x,dz=lift.z-player.z;
  const bearing=(Math.round(Math.atan2(dx,-dz)*180/Math.PI)+360)%360;
  return {kind:'relay',id:'windcut-updraft',point:relay.point,bearing,rise:lift.upper-gate.launch};
}

function readLift(world,base,player,key,vent,ground,surveyedLower){
  if(Math.hypot(player.x-vent.x,player.z-vent.z)>radius||player.feet>vent.upper+.4)return null;
  if(!routes.has(world))routes.set(world,new Map());
  const cache=routes.get(world);
  if(!cache.has(key)&&surveyedLower!==undefined)cache.set(key,Object.freeze({...vent,lower:surveyedLower}));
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
