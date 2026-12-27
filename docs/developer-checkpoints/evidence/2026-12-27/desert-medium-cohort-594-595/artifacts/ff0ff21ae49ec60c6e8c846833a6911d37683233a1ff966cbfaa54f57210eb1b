import {model} from '../../mob-preview/models.mjs';
import {creatureHazard} from '../forgotten-depths/creature-content.mjs';
import {BLOCK} from '../voxel.mjs';

export const needlewatchWardenId = 'frontier-needlewatch-warden';
export const needlewatchWardenReward = 'veilreach:artifact:warden-vane';

const proposal=Object.freeze({
  id:needlewatchWardenId,name:'Needlewatch Warden',archetype:'miniboss',
  radius:.42,height:1.84,arena:'needlewalk-east-shelf',
  activation:'The original Needlewatch relay inscription has been examined.',
  reward:needlewatchWardenReward,
  moves:Object.freeze([
    Object.freeze({ability:'guarded-lunge',cue:'The vane pitches forward and locks onto its illuminated lane.',
      warningTicks:46,recoveryTicks:54}),
    Object.freeze({ability:'ward-pulse',cue:'The warden draws both counterweights in and flashes the floor ring.',
      warningTicks:56,recoveryTicks:64})
  ])
});

export function planNeedlewatchWarden(source){
  const site=source.needlewalk;
  if(!site||!source.relay||!source.vault)return null;
  const {x,z,floor}=site,feet=floor+1;
  const bounds=Object.freeze([x+4,feet,z-2,x+12,feet+2,z+2]);
  const flat=(px,pz)=>source.get(px,floor,pz)!==BLOCK.AIR&&
    source.get(px,feet,pz)===BLOCK.AIR&&source.get(px,feet+1,pz)===BLOCK.AIR;
  for(let px=bounds[0];px<=bounds[3];px++)for(let pz=bounds[2];pz<=bounds[5];pz++)
    if(!flat(px,pz))return null;
  const retreat=[];
  for(let px=x+12;px<=x+19;px++){
    if(!flat(px,z))return null;
    retreat.push(Object.freeze([px,feet,z]));
  }
  return Object.freeze({proposal,bounds,anchor:Object.freeze([x+7,feet,z]),retreat:Object.freeze(retreat)});
}

export function buildNeedlewatchWardenModel(){
  return model(box=>{
    box(0,.93,0,.55,.62,.39,'706d61');
    box(0,1.44,.01,.34,.47,.29,'bcb38d');
    box(0,1.7,.02,.68,.09,.09,'977847',2);
    box(.35,1.7,.02,.13,.19,.08,'d1ad63',2);
    box(0,1.42,.17,.27,.055,.045,'e5be6b',6);
    for(const side of [-1,1]){
      box(side*.19,.32,0,.22,.62,.24,'63645d',side);
      box(side*.19,.085,.08,.24,.15,.33,'5d605c',side);
      box(side*.38,.98,.02,.19,.53,.26,'a58e64',side*2);
      box(side*.46,.69,.05,.22,.13,.22,'81714d',side*2);
    }
  });
}

export function readWardenHazard(plan,observation,read,revision){
  const move=plan.proposal.moves.find(row=>row.ability===observation?.ability);
  if(!move||!Array.isArray(observation.origin)||observation.origin.length!==3)return null;
  const min=plan.bounds.slice(0,3),max=plan.bounds.slice(3);
  const inside=(x,y,z)=>x>=min[0]&&x<=max[0]&&y>=min[1]&&y<=max[1]&&z>=min[2]&&z<=max[2];
  if(!inside(...observation.origin)||observation.origin[1]!==min[1])return null;
  return creatureHazard({id:plan.proposal.id,ability:move.ability},observation,
    (x,y,z)=>inside(x,y,z)?read(x,y,z):BLOCK.STONE,revision);
}
