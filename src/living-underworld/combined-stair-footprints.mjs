// True cross-route three-wide stair footprint census, READ-ONLY.
// Individually sound stairways can still block a different stairway's AIR.
// Shared support is okay. Support intersecting another route's clearance
// is NEVER okay, even when each route independently passes its own checks.
import {auditSupportedEntranceStairs} from './walkable-entrance-stairs.mjs';
const key=(x,y,z)=>x+','+y+','+z;
export function compileGalleryConstructionFootprint(proposal){
 const grade=auditSupportedEntranceStairs(proposal,{maxCells:20000});
 if(!grade.ok)return {ok:false,reason:'INDIVIDUAL_STAIR_UNSAFE',
  failures:grade.failures};
 const support=new Set(),clearance=new Set();let previous=null;
 for(const {a,b} of proposal.segments){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,
   horizontal=Math.max(Math.abs(dx),Math.abs(dz));
  const alongX=Math.abs(dx)>=Math.abs(dz);
  for(let i=0;i<=horizontal;i++){
   const t=i/horizontal,x=Math.round(a.x+dx*t),
    y=Math.round(a.y+dy*t),z=Math.round(a.z+dz*t);
   if(previous&&previous.x===x&&previous.z===z)continue;
   for(const [ox,oz] of (alongX?[[0,-1],[0,0],[0,1]]:
     [[-1,0],[0,0],[1,0]])){
    support.add(key(x+ox,y-1,z+oz));
    for(let h=0;h<3;h++)clearance.add(key(x+ox,y+h,z+oz));
   }
   previous={x,y,z};
  }
 }
 if(support.size!==grade.supportCells||
    clearance.size!==grade.clearanceCells)
  throw Error('Combined-footprint source diverged from strict stair geometry');
 for(const cell of support)if(clearance.has(cell))
  throw Error('Strict per-route floor/headroom conflict escaped');
 return {ok:true,support,clearance};
}
