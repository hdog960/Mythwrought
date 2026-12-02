// Isolated Builder C entrance overlay. Derived read-only from Builder A S12 exact source 017cab3989e63c8c93c338488c19ba4033d51f63; no edits to A or runtime.
// Body dimensions pinned to released main e237994d21538461584ce29cffd3ba770f8c71a4 voxel.mjs.
export const RELEASED_BODY=Object.freeze({radius:.28,height:1.78});
export function planPairedEntrance(bp,api,body){
 const floors=new Set(bp.voxels.filter(v=>v.kind==='floor').map(v=>v.x+','+v.z)),key=(x,z)=>x+','+z;
 const entries=bp.openings.filter(o=>o.type==='entrance');if(entries.length!==2)throw Error('pair required');
 const [a,b]=entries,axis=a.x===b.x?'z':'x';if(a.y!==b.y||Math.abs(a.x-b.x)+Math.abs(a.z-b.z)!==1)throw Error('adjacent pair required');
 const dirs=[[0,-1],[1,0],[0,1],[-1,0]],normal=dirs.filter(([dx,dz])=>entries.every(o=>!floors.has(key(o.x+dx,o.z+dz))&&floors.has(key(o.x-dx,o.z-dz))));
 if(normal.length!==1)throw Error('unique facade required');
 const [dx,dz]=normal[0],yaw=dirs.findIndex(v=>v[0]===dx&&v[1]===dz),center=[(a.x+b.x+1)/2,a.y,(a.z+b.z+1)/2],r=body.radius,h=body.height,e=1e-5;
 const intersects=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+e&&a[i]<b[i+3]-e);
 // Continuous swept AABB along the entrance normal, not discrete samples.
 const from=[center[0]+dx*1.5,center[1],center[2]+dz*1.5],to=[center[0]-dx*1.5,center[1],center[2]-dz*1.5];
 const sweep=[Math.min(from[0],to[0])-r,center[1],Math.min(from[2],to[2])-r,Math.max(from[0],to[0])+r,center[1]+h,Math.max(from[2],to[2])+r];
 const surrounding=bp.voxels.filter(v=>v.y>=a.y&&v.y<a.y+Math.ceil(h)&&v.x>=Math.floor(sweep[0])&&v.x<=Math.floor(sweep[3])&&v.z>=Math.floor(sweep[2])&&v.z<=Math.floor(sweep[5]));
 // Full-cell conservative obstacle test for all non-door source geometry.
 if(surrounding.some(v=>intersects(sweep,[v.x,v.y,v.z,v.x+1,v.y+1,v.z+1])))throw Error('source obstacle in paired route');
 const variants=[];
 for(const rotations of [[yaw,(yaw+2)%4],[(yaw+2)%4,yaw]]){
  const leaves=entries.flatMap((o,i)=>[0,1].map(dy=>({at:[o.x,o.y+dy,o.z],symbol:o.doorSymbol,rotation:rotations[i]})));
  const boxes=open=>leaves.flatMap(l=>api.resolvePack2BuilderAsset(l.symbol,l.rotation,{open}).shape.boxes.map(b=>b.map((n,i)=>n+l.at[i%3])));
  const closed=boxes(false),opened=boxes(true);
  const openClear=!opened.some(b=>intersects(sweep,b)),closedBlocks=closed.some(b=>intersects(sweep,b));
  const lateral=axis==='x'?0:2,low=Math.min(a[axis],b[axis]),high=low+2,mid=low+1;
  // Union of closed leaf projected intervals within body-height range. Largest clear gap must be smaller than body diameter.
  let intervals=closed.filter(b=>b[1]<center[1]+h&&b[4]>center[1]&&b[3+(lateral===0?2:0)]>b[lateral===0?2:0]).map(b=>[b[lateral],b[lateral+3]]).sort((a,b)=>a[0]-b[0]);
  let end=low,gap=0;for(const [lo,hi] of intervals){gap=Math.max(gap,lo-end);end=Math.max(end,hi);}gap=Math.max(gap,high-end);
  variants.push({leaves,openClear,closedBlocks,largestClosedProjectedGap:gap,closedBoxes:closed.length,openBoxes:opened.length});
 }
 const chosen=variants.find(v=>v.openClear&&v.closedBlocks&&v.largestClosedProjectedGap<2*r);if(!chosen)throw Error('no opposing hinge solution');
 return {id:bp.id,body,normal:[dx,dz],center,sweep,...chosen,allVariants:variants.map(({leaves,...v})=>v),scope:'static paired leaf states and continuous straight body envelope; no synchronized runtime or hinge animation'};
}

export function planBuilderCExteriorDoorOverlay(bp,api){const plan=planPairedEntrance(bp,api,RELEASED_BODY);return {...plan,originalId:bp.id,quotaDelta:0,sourceOnly:true,livePlaced:false,doorLeaves:plan.leaves.map(l=>({...l,closedState:{open:false},openState:{open:true}}))};}
