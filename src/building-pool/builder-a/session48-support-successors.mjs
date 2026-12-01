import {getBuilderASession46} from './session46-commerce.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
import {auditResidualAlternatives} from './session27-residual-alternatives.mjs';
// Exact S48 independently checked same-ID successor plans. Never mount together with original.
const PLANS=[
  {
    "id": "r2:potion-shop:enchanted-forest:large:04",
    "originalCells": 15686,
    "cells": 15762,
    "primary": [
      {
        "x": 70,
        "z": 22,
        "roofElevation": 6
      },
      {
        "x": 25,
        "z": 20,
        "roofElevation": 6
      },
      {
        "x": 73,
        "z": 27,
        "roofElevation": 6
      },
      {
        "x": 43,
        "z": 65,
        "roofElevation": 6
      },
      {
        "x": 21,
        "z": 15,
        "roofElevation": 6
      },
      {
        "x": 67,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 63,
        "z": 21,
        "roofElevation": 6
      },
      {
        "x": 68,
        "z": 30,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 49,
        "roofElevation": 6
      },
      {
        "x": 46,
        "z": 60,
        "roofElevation": 6
      },
      {
        "x": 17,
        "z": 17,
        "roofElevation": 6
      },
      {
        "x": 20,
        "z": 21,
        "roofElevation": 6
      },
      {
        "x": 75,
        "z": 23,
        "roofElevation": 6
      },
      {
        "x": 23,
        "z": 24,
        "roofElevation": 6
      },
      {
        "x": 28,
        "z": 38,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 60,
        "roofElevation": 6
      },
      {
        "x": 73,
        "z": 65,
        "roofElevation": 6
      },
      {
        "x": 41,
        "z": 69,
        "roofElevation": 6
      }
    ],
    "alternate": [
      {
        "x": 22,
        "z": 41,
        "roofElevation": 6
      }
    ],
    "before": 293,
    "priorResidual": 4,
    "residual": 0,
    "cross": 47104,
    "pierChecks": 54036,
    "pierBody": 76,
    "fixtureBody": 711,
    "actualFixtureBoxes": 711,
    "fixturePlacements": [
      97,
      3
    ]
  },
  {
    "id": "r2:bakery:enchanted-forest:large:04",
    "originalCells": 18965,
    "cells": 19061,
    "primary": [
      {
        "x": 75,
        "z": 20,
        "roofElevation": 6
      },
      {
        "x": 22,
        "z": 19,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 49,
        "roofElevation": 6
      },
      {
        "x": 79,
        "z": 24,
        "roofElevation": 6
      },
      {
        "x": 28,
        "z": 20,
        "roofElevation": 6
      },
      {
        "x": 75,
        "z": 28,
        "roofElevation": 6
      },
      {
        "x": 17,
        "z": 40,
        "roofElevation": 6
      },
      {
        "x": 77,
        "z": 42,
        "roofElevation": 6
      },
      {
        "x": 79,
        "z": 51,
        "roofElevation": 6
      },
      {
        "x": 40,
        "z": 71,
        "roofElevation": 6
      },
      {
        "x": 19,
        "z": 15,
        "roofElevation": 6
      },
      {
        "x": 25,
        "z": 15,
        "roofElevation": 6
      },
      {
        "x": 74,
        "z": 15,
        "roofElevation": 6
      },
      {
        "x": 16,
        "z": 18,
        "roofElevation": 6
      },
      {
        "x": 71,
        "z": 18,
        "roofElevation": 6
      },
      {
        "x": 24,
        "z": 23,
        "roofElevation": 6
      },
      {
        "x": 15,
        "z": 44,
        "roofElevation": 6
      },
      {
        "x": 15,
        "z": 50,
        "roofElevation": 6
      },
      {
        "x": 18,
        "z": 53,
        "roofElevation": 6
      },
      {
        "x": 35,
        "z": 53,
        "roofElevation": 6
      },
      {
        "x": 75,
        "z": 54,
        "roofElevation": 6
      },
      {
        "x": 32,
        "z": 56,
        "roofElevation": 6
      },
      {
        "x": 47,
        "z": 66,
        "roofElevation": 6
      },
      {
        "x": 43,
        "z": 68,
        "roofElevation": 6
      }
    ],
    "alternate": [],
    "before": 356,
    "priorResidual": 0,
    "residual": 0,
    "cross": 52735,
    "pierChecks": 79872,
    "pierBody": 96,
    "fixtureBody": 832,
    "actualFixtureBoxes": 832,
    "fixturePlacements": [
      113,
      3
    ]
  }
];
export function getBuilderASession48SupportSuccessors(){return getBuilderASession46().map(bp=>{const p=PLANS.find(x=>x.id===bp.id),r=reinforceDeck(bp);if(!p||JSON.stringify(r.posts)!==JSON.stringify(p.primary)||r.beforeBeyondTarget!==p.before||r.afterBeyondTarget!==p.priorResidual)throw Error('S48 parent drift');const v=r.blueprint,m=new Map(v.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const a of p.alternate)for(let y=2;y<=5;y++){const k=[a.x,y,a.z].join(',');if(m.has(k))throw Error('occupied alternate');m.set(k,{x:a.x,y,z:a.z,kind:'wall',material:'pack2:013',role:'supplemental full-height bearing pier'});}const b={...v,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...v.sourceSupportAudits,...p.alternate],structuralSupportSuccessor:{sameId:bp.id,quotaDelta:0,designTargetDistance:5,physicalLoadCapacityQualified:false,priorEffectiveCells:bp.voxels.length,primaryPosts:p.primary,alternatePosts:p.alternate}};if(b.voxels.length!==p.cells||auditResidualAlternatives(b).residual.length!==0)throw Error('S48 successor drift');return b;});}
