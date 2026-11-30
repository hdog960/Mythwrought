import {getEn23Buildings} from './en23-buildings.mjs';
export function correctHearthfinchOven(bp){
 if(bp.id!=='r2:bakery:temperate:small:04')throw Error('unassigned identity');
 const old=bp.voxels.filter(v=>v.role==='oven');
 if(old.length!==1||old[0].material!=='pack5:089'||[old[0].x,old[0].y,old[0].z].join(',')!=='33,2,21')throw Error('unexpected oven source');
 if(bp.voxels.some(v=>v!==old[0]&&v.material==='pack5:089'))throw Error('additional cauldron dependency');
 return {...bp,voxels:bp.voxels.map(v=>v===old[0]?{...v,material:'pack5:090'}:v),unresolvedDependencies:bp.unresolvedDependencies.map(d=>d.ref==='pack5:089'?{...d,ref:'pack5:090'}:d).sort((a,b)=>a.ref.localeCompare(b.ref)),specialistCorrection:{from:'pack5:089',to:'pack5:090',variant:'ashstone-bake-oven',sourceOnly:true,quotaDelta:0}};
}
export function getEn23EffectiveBuildings(){return getEn23Buildings().map(b=>b.id==='r2:bakery:temperate:small:04'?correctHearthfinchOven(b):b);}
