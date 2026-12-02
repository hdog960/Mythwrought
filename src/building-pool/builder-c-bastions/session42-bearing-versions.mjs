import {getBuilderCSession42OrientationSuccessors} from './session42-orientation-successor.mjs';
export const BEARING_PLANS=[
  {
    "id": "r2:potion-shop:temperate:small:03",
    "predecessor": "S42 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 12,
        "z": 16,
        "previousDistance": 8,
        "residualBefore": 52,
        "residualAfter": 19,
        "alternate": false
      },
      {
        "x": 35,
        "z": 14,
        "previousDistance": 8,
        "residualBefore": 19,
        "residualAfter": 2,
        "alternate": false
      },
      {
        "x": 14,
        "z": 20,
        "previousDistance": 6,
        "residualBefore": 2,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 12,
    "priorReachable": 791,
    "remainingReachable": 788,
    "before": {
      "positions": 1068,
      "over5": 52,
      "max": 8,
      "anchors": 237
    },
    "after": {
      "positions": 1068,
      "over5": 0,
      "max": 5,
      "anchors": 240
    },
    "counts": {
      "fixture": 1092,
      "door": 504,
      "sweep": 21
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
    "id": "r2:pet-shop:enchanted-forest:small:04",
    "predecessor": "S42 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 37,
        "z": 35,
        "previousDistance": 8,
        "residualBefore": 83,
        "residualAfter": 49,
        "alternate": false
      },
      {
        "x": 12,
        "z": 34,
        "previousDistance": 7,
        "residualBefore": 49,
        "residualAfter": 30,
        "alternate": false
      },
      {
        "x": 24,
        "z": 11,
        "previousDistance": 7,
        "residualBefore": 30,
        "residualAfter": 9,
        "alternate": false
      },
      {
        "x": 23,
        "z": 16,
        "previousDistance": 6,
        "residualBefore": 9,
        "residualAfter": 3,
        "alternate": false
      },
      {
        "x": 34,
        "z": 38,
        "previousDistance": 6,
        "residualBefore": 3,
        "residualAfter": 1,
        "alternate": false
      },
      {
        "x": 39,
        "z": 39,
        "previousDistance": 6,
        "residualBefore": 1,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 24,
    "priorReachable": 768,
    "remainingReachable": 762,
    "before": {
      "positions": 1009,
      "over5": 83,
      "max": 8,
      "anchors": 208
    },
    "after": {
      "positions": 1009,
      "over5": 0,
      "max": 5,
      "anchors": 214
    },
    "counts": {
      "fixture": 1926,
      "door": 1008,
      "sweep": 42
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
    "id": "r2:potion-shop:mountain:small:03",
    "predecessor": "S42 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 15,
        "z": 13,
        "previousDistance": 8,
        "residualBefore": 59,
        "residualAfter": 36,
        "alternate": false
      },
      {
        "x": 20,
        "z": 36,
        "previousDistance": 8,
        "residualBefore": 36,
        "residualAfter": 1,
        "alternate": false
      },
      {
        "x": 15,
        "z": 34,
        "previousDistance": 5,
        "residualBefore": 1,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 12,
    "priorReachable": 697,
    "remainingReachable": 694,
    "before": {
      "positions": 927,
      "over5": 59,
      "max": 8,
      "anchors": 192
    },
    "after": {
      "positions": 927,
      "over5": 0,
      "max": 5,
      "anchors": 195
    },
    "counts": {
      "fixture": 1062,
      "door": 360,
      "sweep": 15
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
    "id": "r2:pet-shop:temperate:small:03",
    "predecessor": "S42 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 37,
        "z": 38,
        "previousDistance": 9,
        "residualBefore": 135,
        "residualAfter": 87,
        "alternate": false
      },
      {
        "x": 13,
        "z": 36,
        "previousDistance": 8,
        "residualBefore": 87,
        "residualAfter": 55,
        "alternate": false
      },
      {
        "x": 16,
        "z": 32,
        "previousDistance": 7,
        "residualBefore": 55,
        "residualAfter": 47,
        "alternate": false
      },
      {
        "x": 30,
        "z": 11,
        "previousDistance": 7,
        "residualBefore": 47,
        "residualAfter": 31,
        "alternate": false
      },
      {
        "x": 19,
        "z": 11,
        "previousDistance": 6,
        "residualBefore": 31,
        "residualAfter": 17,
        "alternate": false
      },
      {
        "x": 36,
        "z": 32,
        "previousDistance": 6,
        "residualBefore": 17,
        "residualAfter": 3,
        "alternate": false
      },
      {
        "x": 40,
        "z": 34,
        "previousDistance": 6,
        "residualBefore": 3,
        "residualAfter": 1,
        "alternate": false
      },
      {
        "x": 40,
        "z": 41,
        "previousDistance": 6,
        "residualBefore": 1,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 32,
    "priorReachable": 1014,
    "remainingReachable": 1006,
    "before": {
      "positions": 1291,
      "over5": 135,
      "max": 9,
      "anchors": 238
    },
    "after": {
      "positions": 1291,
      "over5": 0,
      "max": 5,
      "anchors": 246
    },
    "counts": {
      "fixture": 2808,
      "door": 1344,
      "sweep": 56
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
export function getBuilderCSession42BearingVersions(){return BEARING_PLANS.filter(e=>!e.notAdmitted).map(e=>{const b=getBuilderCSession42OrientationSuccessors().find(x=>x.id===e.id);const added=e.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',role:'S42 bounded roof bearing pier'})));return {...b,voxels:[...b.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...b.sourceSupportAudits,...e.piers.map(({x,z})=>({x,z,roofElevation:6}))],roofBearingSuccessor:e};});}
