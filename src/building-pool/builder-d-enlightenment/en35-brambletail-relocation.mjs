// EN35 bounded same-ID Brambletail storage relocation; original untouched.
import {getEn34Buildings} from './en34-buildings.mjs';
export function repairBrambletail(bp){
 if(bp.id!=='r2:pet-shop:temperate:small:04')throw Error('unassigned');
 const old=bp.voxels.find(v=>v.x===14&&v.y===2&&v.z===36);
 if(old?.material!=='pack4:057'||old.kind!=='fixture'||bp.voxels.some(v=>v.x===16&&[2,3,4].includes(v.y)&&v.z===38)||!bp.voxels.some(v=>v.x===16&&v.y===1&&v.z===38&&v.kind==='floor'))throw Error('unexpected source or occupied destination');
 return {...bp,voxels:bp.voxels.map(v=>v===old?{...v,x:16,z:38}:v).sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),fixtureRelocation:{originalId:bp.id,from:[14,2,36],to:[16,2,38],sourceOnly:true,quotaDelta:0}};
}
export function getEn34EffectiveBuildings(){return getEn34Buildings().map(b=>b.id==='r2:pet-shop:temperate:small:04'?repairBrambletail(b):b);}
