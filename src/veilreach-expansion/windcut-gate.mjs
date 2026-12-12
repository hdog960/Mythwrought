import {ENVIRONMENT_GROUND as material} from '../environment-ground.mjs';
import {BLOCK,worldKey} from '../voxel.mjs';
import {SKY_REGION_SIZE} from '../veilreach/generation.mjs';

export const WINDCUT_GATE_ID='veilreach:windcut-gate';
export const windcutSites=Object.freeze([[272,272],[498,274],[292,492],[506,496],[386,344],[388,465]].map(Object.freeze));
const radius=32;

// Keep the new footprint disjoint from the full inherited source envelope,
// including vegetation. Each site is also well inside this region.
export function placeWindcutGate(terrain,sites=windcutSites){
  const existing=terrain.region(0,0);
  const site=sites.find(([x,z])=>existing.every(island=>
    Math.max(Math.abs(island.x-x),Math.abs(island.z-z))>(island.reach+13)+radius));
  if(!site)return null;
  const [x,z]=site;
  if(Math.min(x,z,SKY_REGION_SIZE-x,SKY_REGION_SIZE-z)<220)
    throw Error('Windcut Gate site crosses the inherited search envelope');
  return Object.freeze({id:WINDCUT_GATE_ID,x,z,floor:144,radius});
}

// Continuous strata with a through arch above a natural sill. The arch
// shares its two buttresses and foundation with the island's main body.
export function windcutGateBlock(gate,x,y,z){
  const dx=x+.5-gate.x,dz=z+.5-gate.z;
  const transverse=dx+.9*Math.sin(dz*.17);
  const ridge=Math.hypot(transverse/24,dz/20);
  if(ridge>1)return BLOCK.AIR;
  const edge=1-ridge;
  const top=gate.floor+Math.floor(19+6*edge+2*Math.sin(dx*.28+dz*.21));
  const bottom=gate.floor-3-Math.floor(19*edge*(.78+.22*Math.cos(dx*.17-dz*.11)));
  if(y<bottom||y>top)return BLOCK.AIR;

  const crossing=transverse/6.5;
  const arch=Math.abs(crossing)<1?5+10*Math.sqrt(1-crossing*crossing):0;
  if(y>gate.floor&&y<=gate.floor+arch)return BLOCK.AIR;
  if(y===top)return edge>.32?BLOCK.GRASS:material.scree;
  if(y<=bottom+2)return BLOCK.DEEPSTONE;
  const bedding=y+Math.floor(.34*dx+.23*dz);
  return bedding%9<3?material.slate:material.gneiss;
}


// A low loop through the east buttress. The two side passages open onto the
// original natural sill and join behind the arch wall in a vaulted chamber.
export function windcutHollowBlock(gate,x,y,z){
  const height=y-gate.floor;
  const dx=x+.5-gate.x;
  const dz=z+.5-gate.z;
  if(height>=1&&height<=7&&dx>=4.5&&dx<=20.5){
    const centerline=Math.abs(Math.abs(dz)-6.5);
    const passage=dx<=16.5&&centerline<=1&&height<=4-centerline;
    const chamber=Math.hypot((dx-15.5)/5.5,dz/9.5);
    if(passage||chamber<1&&height<=2+Math.floor(5*Math.sqrt(1-chamber)))return BLOCK.AIR;
  }
  return windcutGateBlock(gate,x,y,z);
}
export function observeWindcutGate(world,player,isResident){
  const gate=(world.base??world).celestialFrontierGate;
  if(!gate||!player.onGround||Math.abs(player.feet-(gate.floor+1))>.025||
    Math.abs(player.x-gate.x-.5)>2||Math.abs(player.z-gate.z-.5)>4)return null;
  const x=Math.floor(player.x),z=Math.floor(player.z);
  const floor=[x,gate.floor,z],crown=[x,gate.floor+17,z];
  for(const cell of [floor,crown]){
    const key=worldKey(...cell),source=windcutGateBlock(gate,...cell);
    if(!isResident(...cell)||!source||world.get(...cell)!==source||
      world.edits?.has(key)||world.pack2Cells?.has(key))return null;
  }
  return [gate.x,gate.floor+1,gate.z];
}

export function observeWindcutHollow(world,player,isResident){
  const base=world.base??world,gate=base.celestialFrontierGate;
  if(!gate||base.upperSourceProfile?.sourceVersion!=='celestial-frontier-windcut-hollow-v1'||
    !player.onGround||Math.abs(player.feet-gate.floor-1)>.025||
    Math.abs(player.x-gate.x-15.5)>1.4||Math.abs(player.z-gate.z-.5)>2.5)return null;

  const x=Math.floor(player.x),z=Math.floor(player.z),floor=gate.floor;
  const samples=[[floor,false],[floor+1,true],[floor+8,false]];
  for(const [y,air] of samples){
    const cell=[x,y,z],key=worldKey(...cell),native=windcutHollowBlock(gate,...cell);
    if((native===BLOCK.AIR)!==air||!isResident(...cell)||
       base.naturalAndLandmarkBlock(...cell)!==native||world.get(...cell)!==native||
       world.edits?.has(key)||world.pack2Cells?.has(key)||world.pack3Runtime?.get?.(cell)||
       world.manual14Layer?.get?.(cell)||world.pack5Layer?.cell?.(cell))return null;
  }
  return {id:'windcut-hollow',point:[gate.x+15,floor+1,gate.z]};
}
