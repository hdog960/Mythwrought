import {getBuilderASession22} from './session22-commerce.mjs';
import {getBuilderASession23} from './session23-commerce.mjs';
import {getBuilderASession24} from './session24-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
const POSTS={
  "r2:general-store:temperate:large:03": [
    {
      "x": 39,
      "z": 31,
      "roofElevation": 6
    },
    {
      "x": 50,
      "z": 30,
      "roofElevation": 6
    }
  ],
  "r2:pet-shop:temperate:medium:04": [
    {
      "x": 43,
      "z": 12,
      "roofElevation": 6
    }
  ],
  "r2:potion-shop:snow:medium:02": [
    {
      "x": 13,
      "z": 37,
      "roofElevation": 6
    },
    {
      "x": 42,
      "z": 13,
      "roofElevation": 6
    }
  ]
};
export function getBuilderASession27ResidualParents(){return [getBuilderASession22().find(v=>v.category==='general-store'),getBuilderASession23().find(v=>v.category==='pet-shop'),getBuilderASession24().find(v=>v.category==='potion-shop')].map(v=>reinforceDeck(v).blueprint);}
export function getBuilderASession27ResidualSuccessors(){
 return getBuilderASession27ResidualParents().map(bp=>{
  const posts=POSTS[bp.id],fixed=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));
  for(const p of posts)for(let y=2;y<=5;y++){const k=[p.x,y,p.z].join(',');if(fixed.has(k))throw Error('occupied alternate pier');fixed.set(k,{x:p.x,y,z:p.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}
  return {...bp,voxels:[...fixed.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...posts],structuralSupportSuccessor:{sameId:bp.id,quotaDelta:0,designTargetDistance:5,physicalLoadCapacityQualified:false,priorEffectiveCells:bp.voxels.length,alternatePosts:posts}};
 });
}
