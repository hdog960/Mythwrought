import {BLOCK,worldKey} from '../voxel.mjs';
import {sculptedTerrainForms} from './frontier-landform-catalog.mjs';

const surveyedLandforms=Object.freeze([
  'splayed-deposit','shore-needle','fern-sweep','hearth-amphitheater','long-lip-buttress','separate-crowns',
  'three-lowered-ribs','cinder-stacks','wind-open-arch','cloven-face','seven-step-verge','fluted-shoulder',
  'storm-blockfield','wide-bell-bowl','forked-sheet','wind-cut-wedge','three-saddles','trumpet-ramp',
  'lost-spur-field','double-pier-gate','hanging-thread-sill','fallen-bore','crossed-rill-slit','ridge-stone-tail',
  'interrupted-rim','gap-roof-shelf','ladder-buttresses','twin-avalanche-fans','quartz-comb','armored-shelf',
  'outer-rim-blades','twin-root-drop','folded-rock-sheet','saddle-toe-fall','alder-split-ledge','returning-crescent',
  'scarp-hourglass','raised-inner-valley','hanging-curtain','notched-cinder-crown','north-cut-fan','rolled-terrace-bands',
  'nested-basin-gates','slipface-bluff','three-stacked-overhangs','quiet-rill-confluence','severed-span-shoulders',
  'splayed-erosion-sink','twelve-basalt-heads','braided-causeway-banks','broken-slab-promenade','shoulder-cut-delta',
  'narrow-crest-chute','three-ledge-blind-rim','east-fold-buttress','lee-cell-basalt','counterflow-rills',
  'south-hooked-spall','faulted-stone-needle','hollowed-outer-berm'
]);
const forms=new Map(sculptedTerrainForms.map(form=>[form.id,form]));

export const frontierGeologicalFormations=Object.freeze(surveyedLandforms.map(landform=>{
  const form=forms.get(landform);
  return Object.freeze({id:'veilreach:formation:'+landform,landform,name:form.name,shape:form.formation});
}));
const catalog=new Map(frontierGeologicalFormations.map(row=>[row.id,row]));
const measurementBySource=new WeakMap();

function measureFormation(source,site){
  if(measurementBySource.has(source))return measurementBySource.get(source);
  const {x,z,floor,radius,radiusZ}=site;
  let crest=null,base=null;
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    if(i*i+j*j>16||!i||!j)continue;
    const px=x+Math.round(i*radius/4),pz=z+Math.round(j*radiusZ/4);
    let top=floor+35;
    while(top>floor-35&&source.get(px,top,pz)===BLOCK.AIR)top--;
    if(top===floor-35)continue;
    if(!crest||top>crest[1])crest=Object.freeze([px,top,pz]);
    let bottom=top;
    while(bottom>floor-35&&source.get(px,bottom-1,pz)!==BLOCK.AIR)bottom--;
    if(!base||bottom<base[1])base=Object.freeze([px,bottom,pz]);
  }
  if(!crest||!base||crest[1]-floor<5)return null;
  const measurement=Object.freeze({crest,base,rise:crest[1]-floor,depth:floor-base[1]});
  measurementBySource.set(source,measurement);
  return measurement;
}

function original(source,world,isResident,cell){
  if(!isResident(...cell)||world.edits?.has(worldKey(...cell))||world.getPack2State?.(...cell)||
     world.pack3Runtime?.get?.(cell)||world.manual14Layer?.get?.(cell)||world.pack5Layer?.cell?.(cell))return false;
  return source.get(...cell)===world.get(...cell);
}

export function observeFrontierFormation(source,world,pose,id,isResident){
  const row=catalog.get(id);
  if(!row||source?.archipelago?.id!=='landform-'+row.landform||typeof isResident!=='function'||!pose?.onGround)return null;
  const [site]=source.archipelago.islands;
  if(site?.id!==row.landform||site.sculpted!==forms.get(row.landform)||
     Math.floor(pose.x)!==site.x||Math.floor(pose.z)!==site.z||Math.abs(pose.feet-site.floor-1)>.025)return null;
  const measure=measureFormation(source,site);
  if(!measure)return null;
  const [cx,cy,cz]=measure.crest;
  const [bx,by,bz]=measure.base;
  const footing=[site.x,site.floor,site.z];
  for(const cell of [footing,[site.x,site.floor+1,site.z],measure.crest,[cx,cy+1,cz],measure.base,[bx,by-1,bz]])
    if(!original(source,world,isResident,cell))return null;
  return Object.freeze({id,shape:row.shape,...measure,point:Object.freeze([site.x,site.floor+1,site.z])});
}
