// EN44 immutable same-ID bearing improvements and Willowpaw residual closure.
import {getEn42Buildings} from './en42-buildings.mjs';
import {getEn41En43EffectiveBuildings} from './en43-bearing-successors.mjs';
import {auditEn41Bearing} from './en41-bearing-successors.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
const sitesById=Object.freeze({'r2:potion-shop:enchanted-forest:medium:04':[[16,16],[56,38],[13,16],[37,42],[19,8]],'r2:bakery:enchanted-forest:medium:04':[[14,37],[53,40],[32,11],[20,24],[10,37]],'r2:pet-shop:temperate:medium:03':[[43,53],[14,13]]});
export function reinforceEn44(bp){
 const sites=sitesById[bp.id];if(!sites||bp.id==='r2:pet-shop:temperate:medium:03'&&!bp.en43Bearing)throw Error('unexpected predecessor');
 const before=auditEn41Bearing(bp),m=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v])),added=[];
 for(const [x,z] of sites){
  if(m.get(k(x,0,z))?.material!=='pack1:002'||[1,6].some(y=>m.get(k(x,y,z))?.material!=='pack2:013'))throw Error('missing grounded contact');
  for(let y=2;y<=5;y++){if(m.has(k(x,y,z)))throw Error('occupied pier');const v={x,y,z,kind:'wall',material:'pack2:013',role:'EN44 bearing pier'};m.set(k(x,y,z),v);added.push(v);}
 }
 const voxels=[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x);
 const walk=(x,z)=>m.get(k(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(k(x,y,z)));
 const e=bp.openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([k(e.x,1,e.z)]);
 if(!walk(e.x,e.z))throw Error('blocked entry');
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i][0]+dx,z=q[i][1]+dz,s=k(x,1,z);if(walk(x,z)&&!seen.has(s)){seen.add(s);q.push([x,z]);}}
 if(!voxels.filter(v=>v.kind==='floor').every(v=>!walk(v.x,v.z)||seen.has(k(v.x,1,v.z)))||![...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window')].every(t=>seen.has(k(t.x,1,t.z))))throw Error('disconnected successor');
 const after=auditEn41Bearing({...bp,voxels});if(after.over5!==0||after.max>5)throw Error('residual remains');
 return {...bp,voxels,sourceSupportAudits:[...bp.sourceSupportAudits,...sites.map(([x,z])=>({x,z,roofElevation:6}))],en44Bearing:{originalId:bp.id,quotaDelta:0,sourceOnly:true,sites,added,before,after,reachable:seen.size,scope:'grounded full-oak Manhattan-distance proxy; not load certification'}};
}
export function getEn42En44EffectiveBuildings(){return getEn42Buildings().map(reinforceEn44);}
export function getEn41En44EffectiveBuildings(){return getEn41En43EffectiveBuildings().map(b=>sitesById[b.id]?reinforceEn44(b):b);}
