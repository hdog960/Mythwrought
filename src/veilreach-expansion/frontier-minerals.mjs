import {ENVIRONMENT_GROUND as material} from '../environment-ground.mjs';
import {BLOCK,collides,raycast,worldKey} from '../voxel.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';

const define=(slug,name,hostMaterials,requiredTool,processing)=>Object.freeze({
  id:'veilreach:resource:'+slug,name,classification:'mineral',
  hostMaterials:Object.freeze(hostMaterials),requiredTool,processing
});
const bandedSlate=define('windcut-banded-slate','Windcut Banded Slate',
  [material.slate,material.gneiss],'artifice:tool:bound-wedge',
  'Split the aligned seam into flat plates for durable trail and survey marks.');
const rimeQuartz=define('gleamstep-rime-quartz','Gleamstep Rime Quartz',
  [material.gneiss,material.scree],'artifice:tool:bound-wedge',
  'Sort translucent grains to form the sight window of the Wind Reader.');
const veinSpar=define('needlewalk-vein-spar','Needlewalk Vein Spar',
  [material.slate,material.gneiss],'artifice:tool:bound-wedge',
  'Lap the cream spar into a smooth bearing for the Surveyor’s Spirit Level.');

export const frontierMinerals=Object.freeze([bandedSlate,rimeQuartz,veinSpar]);
const directions=Object.freeze([[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]]);

export function sampleFrontierMineral(source,x,y,z){
  if(![x,y,z].every(Number.isSafeInteger))return null;
  const {gate,ravine,needlewalk}=source;
  let deposit=null,salt;
  if(gate&&Math.abs(x-gate.x)>=3&&Math.abs(x-gate.x)<=12&&
     Math.abs(z-gate.z)>=4&&Math.abs(z-gate.z)<=13&&
     y===gate.floor+2+Math.floor((z-gate.z+13)/7)){
    deposit=bandedSlate;
    salt=641;
  }else if(ravine&&Math.abs(x-ravine.x)>=4&&Math.abs(x-ravine.x)<=11&&
    Math.abs(z-ravine.z)<=12&&y===ravine.floor+2+Math.floor(Math.abs(z-ravine.z)/4)){
    deposit=rimeQuartz;
    salt=642;
  }else if(needlewalk&&Math.abs(x-needlewalk.x)<=11&&z>=needlewalk.z+5&&z<=needlewalk.z+11&&
    y===needlewalk.floor+2+Math.floor((z-needlewalk.z-5)/2)){
    deposit=veinSpar;
    salt=643;
  }
  if(!deposit||veilreachSeedRoll(source.profile.seed,x,z,salt)>=.74||
     !deposit.hostMaterials.includes(source.get(x,y,z)))return null;
  return directions.some(([dx,dy,dz])=>source.get(x+dx,y+dy,z+dz)===BLOCK.AIR)?deposit:null;
}

export function observeFrontierMineral({source,world,player,eye,direction,isResident,creative,tool,sample=sampleFrontierMineral}){
  if(creative!==false||!player?.onGround||
     !collides(world,player.x,player.feet-.025,player.z))return null;
  const hit=raycast(world,eye,direction,6);
  if(!hit?.hit)return null;
  const cell=hit.hit,key=worldKey(...cell);
  const deposit=sample(source,...cell);
  if(!deposit||tool!==deposit.requiredTool||!isResident(...cell)||
     world.get(...cell)!==source.get(...cell)||world.edits?.has(key)||world.pack2Cells?.has(key)||
     world.pack3Runtime?.get?.(cell)||world.manual14Layer?.get?.(cell)||world.pack5Layer?.cell?.(cell))return null;
  return {id:deposit.id,cell,distance:hit.distance};
}
