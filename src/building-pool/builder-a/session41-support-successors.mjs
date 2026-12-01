import {getBuilderASession39} from './session39-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
import {auditResidualAlternatives} from './session27-residual-alternatives.mjs';
const PLANS=[
  {
    "id": "r2:magic-shop:snow:medium:02",
    "primary": [
      {
        "x": 32,
        "z": 16,
        "roofElevation": 6
      },
      {
        "x": 36,
        "z": 31,
        "roofElevation": 6
      },
      {
        "x": 32,
        "z": 35,
        "roofElevation": 6
      },
      {
        "x": 50,
        "z": 41,
        "roofElevation": 6
      },
      {
        "x": 34,
        "z": 12,
        "roofElevation": 6
      },
      {
        "x": 37,
        "z": 15,
        "roofElevation": 6
      },
      {
        "x": 17,
        "z": 24,
        "roofElevation": 6
      },
      {
        "x": 52,
        "z": 36,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 14,
        "z": 22,
        "roofElevation": 6
      }
    ],
    "priorResidual": 1,
    "cells": 6889
  },
  {
    "id": "r2:potion-shop:temperate:medium:04",
    "primary": [],
    "alternate": [
      {
        "x": 13,
        "z": 25,
        "roofElevation": 6
      }
    ],
    "priorResidual": 4,
    "cells": 5901
  }
];
export function getBuilderASession41SupportSuccessors(){
 return getBuilderASession39().map(bp=>{
  const p=PLANS.find(x=>x.id===bp.id),r=reinforceDeck(bp);
  if(!p||JSON.stringify(r.posts)!==JSON.stringify(p.primary)||r.afterBeyondTarget!==p.priorResidual)throw Error('S41 primary parent drift');
  const v=r.blueprint,m=new Map(v.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));
  for(const a of p.alternate)for(let y=2;y<=5;y++){const k=[a.x,y,a.z].join(',');if(m.has(k))throw Error('occupied alternate');m.set(k,{x:a.x,y,z:a.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}
  const b={...v,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...v.sourceSupportAudits,...p.alternate],structuralSupportSuccessor:{sameId:bp.id,quotaDelta:0,designTargetDistance:5,physicalLoadCapacityQualified:false,priorEffectiveCells:bp.voxels.length,primaryPosts:p.primary,alternatePosts:p.alternate}};
  if(b.voxels.length!==p.cells||auditResidualAlternatives(b).residual.length!==0)throw Error('S41 successor drift');
  return b;
 });
}
