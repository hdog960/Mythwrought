// Retained binary face and owner accounting from the Living Underworld entrance survey.
import {chunkCoord,BLOCK} from '../voxel.mjs';
import {sectionForY,depthMeshKey} from '../depth.mjs';
export const GALLERY_CONSTRUCTION_LIMITS=Object.freeze({
 ownedCarves:10000,faceGrowth:3500,perChunkFaceGrowth:1200,
 originalNaturalReads:40000
});
const xyz=k=>k.split(',').map(Number),key=(x,y,z)=>x+','+y+','+z;
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const owner=(x,y,z)=>{
 const s=sectionForY(y);if(s===null)throw Error('GALLERY_FACE_OUTSIDE_ENGINE_DEPTH');
 return depthMeshKey(chunkCoord(x),chunkCoord(z),s);
};
const decode=k=>{const [cx,cz,s=0]=xyz(k);return {cx,cz,s};};
const add=(m,k,n)=>m.set(k,(m.get(k)??0)+n);
export function actualGallerySectionCosts(cuts,naturalAt){
 const counts=new Map(),deltas=new Map();
 for(const k of cuts){
  const [x,y,z]=xyz(k),o=owner(x,y,z);
  if(naturalAt(x,y,z)===BLOCK.AIR)throw Error('OLD_AIR_IN_CUT_UNION');
  add(counts,o,1);
  for(const [dx,dy,dz] of dirs){
   const a=x+dx,b=y+dy,c=z+dz;
   if(cuts.has(key(a,b,c)))continue;
   if(naturalAt(a,b,c)===BLOCK.AIR)add(deltas,o,-1);
   else add(deltas,owner(a,b,c),1);
  }
 }
 return [...new Set([...counts.keys(),...deltas.keys()])].sort().map(k=>({
  key:k,...decode(k),cuts:counts.get(k)??0,delta:deltas.get(k)??0,
  faces:Math.max(0,deltas.get(k)??0)}));
}
