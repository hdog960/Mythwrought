import {getBuilderASession33} from './session33-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
const ALTERNATES={
  "r2:general-store:enchanted-forest:large:04": [
    {
      "x": 63,
      "z": 43,
      "roofElevation": 6
    }
  ]
};
export function getBuilderASession35SupportSuccessors(){return getBuilderASession33().map(bp=>{const r=reinforceDeck(bp),v=r.blueprint,posts=ALTERNATES[bp.id]??[],fixed=new Map(v.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const p of posts)for(let y=2;y<=5;y++){const k=[p.x,y,p.z].join(',');if(fixed.has(k))throw Error('occupied alternate pier');fixed.set(k,{x:p.x,y,z:p.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}return {...v,voxels:[...fixed.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...v.sourceSupportAudits,...posts],structuralSupportSuccessor:{...v.structuralSupportSuccessor,alternatePosts:posts,priorEffectiveCells:v.voxels.length}};});}
