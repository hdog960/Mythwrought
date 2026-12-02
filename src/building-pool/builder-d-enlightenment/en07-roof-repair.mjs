// EN07 same-ID roof contact repair successors. Original EN03–06 sources are immutable.
import {getEn03Theaters} from './en03-theaters.mjs';
import {getEn04Theaters} from './en04-theaters.mjs';
import {getEn05Buildings} from './en05-buildings.mjs';
import {getEn06Buildings} from './en06-buildings.mjs';
export function getEn07RoofRepairSuccessors(){
 return [...getEn03Theaters(),...getEn04Theaters(),...getEn05Buildings(),...getEn06Buildings()].map(original=>{
  const removed=original.voxels.filter(v=>v.kind==='roof'&&v.y===7&&v.role==='supported roof ridge');
  if(!removed.length)throw Error('Expected original unsupported stacked ridge');
  const voxels=original.voxels.filter(v=>!(v.kind==='roof'&&v.y===7&&v.role==='supported roof ridge'));
  return {...original,voxels,roof:{...original.roof,form:'single-layer roof surface; physical interior span unqualified'},repairProvenance:{sourceId:original.id,scope:'remove only unsupported elevated roof cells',removedCells:removed.map(v=>[v.x,v.y,v.z]),originalPreserved:true,finalAcceptance:false}};
 });
}
