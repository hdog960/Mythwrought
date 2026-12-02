import {getBuilderASession37} from './session37-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession39SupportSuccessors(){
 return getBuilderASession37().map(bp=>{
  const r=reinforceDeck(bp),v=r.blueprint;
  if(bp.biome==='snow'){
   if(r.posts.length!==0||r.afterBeyondTarget!==4)throw Error('S39 alternate parent drift');
   const p={x:14,z:8,roofElevation:6},m=new Map(v.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));
   for(let y=2;y<=5;y++){const k=[p.x,y,p.z].join(',');if(m.has(k))throw Error('occupied alternate');m.set(k,{x:p.x,y,z:p.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}
   return {...v,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...v.sourceSupportAudits,p],structuralSupportSuccessor:{sameId:bp.id,quotaDelta:0,designTargetDistance:5,physicalLoadCapacityQualified:false,priorEffectiveCells:bp.voxels.length,alternatePosts:[p]}};
  }
  if(JSON.stringify(r.posts)!=='[{"x":13,"z":13,"roofElevation":6}]'||r.afterBeyondTarget!==0)throw Error('S39 primary parent drift');
  return v;
 });
}
