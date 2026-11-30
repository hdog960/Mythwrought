import {getEn27Buildings} from './en27-buildings.mjs';
export function repairMintglassDisplay(bp){
 if(bp.id!=='r2:potion-shop:temperate:small:04')throw Error('unassigned');
 const old=bp.voxels.find(v=>v.x===24&&v.y===2&&v.z===24);
 if(old?.material!=='pack5:087'||old.kind!=='fixture')throw Error('unexpected original display');
 if(bp.voxels.some(v=>v.x===26&&[2,3,4].includes(v.y)&&v.z===23)||!bp.voxels.some(v=>v.x===26&&v.y===1&&v.z===23&&v.kind==='floor'))throw Error('invalid new seat');
 return {...bp,voxels:bp.voxels.map(v=>v===old?{...v,x:26,z:23}:v).sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),fixtureRelocation:{originalId:bp.id,from:[24,2,24],to:[26,2,23],quotaDelta:0,sourceOnly:true}};
}
export function getEn27EffectiveBuildings(){return getEn27Buildings().map(b=>b.id==='r2:potion-shop:temperate:small:04'?repairMintglassDisplay(b):b);}
