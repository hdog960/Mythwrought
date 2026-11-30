// EN18 same-ID source-only relocation: preserve original source and all non-fixture geometry.
import {getEn18Buildings} from './en18-buildings.mjs';
export function repairBramblepage(bp){
 if(bp.id!=='r2:bookshop:temperate:small:04')throw Error('unassigned identity');
 const at=(x,y,z)=>bp.voxels.find(v=>v.x===x&&v.y===y&&v.z===z);
 const old=at(28,2,15);
 if(old?.kind!=='fixture'||old.role!=='catalog-table'||old.material!=='pack4:059'||at(25,2,12)||at(25,1,12)?.material!=='pack2:013')throw Error('source mismatch');
 const moved={...old,x:25,z:12};
 return {...bp,voxels:bp.voxels.map(v=>v===old?moved:v).sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),fixtureRelocation:{originalId:bp.id,removed:[old],added:[moved],quotaDelta:0,sourceOnly:true}};
}
export function getEn18EffectiveBuildings(){return getEn18Buildings().map(b=>b.id==='r2:bookshop:temperate:small:04'?repairBramblepage(b):b);}
