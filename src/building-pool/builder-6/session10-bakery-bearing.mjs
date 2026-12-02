import {getBuilder6Session04Originals} from './session04-bakeries.mjs';
export const S10_BEARING_PLANS={
  "r2:bakery:temperate:large:05": [],
  "r2:bakery:snow:large:03": []
};
export function getBuilder6Session10BakeryBearingCandidates(){return getBuilder6Session04Originals().map(bp=>{let plan=S10_BEARING_PLANS[bp.id],map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v])),added=[];for(let {x,z} of plan){if(map.get([x,0,z].join(','))?.material!=='pack1:002'||map.get([x,1,z].join(','))?.material!=='pack2:013'||map.get([x,6,z].join(','))?.material!=='pack2:013')throw Error('bearing chain');for(let y=2;y<=5;y++){let k=[x,y,z].join(',');if(map.has(k))throw Error('occupied');let v={x,y,z,kind:'wall',material:'pack2:013',role:'S10 bounded bearing candidate'};map.set(k,v);added.push(v)}}return {...bp,voxels:[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...plan.map(({x,z})=>({x,z,roofElevation:6}))]}})}
