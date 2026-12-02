import {getBuilderASession40} from './session40-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
import {auditResidualAlternatives} from './session27-residual-alternatives.mjs';
const PLANS=[
  {
    "id": "r2:bakery:mountain:medium:04",
    "primary": [
      {
        "x": 16,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 27,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 51,
        "z": 32,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 18,
        "z": 38,
        "roofElevation": 6
      }
    ],
    "before": 17,
    "priorResidual": 2,
    "residual": 0,
    "cells": 6957,
    "originalCells": 6941,
    "fixtureBoxes": 457,
    "comparisons": 7312,
    "doorComparisons": 16,
    "rejected": [],
    "walk": 1123
  },
  {
    "id": "r2:potion-shop:snow:large:01",
    "primary": [
      {
        "x": 73,
        "z": 21,
        "roofElevation": 6
      },
      {
        "x": 72,
        "z": 45,
        "roofElevation": 6
      },
      {
        "x": 17,
        "z": 18,
        "roofElevation": 6
      },
      {
        "x": 76,
        "z": 49,
        "roofElevation": 6
      },
      {
        "x": 75,
        "z": 15,
        "roofElevation": 6
      },
      {
        "x": 77,
        "z": 24,
        "roofElevation": 6
      },
      {
        "x": 28,
        "z": 42,
        "roofElevation": 6
      },
      {
        "x": 55,
        "z": 65,
        "roofElevation": 6
      },
      {
        "x": 51,
        "z": 69,
        "roofElevation": 6
      },
      {
        "x": 19,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 27,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 21,
        "z": 20,
        "roofElevation": 6
      },
      {
        "x": 29,
        "z": 33,
        "roofElevation": 6
      },
      {
        "x": 26,
        "z": 36,
        "roofElevation": 6
      },
      {
        "x": 73,
        "z": 40,
        "roofElevation": 6
      },
      {
        "x": 67,
        "z": 47,
        "roofElevation": 6
      },
      {
        "x": 29,
        "z": 49,
        "roofElevation": 6
      },
      {
        "x": 45,
        "z": 51,
        "roofElevation": 6
      },
      {
        "x": 26,
        "z": 52,
        "roofElevation": 6
      },
      {
        "x": 60,
        "z": 64,
        "roofElevation": 6
      },
      {
        "x": 63,
        "z": 69,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 25,
        "z": 15,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 22,
        "roofElevation": 6
      }
    ],
    "before": 231,
    "priorResidual": 2,
    "residual": 0,
    "cells": 15400,
    "originalCells": 15308,
    "fixtureBoxes": 671,
    "comparisons": 61732,
    "doorComparisons": 92,
    "rejected": [],
    "walk": 2772
  }
];
export function getBuilderASession42SupportSuccessors(){return getBuilderASession40().map(bp=>{const p=PLANS.find(x=>x.id===bp.id),r=reinforceDeck(bp);if(!p||JSON.stringify(r.posts)!==JSON.stringify(p.primary)||r.afterBeyondTarget!==p.priorResidual)throw Error('S42 primary parent drift');const v=r.blueprint,m=new Map(v.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const a of p.alternate)for(let y=2;y<=5;y++){const k=[a.x,y,a.z].join(',');if(m.has(k))throw Error('occupied alternate');m.set(k,{x:a.x,y,z:a.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}const b={...v,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...v.sourceSupportAudits,...p.alternate],structuralSupportSuccessor:{sameId:bp.id,quotaDelta:0,designTargetDistance:5,physicalLoadCapacityQualified:false,priorEffectiveCells:bp.voxels.length,primaryPosts:p.primary,alternatePosts:p.alternate}};if(b.voxels.length!==p.cells||auditResidualAlternatives(b).residual.length!==0)throw Error('S42 successor drift');return b;});}
