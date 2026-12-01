import {getBuilderASession43} from './session43-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
import {auditResidualAlternatives} from './session27-residual-alternatives.mjs';
const PLANS=[
  {
    "id": "r2:pet-shop:mountain:medium:04",
    "primary": [
      {
        "x": 41,
        "z": 43,
        "roofElevation": 6
      },
      {
        "x": 17,
        "z": 16,
        "roofElevation": 6
      },
      {
        "x": 46,
        "z": 45,
        "roofElevation": 6
      },
      {
        "x": 21,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 46,
        "z": 26,
        "roofElevation": 6
      },
      {
        "x": 25,
        "z": 35,
        "roofElevation": 6
      },
      {
        "x": 51,
        "z": 42,
        "roofElevation": 6
      },
      {
        "x": 38,
        "z": 46,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 48,
        "z": 18,
        "roofElevation": 6
      }
    ],
    "before": 122,
    "priorResidual": 5,
    "residual": 0,
    "cells": 7840,
    "originalCells": 7804,
    "cross": 19136,
    "pierChecks": 15120,
    "doorChecks": 36,
    "fixtureDoorChecks": 420,
    "rejected": [],
    "walk": 1351
  },
  {
    "id": "r2:magic-shop:temperate:large:03",
    "primary": [
      {
        "x": 76,
        "z": 32,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 40,
        "roofElevation": 6
      },
      {
        "x": 71,
        "z": 56,
        "roofElevation": 6
      },
      {
        "x": 34,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 22,
        "z": 15,
        "roofElevation": 6
      },
      {
        "x": 19,
        "z": 41,
        "roofElevation": 6
      },
      {
        "x": 77,
        "z": 44,
        "roofElevation": 6
      },
      {
        "x": 52,
        "z": 45,
        "roofElevation": 6
      },
      {
        "x": 76,
        "z": 51,
        "roofElevation": 6
      },
      {
        "x": 67,
        "z": 59,
        "roofElevation": 6
      },
      {
        "x": 72,
        "z": 62,
        "roofElevation": 6
      },
      {
        "x": 58,
        "z": 63,
        "roofElevation": 6
      },
      {
        "x": 46,
        "z": 13,
        "roofElevation": 6
      },
      {
        "x": 43,
        "z": 16,
        "roofElevation": 6
      },
      {
        "x": 26,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 37,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 31,
        "z": 18,
        "roofElevation": 6
      },
      {
        "x": 18,
        "z": 30,
        "roofElevation": 6
      },
      {
        "x": 22,
        "z": 36,
        "roofElevation": 6
      },
      {
        "x": 18,
        "z": 47,
        "roofElevation": 6
      },
      {
        "x": 56,
        "z": 47,
        "roofElevation": 6
      },
      {
        "x": 78,
        "z": 55,
        "roofElevation": 6
      },
      {
        "x": 61,
        "z": 59,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 39,
        "z": 44,
        "roofElevation": 6
      },
      {
        "x": 73,
        "z": 30,
        "roofElevation": 6
      }
    ],
    "before": 320,
    "priorResidual": 7,
    "residual": 0,
    "cells": 14941,
    "originalCells": 14841,
    "cross": 65390,
    "pierChecks": 63300,
    "doorChecks": 100,
    "fixtureDoorChecks": 633,
    "rejected": [],
    "walk": 2754
  }
];
export function getBuilderASession45SupportSuccessors(){return getBuilderASession43().map(bp=>{const p=PLANS.find(x=>x.id===bp.id),r=reinforceDeck(bp);if(!p||JSON.stringify(r.posts)!==JSON.stringify(p.primary)||r.afterBeyondTarget!==p.priorResidual)throw Error('S45 parent drift');const v=r.blueprint,m=new Map(v.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const a of p.alternate)for(let y=2;y<=5;y++){const k=[a.x,y,a.z].join(',');if(m.has(k))throw Error('occupied alternate');m.set(k,{x:a.x,y,z:a.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}const b={...v,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...v.sourceSupportAudits,...p.alternate],structuralSupportSuccessor:{sameId:bp.id,quotaDelta:0,designTargetDistance:5,physicalLoadCapacityQualified:false,priorEffectiveCells:bp.voxels.length,primaryPosts:p.primary,alternatePosts:p.alternate}};if(b.voxels.length!==p.cells||auditResidualAlternatives(b).residual.length!==0)throw Error('S45 successor drift');return b;});}
