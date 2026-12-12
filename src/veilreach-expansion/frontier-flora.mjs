import {ENVIRONMENT_GROUND as material} from '../environment-ground.mjs';
import {BLOCK} from '../voxel.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';
import {SKY_DAY_MS} from '../world-clock.mjs';

export function defineFrontierPlant(id,name,boxes,palette,harvest){
  return Object.freeze({
    id:'veilreach:flora:'+id,name,solid:false,
    boxes:Object.freeze(boxes.map(box=>Object.freeze(box))),
    palette:Object.freeze(palette.map(color=>Object.freeze(color))),
    harvest:Object.freeze({...harvest,resource:'veilreach:resource:'+harvest.resource})
  });
}

const lanterncap=defineFrontierPlant('hollow-lanterncap','Hollow Lanterncap',[
  [.29,0,.3,.36,.32,.38],[.14,.27,.15,.52,.35,.54],[.2,.35,.2,.46,.4,.46],
  [.66,0,.59,.72,.21,.66],[.55,.17,.49,.85,.24,.78]
],[[.54,.41,.26],[.87,.65,.38]],{
  resource:'lanterncap-spores',renewAfter:2*SKY_DAY_MS,use:'Propagate a cave-grown lamp culture'
});

const sillLichen=defineFrontierPlant('windcut-sill-lichen','Windcut Sill Lichen',[
  [.1,0,.29,.35,.055,.53],[.27,0,.35,.55,.07,.7],
  [.49,0,.24,.78,.045,.47],[.57,0,.44,.87,.06,.73],[.2,0,.67,.42,.035,.85]
],[[.34,.49,.32],[.54,.61,.29]],{
  resource:'sill-lichen-flakes',renewAfter:2*SKY_DAY_MS,use:'Prepare a mordant for weather-resistant dyed cloth'
});

const faultFern=defineFrontierPlant('gleamstep-fault-fern','Gleamstep Fault Fern',[
  [.45,0,.46,.54,.49,.54],[.18,.21,.47,.81,.29,.54],
  [.27,.3,.25,.33,.37,.48],[.58,.32,.52,.64,.4,.76],
  [.47,.38,.35,.55,.43,.65],[.48,.48,.44,.53,.54,.57]
],[[.21,.46,.31],[.4,.68,.45]],{
  resource:'fault-fern-curled-fronds',renewAfter:SKY_DAY_MS,use:'Prepare a binding dressing for exposure recovery'
});

const crownCushion=defineFrontierPlant('gleamstep-crown-cushion','Gleamstep Crown Cushion',[
  [.26,0,.28,.73,.13,.77],[.15,.02,.43,.85,.17,.62],
  [.37,.1,.34,.61,.28,.67],[.43,.21,.42,.54,.37,.54]
],[[.34,.5,.43],[.65,.72,.54]],{
  resource:'crown-cushion-wax',renewAfter:3*SKY_DAY_MS,use:'Seal equipment seams against aerial moisture'
});

export const frontierFlora=Object.freeze([lanterncap,sillLichen,faultFern,crownCushion]);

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
