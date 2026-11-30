// Isolated D adaptation of actual C S06 paired entrance planner (blob 6b2bac1410079ee938a5eeb1d366d145d928037a), itself derived from A. No cross-owner imports or writes.
import {getEn11Buildings} from './en11-buildings.mjs';
import {getEn12Buildings} from './en12-buildings.mjs';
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


const key=(x,y,z)=>[x,y,z].join(',');
export function reinforceEn12(bp){
 const sites=bp.id==='r2:market-square:desert:medium:02'?[[11,22],[24,36]]:bp.id==='r2:bookshop:enchanted-forest:small:01'?[[34,25],[8,16]]:null;
 if(!sites)throw Error('unassigned reinforcement');
 const map=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),added=[];
 for(const [x,z] of sites){
  if(map.get(key(x,0,z))?.material!=='pack1:002'||map.get(key(x,1,z))?.material!=='pack2:013'||map.get(key(x,6,z))?.material!=='pack2:013')throw Error('missing bearing path');
  for(let y=2;y<=5;y++){if(map.has(key(x,y,z)))throw Error('occupied pier');const v={x,y,z,kind:'wall',material:'pack2:013',role:'EN12 reinforced bearing pier'};map.set(key(x,y,z),v);added.push(v);}
 }
 const walk=(x,z)=>map.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!map.has(key(x,y,z)));
 const a=bp.openings.find(o=>o.type==='entrance'),q=[[a.x,a.z]],seen=new Set([a.x+','+a.z]);
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i][0]+dx,z=q[i][1]+dz,k=x+','+z;if(walk(x,z)&&!seen.has(k)){seen.add(k);q.push([x,z]);}}
 for(const v of bp.voxels.filter(v=>v.kind==='floor'))if(walk(v.x,v.z)&&!seen.has(v.x+','+v.z))throw Error('pier disconnects floor');
 for(const t of [...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window')])if(!seen.has(t.x+','+t.z))throw Error('pier blocks target');
 return {...bp,voxels:[...map.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...sites.map(([x,z])=>({x,z,roofElevation:6}))],reinforcement:{originalId:bp.id,quotaDelta:0,added,sites,reachable:seen.size,sourceOnly:true}};
}
export function getEn12ReinforcedBuildings(){return getEn12Buildings().map(reinforceEn12);}
export function getEn12DoorPlans(api){return [...getEn11Buildings(),...getEn12ReinforcedBuildings()].map(bp=>({...planPairedEntrance(bp,api,RELEASED_BODY),originalId:bp.id,sourceOnly:true,livePlaced:false,quotaDelta:0}));}
export function lintelContactPaths(bp,api){
 const map=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),full=v=>v?.material==='pack2:013',fullOak=api.resolvePack2BuilderAsset('pack2:013',0).shape.boxes.some(b=>b.join(',')==='0,0,0,1,1,1');
 if(!fullOak)throw Error('not full oak');
 const bearing=(x,z,y)=>map.get(key(x,0,z))?.material==='pack1:002'&&Array.from({length:y},(_,i)=>i+1).every(i=>full(map.get(key(x,i,z))));
 return bp.openings.map(o=>{const y=o.type==='window'?4:5,paths=[];if(!full(map.get(key(o.x,y,o.z))))throw Error('missing lintel');for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){let chain=[];for(let step=1;step<=4;step++){const x=o.x+dx*step,z=o.z+dz*step;if(!full(map.get(key(x,y,z))))break;chain.push([x,y,z]);if(bearing(x,z,y)){paths.push(chain);break;}}}return {at:[o.x,y,o.z],type:o.type,paths,scope:'full-face oak contact paths only, not load or strength'};});
}
