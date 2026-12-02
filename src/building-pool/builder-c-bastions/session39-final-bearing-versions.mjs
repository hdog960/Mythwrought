import {getBuilderCSession39BearingVersions} from './session39-bearing-versions.mjs';
export const ALTERNATE_PLANS=[
  {
    "id": "r2:general-store:enchanted-forest:large:02",
    "predecessor": "S39 first bearing successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 43,
        "z": 71,
        "previousDistance": 6,
        "residualBefore": 17,
        "residualAfter": 16
      },
      {
        "x": 45,
        "z": 41,
        "previousDistance": 6,
        "residualBefore": 16,
        "residualAfter": 8
      },
      {
        "x": 54,
        "z": 18,
        "previousDistance": 6,
        "residualBefore": 8,
        "residualAfter": 6
      },
      {
        "x": 61,
        "z": 18,
        "previousDistance": 6,
        "residualBefore": 6,
        "residualAfter": 5
      },
      {
        "x": 66,
        "z": 21,
        "previousDistance": 6,
        "residualBefore": 5,
        "residualAfter": 1
      },
      {
        "x": 69,
        "z": 45,
        "previousDistance": 6,
        "residualBefore": 1,
        "residualAfter": 0
      }
    ],
    "addedCells": 24,
    "priorReachable": 2712,
    "remainingReachable": 2706,
    "before": {
      "positions": 3333,
      "over5": 17,
      "max": 6,
      "anchors": 532
    },
    "after": {
      "positions": 3333,
      "over5": 0,
      "max": 5,
      "anchors": 538
    },
    "counts": {
      "fixture": 4362,
      "door": 1152,
      "sweep": 48
    },
    "rejections": {
      "physical": 0,
      "access": 0
    },
    "structuralStrengthQualified": false,
    "terrainContactQualified": false,
    "visualQualified": false
  },
  {
    "id": "r2:magic-shop:desert:large:04",
    "predecessor": "S39 first bearing successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 55,
        "z": 12,
        "previousDistance": 6,
        "residualBefore": 8,
        "residualAfter": 3
      },
      {
        "x": 55,
        "z": 27,
        "previousDistance": 6,
        "residualBefore": 3,
        "residualAfter": 0
      }
    ],
    "addedCells": 8,
    "priorReachable": 2165,
    "remainingReachable": 2163,
    "before": {
      "positions": 2689,
      "over5": 8,
      "max": 6,
      "anchors": 454
    },
    "after": {
      "positions": 2689,
      "over5": 0,
      "max": 5,
      "anchors": 456
    },
    "counts": {
      "fixture": 1248,
      "door": 384,
      "sweep": 16
    },
    "rejections": {
      "physical": 0,
      "access": 0
    },
    "structuralStrengthQualified": false,
    "terrainContactQualified": false,
    "visualQualified": false
  }
];
export function getBuilderCSession39FinalBearingVersions(){return getBuilderCSession39BearingVersions().map(b=>{const e=ALTERNATE_PLANS.find(x=>x.id===b.id);if(!e)return b;const added=e.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',role:'S39 alternate roof bearing pier'})));return {...b,voxels:[...b.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...b.sourceSupportAudits,...e.piers.map(({x,z})=>({x,z,roofElevation:6}))],roofBearingSuccessor:e};});}
