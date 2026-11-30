// EN39 same-ID Frostmill storage relocation, original unchanged.
import {getEn38Buildings} from './en38-buildings.mjs';
export function repairFrostmill(bp){
 if(bp.id!=='r2:bakery:mountain:medium:03')throw Error('unassigned');
 const old=bp.voxels.find(v=>v.x===34&&v.y===2&&v.z===45);
 if(old?.material!=='pack4:057'||old.kind!=='fixture'||bp.voxels.some(v=>v.x===27&&[2,3,4].includes(v.y)&&v.z===45)||!bp.voxels.some(v=>v.x===27&&v.y===1&&v.z===45&&v.kind==='floor'))throw Error('unexpected source or occupied destination');
 return {...bp,voxels:bp.voxels.map(v=>v===old?{...v,x:27,z:45}:v).sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),fixtureRelocation:{originalId:bp.id,from:[34,2,45],to:[27,2,45],sourceOnly:true,quotaDelta:0}};
}
export function getEn38EffectiveBuildings(){return getEn38Buildings().map(b=>b.id==='r2:bakery:mountain:medium:03'?repairFrostmill(b):b);}
