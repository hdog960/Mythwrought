import {getEn24Buildings} from './en24-buildings.mjs';
export function relocateDunegiltCabinet(bp){
 if(bp.id!=='r2:bank:desert:medium:02')throw Error('unassigned identity');
 const at=(x,y,z)=>bp.voxels.find(v=>v.x===x&&v.y===y&&v.z===z);
 const old=at(15,2,38);
 if(old?.kind!=='fixture'||old.role!=='secure-storage'||old.material!=='pack4:057'||at(8,2,34)||at(8,1,34)?.material!=='pack2:013')throw Error('source mismatch');
 const moved={...old,x:8,z:34};
 return {...bp,voxels:bp.voxels.map(v=>v===old?moved:v).sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),fixtureRelocation:{originalId:bp.id,removed:[old],added:[moved],quotaDelta:0,sourceOnly:true}};
}
export function getEn24EffectiveBuildings(){return getEn24Buildings().map(b=>b.id==='r2:bank:desert:medium:02'?relocateDunegiltCabinet(b):b);}
