// EN41 additive same-ID geometry successors. Original EN40 bytes remain immutable.
import {getEn40Buildings} from './en40-buildings.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
const sorted=voxels=>voxels.sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x);
const sitesById=Object.freeze({'r2:magic-shop:mountain:medium:03':[[38,13],[34,18],[56,30],[16,44]],'r2:bakery:desert:medium:02':[[57,25],[18,17],[42,56],[15,11]]});
function reachable(bp,voxels){
 const m=new Map(voxels.map(v=>[key(v.x,v.y,v.z),v])),floor=voxels.filter(v=>v.kind==='floor');
 const walk=(x,z)=>m.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(key(x,y,z)));
 const e=bp.openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([key(e.x,1,e.z)]);
 if(!walk(e.x,e.z))throw Error('blocked entry');
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i][0]+dx,z=q[i][1]+dz,k=key(x,1,z);if(walk(x,z)&&!seen.has(k)){seen.add(k);q.push([x,z]);}}
 if(!floor.every(v=>!walk(v.x,v.z)||seen.has(key(v.x,1,v.z)))||![...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window')].every(t=>seen.has(key(t.x,1,t.z))))throw Error('successor disconnects route');
 return seen.size;
}
export function relocateEn40Starcrag(bp){
 if(bp.id!=='r2:magic-shop:mountain:medium:03')throw Error('unassigned relocation');
 const from=[62,2,46],to=[62,2,41],m=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v]));
 const v=m.get(key(...from));if(v?.material!=='pack4:057'||v.role!=='storage'||m.has(key(...to))||m.get(key(62,1,41))?.kind!=='floor')throw Error('unexpected source');
 m.delete(key(...from));m.set(key(...to),{...v,x:to[0],y:to[1],z:to[2]});
 const voxels=sorted([...m.values()]),reach=reachable(bp,voxels);if(reach!==1613||voxels.length!==9639)throw Error('relocation changed source contract');
 return {...bp,voxels,fixtureRelocation:{originalId:bp.id,from,to,reachable:reach,quotaDelta:0,sourceOnly:true}};
}
export function getEn40RelocatedBuildings(){const [a,b]=getEn40Buildings();return [relocateEn40Starcrag(a),b];}
export function auditEn41Bearing(bp){
 const m=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),f=bp.voxels.filter(v=>v.kind==='floor');
 const supports=f.filter(v=>m.get(key(v.x,0,v.z))?.material==='pack1:002'&&[1,2,3,4,5,6].every(y=>m.get(key(v.x,y,v.z))?.material==='pack2:013'));
 if(!supports.length)throw Error('no grounded support');
 const ds=f.map(v=>Math.min(...supports.map(s=>Math.abs(s.x-v.x)+Math.abs(s.z-v.z))));
 return {max:Math.max(...ds),over5:ds.filter(n=>n>5).length,over8:ds.filter(n=>n>8).length};
}
export function reinforceEn40ForEn41(bp){
 const sites=sitesById[bp.id];if(!sites)throw Error('unassigned reinforcement');
 if(bp.id==='r2:magic-shop:mountain:medium:03'&&!bp.fixtureRelocation)throw Error('required relocation absent');
 const before=auditEn41Bearing(bp),m=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),added=[];
 for(const [x,z] of sites){
  if(m.get(key(x,0,z))?.material!=='pack1:002'||[1,6].some(y=>m.get(key(x,y,z))?.material!=='pack2:013'))throw Error('missing bearing path');
  for(let y=2;y<=5;y++){if(m.has(key(x,y,z)))throw Error('occupied pier');const v={x,y,z,kind:'wall',material:'pack2:013',role:'EN41 reinforced bearing pier'};m.set(key(x,y,z),v);added.push(v);}
 }
 const voxels=sorted([...m.values()]),reach=reachable(bp,voxels),after=auditEn41Bearing({...bp,voxels});
 if(after.over5>=before.over5||after.max>before.max)throw Error('bearing did not improve');
 return {...bp,voxels,sourceSupportAudits:[...bp.sourceSupportAudits,...sites.map(([x,z])=>({x,z,roofElevation:6}))],reinforcement:{originalId:bp.id,sourceOnly:true,quotaDelta:0,sites,added,reachable:reach,before,after,scope:'grounded full-oak contact and Manhattan distance; no load/strength certification'}};
}
export function getEn40En41EffectiveBuildings(){return getEn40RelocatedBuildings().map(reinforceEn40ForEn41);}
