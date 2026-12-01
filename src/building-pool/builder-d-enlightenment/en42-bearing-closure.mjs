// EN42 residual closure, additive to the immutable EN41 effective version.
import {getEn40En41EffectiveBuildings,auditEn41Bearing} from './en41-bearing-successors.mjs';
const k=(x,y,z)=>[x,y,z].join(',');
const sitesById=Object.freeze({'r2:magic-shop:mountain:medium:03':[[34,26],[23,26],[45,26]],'r2:bakery:desert:medium:02':[[58,31],[37,19],[12,11],[59,31],[46,53]]});
export function closeEn42ResidualBearing(bp){
 const sites=sitesById[bp.id];if(!sites||!bp.reinforcement)throw Error('unexpected predecessor');
 const before=auditEn41Bearing(bp),m=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v])),added=[];
 for(const [x,z] of sites){
  if(m.get(k(x,0,z))?.material!=='pack1:002'||[1,6].some(y=>m.get(k(x,y,z))?.material!=='pack2:013'))throw Error('missing grounded contact');
  for(let y=2;y<=5;y++){if(m.has(k(x,y,z)))throw Error('occupied pier');const v={x,y,z,kind:'wall',material:'pack2:013',role:'EN42 residual bearing pier'};m.set(k(x,y,z),v);added.push(v);}
 }
 const voxels=[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x);
 const walk=(x,z)=>m.get(k(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(k(x,y,z)));
 const e=bp.openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([k(e.x,1,e.z)]);
 if(!walk(e.x,e.z))throw Error('blocked entry');
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i][0]+dx,z=q[i][1]+dz,s=k(x,1,z);if(walk(x,z)&&!seen.has(s)){seen.add(s);q.push([x,z]);}}
 if(!voxels.filter(v=>v.kind==='floor').every(v=>!walk(v.x,v.z)||seen.has(k(v.x,1,v.z)))||![...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window')].every(t=>seen.has(k(t.x,1,t.z))))throw Error('disconnected successor');
 const after=auditEn41Bearing({...bp,voxels});if(after.over5!==0||after.max>5)throw Error('residual remains');
 return {...bp,voxels,sourceSupportAudits:[...bp.sourceSupportAudits,...sites.map(([x,z])=>({x,z,roofElevation:6}))],residualBearing:{originalId:bp.id,quotaDelta:0,sourceOnly:true,sites,added,before,after,reachable:seen.size,scope:'grounded full-oak Manhattan-distance proxy; not strength certification'}};
}
export function getEn40En42EffectiveBuildings(){return getEn40En41EffectiveBuildings().map(closeEn42ResidualBearing);}
