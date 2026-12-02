import {getEn32Buildings} from './en32-buildings.mjs';
export function repairSaffronflintWorkspace(bp){
 if(bp.id!=='r2:bakery:desert:small:03')throw Error('unassigned');
 const old=bp.voxels.find(v=>v.x===26&&v.y===2&&v.z===18);
 if(old?.material!=='pack5:091'||old.kind!=='fixture')throw Error('unexpected original workspace');
 if(bp.voxels.some(v=>v.x===35&&[2,3,4].includes(v.y)&&v.z===19)||!bp.voxels.some(v=>v.x===35&&v.y===1&&v.z===19&&v.kind==='floor'))throw Error('invalid new seat');
 return {...bp,voxels:bp.voxels.map(v=>v===old?{...v,x:35,z:19}:v).sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),fixtureRelocation:{originalId:bp.id,from:[26,2,18],to:[35,2,19],quotaDelta:0,sourceOnly:true}};
}
export function getEn32EffectiveBuildings(){return getEn32Buildings().map(b=>b.id==='r2:bakery:desert:small:03'?repairSaffronflintWorkspace(b):b);}
