// EN49 immutable same-ID Moonroot fixture correction; no quota or world change.
import {getEn48Buildings} from './en48-buildings.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
export function relocateEn49Moonroot(bp){
 if(bp.id!=="r2:magic-shop:enchanted-forest:large:03")throw Error('EN49 Moonroot identity');
 const from=[83,2,60],to=[86,2,60],m=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),v=m.get(from.join());
 if(v?.material!=='pack4:057'||v.role!=='storage'||m.get(key(to[0],1,to[2]))?.kind!=='floor'||[2,3,4].some(y=>m.has(key(to[0],y,to[2]))))throw Error('EN49 relocation precondition');
 m.delete(from.join());m.set(to.join(),{...v,x:to[0],y:to[1],z:to[2]});
 const voxels=[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x);
 const walk=(x,z)=>m.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(key(x,y,z))),entry=bp.openings.find(o=>o.type==='entrance'),q=[[entry.x,entry.z]],seen=new Set([key(entry.x,1,entry.z)]);
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){let x=q[i][0]+dx,z=q[i][1]+dz,k=key(x,1,z);if(walk(x,z)&&!seen.has(k)){seen.add(k);q.push([x,z]);}}
 if(!voxels.filter(v=>v.kind==='floor').every(v=>!walk(v.x,v.z)||seen.has(key(v.x,1,v.z)))||![...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window')].every(v=>seen.has(key(v.x,1,v.z))))throw Error('EN49 route disconnected');
 return {...bp,voxels,en49FixtureRelocation:{from,to,quotaDelta:0,sourceOnly:true,reachable:seen.size}};
}
export function getEn48En49EffectiveBuildings(){return getEn48Buildings().map(b=>b.id==="r2:magic-shop:enchanted-forest:large:03"?relocateEn49Moonroot(b):b);}
