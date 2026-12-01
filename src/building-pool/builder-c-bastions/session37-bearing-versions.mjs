// Frozen exact bearing-version reconstruction from authenticated S36/S37 source outputs.
import {getBuilderCSession36OrientationSuccessors} from './session36-orientation-successor.mjs';
export const BEARING_PLANS=[
  {
    "id": "r2:magic-shop:temperate:small:03",
    "predecessor": "S36 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 14,
        "z": 36,
        "previousDistance": 6,
        "residualBefore": 9,
        "residualAfter": 2
      },
      {
        "x": 19,
        "z": 35,
        "previousDistance": 6,
        "residualBefore": 2,
        "residualAfter": 0
      }
    ],
    "addedCells": 8,
    "priorReachable": 681,
    "remainingReachable": 679,
    "before": {
      "positions": 933,
      "over5": 9,
      "max": 6,
      "anchors": 213
    },
    "after": {
      "positions": 933,
      "over5": 0,
      "max": 5,
      "anchors": 215
    },
    "counts": {
      "fixture": 694,
      "door": 240,
      "sweep": 10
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
    "id": "r2:general-store:enchanted-forest:small:04",
    "predecessor": "S36 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 13,
        "z": 10,
        "previousDistance": 6,
        "residualBefore": 2,
        "residualAfter": 0
      }
    ],
    "addedCells": 4,
    "priorReachable": 655,
    "remainingReachable": 654,
    "before": {
      "positions": 900,
      "over5": 2,
      "max": 6,
      "anchors": 211
    },
    "after": {
      "positions": 900,
      "over5": 0,
      "max": 5,
      "anchors": 212
    },
    "counts": {
      "fixture": 343,
      "door": 144,
      "sweep": 6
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
    "id": "r2:general-store:snow:medium:04",
    "predecessor": "S36 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 31,
        "z": 16,
        "previousDistance": 9,
        "residualBefore": 84,
        "residualAfter": 33
      },
      {
        "x": 50,
        "z": 17,
        "previousDistance": 7,
        "residualBefore": 33,
        "residualAfter": 20
      },
      {
        "x": 21,
        "z": 46,
        "previousDistance": 6,
        "residualBefore": 20,
        "residualAfter": 18
      },
      {
        "x": 29,
        "z": 12,
        "previousDistance": 6,
        "residualBefore": 18,
        "residualAfter": 13
      },
      {
        "x": 29,
        "z": 46,
        "previousDistance": 6,
        "residualBefore": 13,
        "residualAfter": 6
      },
      {
        "x": 32,
        "z": 21,
        "previousDistance": 6,
        "residualBefore": 6,
        "residualAfter": 1
      },
      {
        "x": 34,
        "z": 13,
        "previousDistance": 6,
        "residualBefore": 1,
        "residualAfter": 0
      }
    ],
    "addedCells": 28,
    "priorReachable": 1305,
    "remainingReachable": 1298,
    "before": {
      "positions": 1665,
      "over5": 84,
      "max": 9,
      "anchors": 308
    },
    "after": {
      "positions": 1665,
      "over5": 0,
      "max": 5,
      "anchors": 315
    },
    "counts": {
      "fixture": 3423,
      "door": 1176,
      "sweep": 49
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
export function getBuilderCBearingVersions(){return BEARING_PLANS.map(e=>{const b=getBuilderCSession36OrientationSuccessors().find(x=>x.id===e.id);const role=e.id==='r2:magic-shop:temperate:small:03'||e.id==='r2:general-store:enchanted-forest:small:04'?'S36 bounded roof bearing pier':'S37 bounded roof bearing pier';const added=e.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',role})));return {...b,voxels:[...b.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...b.sourceSupportAudits,...e.piers.map(({x,z})=>({x,z,roofElevation:6}))],roofBearingSuccessor:e};});}
