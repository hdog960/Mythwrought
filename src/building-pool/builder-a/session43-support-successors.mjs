import {getBuilderASession41} from './session41-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
import {auditResidualAlternatives} from './session27-residual-alternatives.mjs';
const PLANS=[
  {
    "id": "r2:bakery:desert:large:02",
    "primary": [
      {
        "x": 22,
        "z": 16,
        "roofElevation": 6
      },
      {
        "x": 34,
        "z": 16,
        "roofElevation": 6
      },
      {
        "x": 20,
        "z": 36,
        "roofElevation": 6
      },
      {
        "x": 68,
        "z": 42,
        "roofElevation": 6
      },
      {
        "x": 19,
        "z": 43,
        "roofElevation": 6
      },
      {
        "x": 65,
        "z": 65,
        "roofElevation": 6
      },
      {
        "x": 26,
        "z": 18,
        "roofElevation": 6
      },
      {
        "x": 38,
        "z": 18,
        "roofElevation": 6
      },
      {
        "x": 31,
        "z": 19,
        "roofElevation": 6
      },
      {
        "x": 70,
        "z": 31,
        "roofElevation": 6
      },
      {
        "x": 67,
        "z": 36,
        "roofElevation": 6
      },
      {
        "x": 70,
        "z": 46,
        "roofElevation": 6
      },
      {
        "x": 68,
        "z": 50,
        "roofElevation": 6
      },
      {
        "x": 38,
        "z": 51,
        "roofElevation": 6
      },
      {
        "x": 47,
        "z": 51,
        "roofElevation": 6
      },
      {
        "x": 52,
        "z": 64,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 21,
        "z": 42,
        "roofElevation": 6
      }
    ],
    "before": 162,
    "priorResidual": 1,
    "residual": 0,
    "cells": 15003,
    "originalCells": 14935,
    "cross": 39128,
    "pierChecks": 44268,
    "doorChecks": 68,
    "fixtureDoorChecks": 651,
    "rejected": [],
    "walk": 2684
  },
  {
    "id": "r2:potion-shop:enchanted-forest:medium:01",
    "primary": [
      {
        "x": 33,
        "z": 15,
        "roofElevation": 6
      },
      {
        "x": 38,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 22,
        "z": 38,
        "roofElevation": 6
      },
      {
        "x": 51,
        "z": 50,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 52,
        "z": 19,
        "roofElevation": 6
      },
      {
        "x": 24,
        "z": 31,
        "roofElevation": 6
      }
    ],
    "before": 44,
    "priorResidual": 2,
    "residual": 0,
    "cells": 7550,
    "originalCells": 7526,
    "cross": 28116,
    "pierChecks": 11208,
    "doorChecks": 24,
    "fixtureDoorChecks": 467,
    "rejected": [],
    "walk": 1225
  }
];
export function getBuilderASession43SupportSuccessors(){return getBuilderASession41().map(bp=>{const p=PLANS.find(x=>x.id===bp.id),r=reinforceDeck(bp);if(!p||JSON.stringify(r.posts)!==JSON.stringify(p.primary)||r.afterBeyondTarget!==p.priorResidual)throw Error('S43 parent drift');const v=r.blueprint,m=new Map(v.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const a of p.alternate)for(let y=2;y<=5;y++){const k=[a.x,y,a.z].join(',');if(m.has(k))throw Error('occupied alternate');m.set(k,{x:a.x,y,z:a.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}const b={...v,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...v.sourceSupportAudits,...p.alternate],structuralSupportSuccessor:{sameId:bp.id,quotaDelta:0,designTargetDistance:5,physicalLoadCapacityQualified:false,priorEffectiveCells:bp.voxels.length,primaryPosts:p.primary,alternatePosts:p.alternate}};if(b.voxels.length!==p.cells||auditResidualAlternatives(b).residual.length!==0)throw Error('S43 successor drift');return b;});}
