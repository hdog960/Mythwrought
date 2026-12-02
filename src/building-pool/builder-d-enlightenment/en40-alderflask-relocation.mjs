// EN40 bounded same-ID Alderflask storage relocation; original untouched.
import {getEn39Buildings} from './en39-buildings.mjs';
export function repairAlderflask(bp){
 if(bp.id!=='r2:potion-shop:temperate:medium:03')throw Error('unassigned');
 const old=bp.voxels.find(v=>v.x===42&&v.y===2&&v.z===45);
 if(old?.material!=='pack4:057'||old.kind!=='fixture'||bp.voxels.some(v=>v.x===47&&[2,3,4].includes(v.y)&&v.z===45)||!bp.voxels.some(v=>v.x===47&&v.y===1&&v.z===45&&v.kind==='floor'))throw Error('unexpected source or occupied destination');
 return {...bp,voxels:bp.voxels.map(v=>v===old?{...v,x:47,z:45}:v).sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),fixtureRelocation:{originalId:bp.id,from:[42,2,45],to:[47,2,45],sourceOnly:true,quotaDelta:0}};
}
export function getEn39EffectiveBuildings(){return getEn39Buildings().map(b=>b.id==='r2:potion-shop:temperate:medium:03'?repairAlderflask(b):b);}
