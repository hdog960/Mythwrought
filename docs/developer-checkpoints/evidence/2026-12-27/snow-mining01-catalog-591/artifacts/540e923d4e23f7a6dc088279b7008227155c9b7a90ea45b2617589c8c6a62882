import {BLOCK,worldKey} from '../voxel.mjs';
import {createMobSourceRevision} from '../mobs/source-edit-epoch.mjs';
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
const mountedSources=new WeakMap();
const formationVisits=new WeakMap();
const byLandform=new Map(frontierGeologicalFormations.map(row=>[row.landform,row]));
const navigationNames=new Map(frontierGeologicalFormations.map(row=>['formation-'+row.landform,row.name]));
export const frontierFormationMapName=id=>navigationNames.get(id);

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

function witnessCells(site,measurement){
  const [cx,cy,cz]=measurement.crest, [bx,by,bz]=measurement.base;
  return [[site.x,site.floor,site.z],[site.x,site.floor+1,site.z],measurement.crest,
    [cx,cy+1,cz],measurement.base,[bx,by-1,bz]];
}

export function observeFrontierFormation(source,world,pose,id,isResident){
  const row=catalog.get(id);
  if(!row||source?.archipelago?.id!=='landform-'+row.landform||typeof isResident!=='function'||!pose?.onGround)return null;
  const [site]=source.archipelago.islands;
  if(site?.id!==row.landform||site.sculpted!==forms.get(row.landform)||
     Math.floor(pose.x)!==site.x||Math.floor(pose.z)!==site.z||Math.abs(pose.feet-site.floor-1)>.025)return null;
  const measure=measureFormation(source,site);
  if(!measure)return null;
  for(const cell of witnessCells(site,measure))
    if(!original(source,world,isResident,cell))return null;
  return Object.freeze({id,shape:row.shape,...measure,point:Object.freeze([site.x,site.floor+1,site.z])});
}

export function observeMountedFrontierFormation(world,pose,isResident){
  const base=world.base??world,archipelago=base.celestialFrontierArchipelago;
  const landform=archipelago?.islands[0]?.sculpted?.id,row=byLandform.get(landform);
  if(!row)return null;
  if(!mountedSources.has(base))mountedSources.set(base,Object.freeze({
    archipelago,get:(...cell)=>base.naturalAndLandmarkBlock(...cell),
  }));
  const source=mountedSources.get(base),site=archipelago.islands[0];
  if(!pose||Math.abs(pose.x-site.x)>site.radius+3||Math.abs(pose.z-site.z)>site.radiusZ+3){
    formationVisits.delete(world);
    return null;
  }
  if(!formationVisits.has(world))formationVisits.set(world,{
    readRevision:createMobSourceRevision(world),revision:null,resident:new Set(),
  });
  const visit=formationVisits.get(world),revision=visit.readRevision();
  if(revision!==visit.revision){visit.resident.clear();visit.revision=revision;}
  const measurement=measureFormation(source,site);
  if(!measurement)return null;
  // The formation spans several upper sections. Record each physical section
  // as it streams during this visit, then recheck every original cell at the footing.
  for(const cell of witnessCells(site,measurement))
    if(original(source,world,isResident,cell))visit.resident.add(worldKey(...cell));
  const witnessed=observeFrontierFormation(source,world,pose,row.id,(...cell)=>visit.resident.has(worldKey(...cell)));
  return witnessed?{id:'formation-'+row.landform,point:witnessed.point}:null;
}
