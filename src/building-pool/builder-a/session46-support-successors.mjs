import {getBuilderASession44} from './session44-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
import {auditResidualAlternatives} from './session27-residual-alternatives.mjs';
const PLANS=[
  {
    "id": "r2:magic-shop:mountain:medium:04",
    "primary": [
      {
        "x": 15,
        "z": 19,
        "roofElevation": 6
      },
      {
        "x": 55,
        "z": 29,
        "roofElevation": 6
      },
      {
        "x": 44,
        "z": 39,
        "roofElevation": 6
      },
      {
        "x": 39,
        "z": 45,
        "roofElevation": 6
      },
      {
        "x": 56,
        "z": 19,
        "roofElevation": 6
      },
      {
        "x": 19,
        "z": 21,
        "roofElevation": 6
      },
      {
        "x": 54,
        "z": 23,
        "roofElevation": 6
      },
      {
        "x": 35,
        "z": 25,
        "roofElevation": 6
      }
    ],
    "alternate": [],
    "before": 94,
    "priorResidual": 0,
    "residual": 0,
    "cells": 8756,
    "originalCells": 8724,
    "cross": 37544,
    "pierChecks": 14880,
    "doorChecks": 32,
    "fixtureDoorChecks": 465,
    "rejected": [],
    "walk": 1532
  },
  {
    "id": "r2:potion-shop:desert:large:02",
    "primary": [
      {
        "x": 21,
        "z": 18,
        "roofElevation": 6
      },
      {
        "x": 20,
        "z": 45,
        "roofElevation": 6
      },
      {
        "x": 73,
        "z": 52,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 19,
        "roofElevation": 6
      },
      {
        "x": 24,
        "z": 50,
        "roofElevation": 6
      },
      {
        "x": 25,
        "z": 22,
        "roofElevation": 6
      },
      {
        "x": 76,
        "z": 27,
        "roofElevation": 6
      },
      {
        "x": 72,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 68,
        "z": 18,
        "roofElevation": 6
      },
      {
        "x": 21,
        "z": 25,
        "roofElevation": 6
      },
      {
        "x": 43,
        "z": 26,
        "roofElevation": 6
      },
      {
        "x": 68,
        "z": 30,
        "roofElevation": 6
      },
      {
        "x": 22,
        "z": 40,
        "roofElevation": 6
      },
      {
        "x": 22,
        "z": 55,
        "roofElevation": 6
      },
      {
        "x": 44,
        "z": 55,
        "roofElevation": 6
      },
      {
        "x": 77,
        "z": 55,
        "roofElevation": 6
      },
      {
        "x": 75,
        "z": 62,
        "roofElevation": 6
      },
      {
        "x": 78,
        "z": 21,
        "roofElevation": 6
      },
      {
        "x": 47,
        "z": 24,
        "roofElevation": 6
      },
      {
        "x": 73,
        "z": 31,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 44,
        "roofElevation": 6
      },
      {
        "x": 16,
        "z": 47,
        "roofElevation": 6
      },
      {
        "x": 53,
        "z": 54,
        "roofElevation": 6
      },
      {
        "x": 69,
        "z": 54,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 45,
        "z": 64,
        "roofElevation": 6
      }
    ],
    "before": 501,
    "priorResidual": 1,
    "residual": 0,
    "cells": 17698,
    "originalCells": 17598,
    "cross": 41890,
    "pierChecks": 66100,
    "doorChecks": 100,
    "fixtureDoorChecks": 661,
    "rejected": [],
    "walk": 3301
  }
];
export function getBuilderASession46SupportSuccessors(){return getBuilderASession44().map(bp=>{const p=PLANS.find(x=>x.id===bp.id),r=reinforceDeck(bp);if(!p||JSON.stringify(r.posts)!==JSON.stringify(p.primary)||r.afterBeyondTarget!==p.priorResidual)throw Error('S46 parent drift');const v=r.blueprint,m=new Map(v.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const a of p.alternate)for(let y=2;y<=5;y++){const k=[a.x,y,a.z].join(',');if(m.has(k))throw Error('occupied alternate');m.set(k,{x:a.x,y,z:a.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}const b={...v,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...v.sourceSupportAudits,...p.alternate],structuralSupportSuccessor:{sameId:bp.id,quotaDelta:0,designTargetDistance:5,physicalLoadCapacityQualified:false,priorEffectiveCells:bp.voxels.length,primaryPosts:p.primary,alternatePosts:p.alternate}};if(b.voxels.length!==p.cells||auditResidualAlternatives(b).residual.length!==0)throw Error('S46 successor drift');return b;});}
