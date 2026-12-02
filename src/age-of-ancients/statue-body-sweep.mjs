import {validateShape} from '../voxel-shape-interactions.mjs';
// Continuous local AABB sweep against actual statue boxes; not mounted controller physics.
export function sweepStatueBody(start,end,cell,shape,r=.28,height=1.78){
 if(![start,end,cell].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))||!cell.every(Number.isSafeInteger)||!validateShape(shape)||!Number.isFinite(r)||r<=0||!Number.isFinite(height)||height<=0)throw TypeError("invalid body sweep");
 const offsets=[r,height,r],upper=[r,0,r];let first=null;
 for(const box of shape.boxes){let lo=0,hi=1;for(let i=0;i<3;i++){const min=box[i]+cell[i]-offsets[i],max=box[i+3]+cell[i]+upper[i],d=end[i]-start[i];if(Math.abs(d)<1e-10){if(start[i]<=min||start[i]>=max){lo=2;break}continue}let a=(min-start[i])/d,b=(max-start[i])/d;if(a>b)[a,b]=[b,a];lo=Math.max(lo,a);hi=Math.min(hi,b);if(lo>=hi)break}if(lo<hi&&(first===null||lo<first))first=lo}
 return first;
}
