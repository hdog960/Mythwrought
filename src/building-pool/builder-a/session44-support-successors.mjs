import {getBuilderASession42} from './session42-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
import {auditResidualAlternatives} from './session27-residual-alternatives.mjs';
const PLANS=[
  {
    "id": "r2:general-store:mountain:large:03",
    "primary": [
      {
        "x": 63,
        "z": 23,
        "roofElevation": 6
      },
      {
        "x": 53,
        "z": 25,
        "roofElevation": 6
      },
      {
        "x": 31,
        "z": 47,
        "roofElevation": 6
      },
      {
        "x": 20,
        "z": 16,
        "roofElevation": 6
      },
      {
        "x": 28,
        "z": 38,
        "roofElevation": 6
      },
      {
        "x": 48,
        "z": 50,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 56,
        "roofElevation": 6
      },
      {
        "x": 28,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 31,
        "z": 31,
        "roofElevation": 6
      },
      {
        "x": 33,
        "z": 40,
        "roofElevation": 6
      },
      {
        "x": 27,
        "z": 50,
        "roofElevation": 6
      },
      {
        "x": 59,
        "z": 50,
        "roofElevation": 6
      },
      {
        "x": 24,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 51,
        "z": 20,
        "roofElevation": 6
      },
      {
        "x": 48,
        "z": 23,
        "roofElevation": 6
      },
      {
        "x": 68,
        "z": 24,
        "roofElevation": 6
      },
      {
        "x": 44,
        "z": 26,
        "roofElevation": 6
      },
      {
        "x": 65,
        "z": 27,
        "roofElevation": 6
      },
      {
        "x": 36,
        "z": 30,
        "roofElevation": 6
      },
      {
        "x": 50,
        "z": 46,
        "roofElevation": 6
      },
      {
        "x": 76,
        "z": 52,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 52,
        "z": 47,
        "roofElevation": 6
      }
    ],
    "before": 360,
    "priorResidual": 1,
    "residual": 0,
    "cells": 13087,
    "originalCells": 12999,
    "cross": 39390,
    "pierChecks": 51304,
    "doorChecks": 88,
    "fixtureDoorChecks": 583,
    "rejected": [],
    "walk": 2413
  },
  {
    "id": "r2:bakery:temperate:large:03",
    "primary": [
      {
        "x": 20,
        "z": 19,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 19,
        "roofElevation": 6
      },
      {
        "x": 72,
        "z": 26,
        "roofElevation": 6
      },
      {
        "x": 49,
        "z": 27,
        "roofElevation": 6
      },
      {
        "x": 72,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 23,
        "z": 23,
        "roofElevation": 6
      },
      {
        "x": 39,
        "z": 26,
        "roofElevation": 6
      },
      {
        "x": 20,
        "z": 27,
        "roofElevation": 6
      },
      {
        "x": 29,
        "z": 55,
        "roofElevation": 6
      },
      {
        "x": 55,
        "z": 55,
        "roofElevation": 6
      },
      {
        "x": 19,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 69,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 77,
        "z": 22,
        "roofElevation": 6
      },
      {
        "x": 45,
        "z": 25,
        "roofElevation": 6
      },
      {
        "x": 54,
        "z": 28,
        "roofElevation": 6
      },
      {
        "x": 68,
        "z": 28,
        "roofElevation": 6
      },
      {
        "x": 36,
        "z": 29,
        "roofElevation": 6
      },
      {
        "x": 16,
        "z": 30,
        "roofElevation": 6
      },
      {
        "x": 54,
        "z": 46,
        "roofElevation": 6
      },
      {
        "x": 38,
        "z": 54,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 16,
        "z": 12,
        "roofElevation": 6
      }
    ],
    "before": 274,
    "priorResidual": 1,
    "residual": 0,
    "cells": 12142,
    "originalCells": 12058,
    "cross": 33366,
    "pierChecks": 47460,
    "doorChecks": 84,
    "fixtureDoorChecks": 565,
    "rejected": [],
    "walk": 2174
  }
];
export function getBuilderASession44SupportSuccessors(){return getBuilderASession42().map(bp=>{const p=PLANS.find(x=>x.id===bp.id),r=reinforceDeck(bp);if(!p||JSON.stringify(r.posts)!==JSON.stringify(p.primary)||r.afterBeyondTarget!==p.priorResidual)throw Error('S44 parent drift');const v=r.blueprint,m=new Map(v.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const a of p.alternate)for(let y=2;y<=5;y++){const k=[a.x,y,a.z].join(',');if(m.has(k))throw Error('occupied alternate');m.set(k,{x:a.x,y,z:a.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}const b={...v,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...v.sourceSupportAudits,...p.alternate],structuralSupportSuccessor:{sameId:bp.id,quotaDelta:0,designTargetDistance:5,physicalLoadCapacityQualified:false,priorEffectiveCells:bp.voxels.length,primaryPosts:p.primary,alternatePosts:p.alternate}};if(b.voxels.length!==p.cells||auditResidualAlternatives(b).residual.length!==0)throw Error('S44 successor drift');return b;});}
