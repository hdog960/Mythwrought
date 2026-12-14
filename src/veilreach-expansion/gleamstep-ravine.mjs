import {ENVIRONMENT_GROUND as material} from '../environment-ground.mjs';
import {BLOCK,worldKey} from '../voxel.mjs';
import {GLEAMSTEP_RUSH_ID} from '../veilreach/flora.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';

export const gleamstepSites=Object.freeze([[414,290],[282,509],[516,490],[388,534],[261,372],[550,332]].map(Object.freeze));
const radius=32;

export function placeGleamstepRavine(terrain,windcut,sites=gleamstepSites){
  const inherited=terrain.region(0,0);
  const point=sites.find(([x,z])=>
    (!windcut||Math.max(Math.abs(x-windcut.x),Math.abs(z-windcut.z))>radius+windcut.radius)&&
    inherited.every(island=>Math.max(Math.abs(x-island.x),Math.abs(z-island.z))>island.reach+13+radius));
  if(!point)return null;
  const [x,z]=point;
  return Object.freeze({id:'veilreach:gleamstep-ravine',x,z,floor:164,radius});
}

// An open fault valley between a narrow folded ridge and broad terraces.
// The exposed fault floor runs through the island on one continuous stratum.
export function gleamstepBlock(site,x,y,z,rushSeed){
  const dz=z+.5-site.z;
  const side=x+.5-site.x-1.2*Math.sin(dz/6);
  const span=Math.hypot(side/27,dz/22);
  if(span>1)return BLOCK.AIR;
  const bank=Math.abs(side);
  const shoulder=Math.max(0,bank-2.6);
  const taper=Math.max(0,1-Math.abs(dz)/23);
  const relief=side<0?
    Math.min(1.16*shoulder,Math.max(0,26-bank)*2.7):
    Math.min(2.8*Math.floor(shoulder/2.2),Math.max(0,26-bank)*1.6);
  const top=site.floor+Math.floor(relief*taper);
  const bottom=site.floor-3-Math.floor(16*(1-span)*(.8+.2*Math.cos(dz/4)));
  if(y===top+1&&rushSeed!==undefined&&bank>=5.4&&bank<=19&&Math.abs(dz)<16&&
     veilreachSeedRoll(rushSeed,x,z,542)<.17)return GLEAMSTEP_RUSH_ID;
  if(y<bottom||y>top)return BLOCK.AIR;
  if(y===site.floor&&bank<2.7)return material.slate;
  if(y===top)return bank<11?material.gneiss:material.scree;
  if(y<=bottom+2)return BLOCK.DEEPSTONE;
  return (y+Math.floor(side*.4))%7<3?material.slate:material.gneiss;
}

export function observeGleamstepRavine(world,player,isResident,{materializedColumn}={}){
  const base=world.base??world,site=base.celestialFrontierRavine;
  if(!site||!player.onGround||Math.abs(player.feet-site.floor-1)>.025||
     Math.abs(player.x-site.x-.5)>1.5||Math.abs(player.z-site.z-.5)>5)return null;
  const x=Math.floor(player.x),z=Math.floor(player.z),{floor}=site;
  const features=[[x,floor,z],[site.x-7,floor+1,z],[site.x+7,floor+1,z]];
  for(const [index,cell] of features.entries()){
    const key=worldKey(...cell),source=gleamstepBlock(site,...cell);
    if(!source||world.edits?.has(key)||world.pack2Cells?.has(key))return null;
    if(isResident(...cell)){
      if(world.get(...cell)!==source)return null;
      continue;
    }
    // The original bank witnesses certify undisturbed source geometry. A
    // temporal crossing leaves those remote columns outside its physical world.
    if(index===0||materializedColumn?.(cell[0],cell[2])!==false||
       world.pack3Runtime?.get?.(cell)||world.manual14Layer?.get?.(cell)||world.pack5Layer?.cell?.(cell)||
       base.naturalAndLandmarkBlock(...cell)!==source)return null;
  }
  return [site.x,floor+1,site.z];
}
