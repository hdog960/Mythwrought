// SE5 conservative sampled roof cover using the original shape-aware world ray.
import {raycast,BLOCK,BODY_RADIUS,BODY_HEIGHT} from '../voxel.mjs';
import {PHYSICAL_MIN_Y,PHYSICAL_MAX_Y} from '../world-height.mjs';
const CUBES=new Set([BLOCK.GRASS,BLOCK.DIRT,BLOCK.STONE,BLOCK.WOOD,BLOCK.DEEPSTONE]);
const MAX_DISTANCE=6;
const unknown=reason=>Object.freeze({known:false,reason,coverRays:null});
// The owner must establish residency of the entire probe prism and revision.
// Unknown material or overlays do not count as a weatherproof roof. No edits.
export function observeCover(world,p,host){
 if(!world||typeof world.get!=='function'||!p||![p.x,p.feet,p.z].every(Number.isFinite)||!Number.isSafeInteger(Math.floor(p.x))||!Number.isSafeInteger(Math.floor(p.z))||p.feet<PHYSICAL_MIN_Y||p.feet+BODY_HEIGHT>=PHYSICAL_MAX_Y+1)return unknown('pose');
 if(host?.probePrismResident!==true||typeof host.geometryRevision!=='string'||!host.geometryRevision||host.geometryRevision.length>128)return unknown('residency-or-revision');
 const y=p.feet+BODY_HEIGHT,range=Math.min(MAX_DISTANCE,PHYSICAL_MAX_Y+1-y),r=BODY_RADIUS-.01;
 const offsets=[[0,0],[-r,-r],[-r,r],[r,-r],[r,r]];
 let coverRays=0;
 try{
  for(const [dx,dz] of offsets){
   const hit=raycast(world,[p.x+dx,y,p.z+dz],[0,1,0],range);
   if(hit===null)continue;
   if(!hit||!Array.isArray(hit.hit)||hit.hit.length!==3||!hit.hit.every(Number.isSafeInteger)||!Number.isFinite(hit.distance)||hit.distance<=0||hit.distance>range+1e-8||hit.hit[1]<PHYSICAL_MIN_Y||hit.hit[1]>PHYSICAL_MAX_Y||!CUBES.has(world.get(...hit.hit)))return unknown('unclassified-hit');
   coverRays++;
  }
 }catch{return unknown('query-failure');}
 return Object.freeze({known:true,geometryRevision:host.geometryRevision,coverRays,totalRays:5,reviewOnly:true});
}
