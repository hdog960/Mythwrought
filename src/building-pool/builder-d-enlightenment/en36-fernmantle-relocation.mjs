// EN36 bounded same-ID Fernmantle display relocation; original untouched.
import {getEn35Buildings} from './en35-buildings.mjs';
export function repairFernmantle(bp){
 if(bp.id!=='r2:pet-shop:enchanted-forest:small:01')throw Error('unassigned');
 const old=bp.voxels.find(v=>v.x===32&&v.y===2&&v.z===20);
 if(old?.material!=='pack5:087'||old.kind!=='fixture'||bp.voxels.some(v=>v.x===37&&[2,3,4].includes(v.y)&&v.z===20)||!bp.voxels.some(v=>v.x===37&&v.y===1&&v.z===20&&v.kind==='floor'))throw Error('unexpected source or occupied destination');
 return {...bp,voxels:bp.voxels.map(v=>v===old?{...v,x:37,z:20}:v).sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),fixtureRelocation:{originalId:bp.id,from:[32,2,20],to:[37,2,20],sourceOnly:true,quotaDelta:0}};
}
export function getEn35EffectiveBuildings(){return getEn35Buildings().map(b=>b.id==='r2:pet-shop:enchanted-forest:small:01'?repairFernmantle(b):b);}
