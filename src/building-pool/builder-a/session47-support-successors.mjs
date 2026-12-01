import {getBuilderASession45} from './session45-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
import {auditResidualAlternatives} from './session27-residual-alternatives.mjs';
// Exact S47 independently checked same-ID successor plans. Never mount together with original.
const PLANS=[
  {
    "id": "r2:magic-shop:enchanted-forest:large:04",
    "originalCells": 18188,
    "cells": 18300,
    "primary": [
      {
        "x": 74,
        "z": 20,
        "roofElevation": 6
      },
      {
        "x": 22,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 59,
        "z": 66,
        "roofElevation": 6
      },
      {
        "x": 78,
        "z": 24,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 29,
        "roofElevation": 6
      },
      {
        "x": 19,
        "z": 39,
        "roofElevation": 6
      },
      {
        "x": 69,
        "z": 56,
        "roofElevation": 6
      },
      {
        "x": 27,
        "z": 19,
        "roofElevation": 6
      },
      {
        "x": 17,
        "z": 44,
        "roofElevation": 6
      },
      {
        "x": 72,
        "z": 48,
        "roofElevation": 6
      },
      {
        "x": 65,
        "z": 60,
        "roofElevation": 6
      },
      {
        "x": 46,
        "z": 64,
        "roofElevation": 6
      },
      {
        "x": 42,
        "z": 68,
        "roofElevation": 6
      },
      {
        "x": 64,
        "z": 68,
        "roofElevation": 6
      },
      {
        "x": 73,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 70,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 67,
        "z": 20,
        "roofElevation": 6
      },
      {
        "x": 23,
        "z": 22,
        "roofElevation": 6
      },
      {
        "x": 68,
        "z": 31,
        "roofElevation": 6
      },
      {
        "x": 20,
        "z": 34,
        "roofElevation": 6
      },
      {
        "x": 18,
        "z": 49,
        "roofElevation": 6
      },
      {
        "x": 67,
        "z": 50,
        "roofElevation": 6
      },
      {
        "x": 73,
        "z": 58,
        "roofElevation": 6
      },
      {
        "x": 53,
        "z": 63,
        "roofElevation": 6
      },
      {
        "x": 62,
        "z": 63,
        "roofElevation": 6
      },
      {
        "x": 73,
        "z": 64,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 47,
        "z": 66,
        "roofElevation": 6
      },
      {
        "x": 70,
        "z": 57,
        "roofElevation": 6
      }
    ],
    "before": 468,
    "priorResidual": 5,
    "residual": 0,
    "cross": 81380,
    "pierChecks": 78848,
    "pierBody": 112,
    "fixtureBody": 704,
    "actualFixtureBoxes": 704,
    "fixturePlacements": [
      89,
      5
    ]
  },
  {
    "id": "r2:bakery:mountain:large:03",
    "originalCells": 16894,
    "cells": 17002,
    "primary": [
      {
        "x": 77,
        "z": 20,
        "roofElevation": 6
      },
      {
        "x": 25,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 78,
        "z": 31,
        "roofElevation": 6
      },
      {
        "x": 80,
        "z": 25,
        "roofElevation": 6
      },
      {
        "x": 19,
        "z": 42,
        "roofElevation": 6
      },
      {
        "x": 48,
        "z": 68,
        "roofElevation": 6
      },
      {
        "x": 19,
        "z": 18,
        "roofElevation": 6
      },
      {
        "x": 30,
        "z": 19,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 34,
        "roofElevation": 6
      },
      {
        "x": 81,
        "z": 53,
        "roofElevation": 6
      },
      {
        "x": 21,
        "z": 14,
        "roofElevation": 6
      },
      {
        "x": 34,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 22,
        "z": 21,
        "roofElevation": 6
      },
      {
        "x": 72,
        "z": 21,
        "roofElevation": 6
      },
      {
        "x": 82,
        "z": 21,
        "roofElevation": 6
      },
      {
        "x": 82,
        "z": 29,
        "roofElevation": 6
      },
      {
        "x": 21,
        "z": 33,
        "roofElevation": 6
      },
      {
        "x": 17,
        "z": 46,
        "roofElevation": 6
      },
      {
        "x": 40,
        "z": 49,
        "roofElevation": 6
      },
      {
        "x": 19,
        "z": 50,
        "roofElevation": 6
      },
      {
        "x": 36,
        "z": 52,
        "roofElevation": 6
      },
      {
        "x": 79,
        "z": 58,
        "roofElevation": 6
      },
      {
        "x": 50,
        "z": 64,
        "roofElevation": 6
      },
      {
        "x": 59,
        "z": 64,
        "roofElevation": 6
      },
      {
        "x": 44,
        "z": 70,
        "roofElevation": 6
      },
      {
        "x": 52,
        "z": 70,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 82,
        "z": 57,
        "roofElevation": 6
      }
    ],
    "before": 344,
    "priorResidual": 2,
    "residual": 0,
    "cross": 46370,
    "pierChecks": 79596,
    "pierBody": 108,
    "fixtureBody": 737,
    "actualFixtureBoxes": 737,
    "fixturePlacements": [
      103,
      3
    ]
  }
];
export function getBuilderASession47SupportSuccessors(){return getBuilderASession45().map(bp=>{const p=PLANS.find(x=>x.id===bp.id),r=reinforceDeck(bp);if(!p||JSON.stringify(r.posts)!==JSON.stringify(p.primary)||r.beforeBeyondTarget!==p.before||r.afterBeyondTarget!==p.priorResidual)throw Error('S47 parent drift');const v=r.blueprint,m=new Map(v.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const a of p.alternate)for(let y=2;y<=5;y++){const k=[a.x,y,a.z].join(',');if(m.has(k))throw Error('occupied alternate');m.set(k,{x:a.x,y,z:a.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}const b={...v,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...v.sourceSupportAudits,...p.alternate],structuralSupportSuccessor:{sameId:bp.id,quotaDelta:0,designTargetDistance:5,physicalLoadCapacityQualified:false,priorEffectiveCells:bp.voxels.length,primaryPosts:p.primary,alternatePosts:p.alternate}};if(b.voxels.length!==p.cells||auditResidualAlternatives(b).residual.length!==0)throw Error('S47 successor drift');return b;});}
