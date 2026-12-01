// EN51 frozen immutable additive bearing successors. Independent actual producer qualification in EN51_BEARING.json.
import {getEn50BearingSuccessors} from './en50-bearing-successors.mjs';
const sitesById=Object.freeze({"r2:pet-shop:enchanted-forest:large:03":[[38,53],[17,60],[69,57],[91,57],[22,61],[56,61],[67,67],[33,77],[44,80]],"r2:bakery:desert:large:01":[[51,67],[19,66],[43,66],[37,72],[43,77]]});
const key=(x,y,z)=>[x,y,z].join(','),dirs=[[0,-1],[1,0],[0,1],[-1,0]];
export function reinforceEn51(bp){
 const sites=sitesById[bp.id];if(!sites||!bp.en50Bearing)throw Error('unexpected predecessor');
 const m=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),added=[];
 for(const [x,z] of sites){if(m.get(key(x,0,z))?.material!=='pack1:002'||[1,6].some(y=>m.get(key(x,y,z))?.material!=='pack2:013'))throw Error('bearing contact');for(let y=2;y<=5;y++){const k=key(x,y,z);if(m.has(k))throw Error('occupied pier');const v={x,y,z,kind:'wall',material:'pack2:013',role:'EN51 bearing pier'};m.set(k,v);added.push(v);}}
 const voxels=[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),walk=(x,z)=>m.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(key(x,y,z))),e=bp.openings.find(o=>o.type==='entrance'),q=[[e.x,e.z]],seen=new Set([key(e.x,1,e.z)]);if(!walk(e.x,e.z))throw Error('entry blocked');for(let i=0;i<q.length;i++)for(const [dx,dz] of dirs){const x=q[i][0]+dx,z=q[i][1]+dz,k=key(x,1,z);if(walk(x,z)&&!seen.has(k)){seen.add(k);q.push([x,z]);}}
 if(!voxels.filter(v=>v.kind==='floor').every(v=>!walk(v.x,v.z)||seen.has(key(v.x,1,v.z)))||![...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window')].every(v=>seen.has(key(v.x,1,v.z))))throw Error('route disconnected');
 return {...bp,voxels,sourceSupportAudits:[...bp.sourceSupportAudits,...sites.map(([x,z])=>({x,z,roofElevation:6}))],en51Bearing:{sites,added,quotaDelta:0,sourceOnly:true,reachable:seen.size}};
}
export function getEn51BearingSuccessors(){return getEn50BearingSuccessors().map(reinforceEn51);}
