import {ENVIRONMENT_GROUND as material} from '../environment-ground.mjs';
import {BLOCK} from '../voxel.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';
import {lanterncap,sillLichen,faultFern,crownCushion} from "./frontier-flora-catalog.mjs";
export {defineFrontierPlant,frontierFlora} from "./frontier-flora-catalog.mjs";

// Symbolic natural placements for the receiving block registry. The source must
// represent unedited terrain. Gathering verifies the live plant and support.
export function sampleFrontierFlora(source,x,y,z){
  if(![x,y,z].every(Number.isSafeInteger))return null;
  const {gate,ravine,seed=source.profile?.seed}=source;
  if(!Number.isSafeInteger(seed))return null;
  let plant=null,density=0,salt=0;
  if(gate&&y===gate.floor+1){
    const dx=x+.5-gate.x,dz=z+.5-gate.z;
    if(dx>=13.5&&dx<=19.5&&Math.abs(dz)<=7.5&&
       source.get(x,y+4,z)!==BLOCK.AIR){
      plant=lanterncap;
      density=.34;
      salt=621;
    }else if(dx>=-5.5&&dx<=-3.5&&Math.abs(dz)>=4.5&&Math.abs(dz)<=12.5){
      plant=sillLichen;
      density=.27;
      salt=622;
    }
  }else if(ravine&&y>=ravine.floor+3&&y<=ravine.floor+22){
    const dx=Math.abs(x+.5-ravine.x),dz=z+.5-ravine.z;
    if(dx>=5.5&&dx<=10.5&&dz>=-12.5&&dz<=-.5){
      plant=faultFern;
      density=.23;
      salt=623;
    }else if(dx>=13.5&&dx<=21.5&&Math.abs(dz)<=10.5&&y>=ravine.floor+10){
      plant=crownCushion;
      density=.27;
      salt=624;
    }
  }
  if(!plant||veilreachSeedRoll(seed,x,z,salt)>=density||source.get(x,y,z)!==BLOCK.AIR)return null;
  const root=source.get(x,y-1,z);
  if(plant===faultFern&&root!==material.gneiss)return null;
  if(plant===crownCushion&&root!==material.scree)return null;
  if(root!==material.gneiss&&root!==material.slate&&root!==material.scree)return null;
  return plant;
}
