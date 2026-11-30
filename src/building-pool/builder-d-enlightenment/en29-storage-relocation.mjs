import {getEn28Buildings} from './en28-buildings.mjs';
export function repairDunepawStorage(bp){
 if(bp.id!=='r2:pet-shop:desert:small:03')throw Error('unassigned');
 const old=bp.voxels.find(v=>v.x===20&&v.y===2&&v.z===28);
 if(old?.material!=='pack4:057'||old.kind!=='fixture')throw Error('unexpected original storage');
 if(bp.voxels.some(v=>v.x===22&&[2,3,4].includes(v.y)&&v.z===32)||!bp.voxels.some(v=>v.x===22&&v.y===1&&v.z===32&&v.kind==='floor'))throw Error('invalid new seat');
 return {...bp,voxels:bp.voxels.map(v=>v===old?{...v,x:22,z:32}:v).sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),fixtureRelocation:{originalId:bp.id,from:[20,2,28],to:[22,2,32],quotaDelta:0,sourceOnly:true}};
}
export function getEn28EffectiveBuildings(){return getEn28Buildings().map(b=>b.id==='r2:pet-shop:desert:small:03'?repairDunepawStorage(b):b);}
