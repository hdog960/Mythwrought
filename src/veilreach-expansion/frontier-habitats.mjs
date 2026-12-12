import {BLOCK,collides} from '../voxel.mjs';

function habitat(slug,name,exposure,flora,wildlife,resources){
  return Object.freeze({
    id:'veilreach:habitat:'+slug,name,exposure,flora:Object.freeze(flora),
    wildlife:Object.freeze(wildlife),resources:Object.freeze(resources)
  });
}

const sill=habitat('windcut-sill','Windcut Sill','exposed',
  ['veilreach:flora:windcut-sill-lichen','veilreach:tree:windcut-shelf-juniper'],['frontier-windcut-kite'],
  ['veilreach:resource:windcut-banded-slate','veilreach:resource:molted-kite-quill']);
const hollow=habitat('windcut-hollow','Windcut Hollow','sheltered',
  ['veilreach:flora:hollow-lanterncap'],['frontier-lanterncap-grazer'],
  ['veilreach:resource:lanterncap-spores','veilreach:resource:grazer-shell-scale']);
const fault=habitat('gleamstep-fault','Gleamstep Fault','sheltered',
  ['veilreach:flora:gleamstep-rush'],['frontier-fault-raptor'],['artifice:material:plant-fiber']);
const terraces=habitat('gleamstep-terraces','Gleamstep Terraces','exposed',
  ['veilreach:flora:gleamstep-fault-fern','veilreach:flora:gleamstep-crown-cushion','veilreach:tree:gleamstep-fan-pine'],
  ['frontier-fault-raptor'],['veilreach:resource:gleamstep-rime-quartz','veilreach:resource:crown-cushion-wax']);
const aerie=habitat('needlewalk-aerie','Needlewalk Aerie','exposed',
  ['veilreach:tree:needlewalk-fork-cedar'],['frontier-needlewatch-warden'],
  ['veilreach:resource:needlewalk-vein-spar']);
const vault=habitat('survey-vault','Survey Vault','enclosed',
  [],[],['veilreach:artifact:surveyors-spirit-level']);

export const frontierHabitats=Object.freeze([sill,hollow,fault,terraces,aerie,vault]);

export function readFrontierHabitat(source,point){
  if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))return null;
  const [x,feet,z]=point;
  const y=Math.round(feet);
  if(Math.abs(feet-y)>.025||
     source.get(Math.floor(x),y-1,Math.floor(z))===BLOCK.AIR||
     collides(source,x,y,z)||!collides(source,x,y-.025,z))return null;
  const {gate,ravine,needlewalk}=source;
  if(gate&&y===gate.floor+1&&Math.abs(z-gate.z)<18){
    const dx=x-gate.x;
    if(dx>=12&&dx<20&&Math.abs(z-gate.z)<7&&
       source.get(Math.floor(x),y+7,Math.floor(z))!==BLOCK.AIR)return hollow;
    if(Math.abs(dx)<6)return sill;
  }
  if(ravine&&Math.abs(z-ravine.z)<20){
    const dx=Math.abs(x-ravine.x);
    if(dx<2&&y===ravine.floor+1)return fault;
    if(dx>=4&&dx<21&&y>=ravine.floor+3&&y<=ravine.floor+24)return terraces;
  }
  if(needlewalk){
    const dx=Math.floor(x)-needlewalk.x,dz=Math.floor(z)-needlewalk.z;
    if(source.vault&&y===needlewalk.floor-4&&source.vault.rooms.some(({bounds:[x0,z0,x1,z1]})=>
      dx>=x0&&dx<=x1&&dz>=z0&&dz<=z1))return vault;
    if(Math.abs(dx)<18&&Math.abs(dz)<20&&y>=needlewalk.floor+1&&y<=needlewalk.floor+20)return aerie;
  }
  return null;
}
