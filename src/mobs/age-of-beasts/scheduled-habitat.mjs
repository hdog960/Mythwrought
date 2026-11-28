// A single scheduler attempt proposes at most one physically supported point.
// No terrain changes, alternate clock, or synthetic water/roof source.
import {BLOCK} from '../../voxel.mjs';
import {runtimeSectionForY,runtimeSectionBounds} from '../../world-height.mjs';
import {expansionSupport} from './environment-support.mjs';
import {supportedPosition} from '../movement.mjs';
import {caveSupportedFallback} from '../cave-spawn-column.mjs';
const offsets=Object.freeze([0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8,-8]);
export function scheduledHabitatPoint(view,c,{x,z,feet,section,serial}){
 if(!view?.query||!c||![x,z,feet].every(Number.isFinite)||!Number.isSafeInteger(section)||!Number.isSafeInteger(serial)||runtimeSectionForY(feet)!==section)return null;
 const q=view.query,body=c.record.body,rev=view.revision(),bounds=runtimeSectionBounds(section);
 const kinds=c.capability.spawnSupport.filter(k=>k!=='climb-surface');
 if(!kinds.length)return null;
 // A roof-dependent species never wastes its attempt on a floor or free air.
 const kind=c.requirement.habitat.includes('ceiling')?'ceiling':kinds[serial%kinds.length];
 const valid=p=>p&&runtimeSectionForY(p[1])===section&&p[1]>=c.capability.depth[0]&&p[1]<=c.capability.depth[1]&&q.environment(p)?.biome===c.requirement.biome&&q.environment(p)?.hazard===false&&expansionSupport(q,p,body,kind)&&view.revision()===rev;
 const read=y=>view.generatedMaterialAt(Math.floor(x),Math.floor(y),Math.floor(z));
 const at=y=>[x,y,z];
 if(kind==='ground'){
  const floor=supportedPosition(q,x,z,feet+1,feet-1.5,body)??(section<0?caveSupportedFallback(q,x,z,feet,body,section,runtimeSectionForY):null);
  if(valid(floor))return floor;
 }
 // Bounded integer column scan around supplied resident feet; reject unknown
 // provenance and let final habitat admission verify every body/source cell.
 for(const dy of offsets){
  const y=Math.floor(feet)+dy;
  if(y<bounds.minY||y>bounds.maxY)continue;
  const id=read(y);
  if(id===undefined)continue;
  let p=null;
  if(kind==='ceiling'&&id!==BLOCK.AIR&&read(y-1)===BLOCK.AIR)p=at(y-body.height);
  else if(kind==='water'&&q.medium(at(y+.25))==='water')p=at(y+.05);
  else if(kind==='air'&&id===BLOCK.AIR)p=at(y+.5);
  else if(kind==='ground'&&id===BLOCK.AIR&&read(y-1)!==undefined&&read(y-1)!==BLOCK.AIR)p=at(y);
  if(valid(p))return p;
 }
 return null;
}
