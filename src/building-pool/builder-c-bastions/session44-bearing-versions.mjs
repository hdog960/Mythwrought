import {getBuilderCSession44OrientationSuccessors} from './session44-orientation-successor.mjs';
export const BEARING_PLANS=[
  {
    "id": "r2:general-store:mountain:small:03",
    "predecessor": "S44 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 15,
        "z": 12,
        "previousDistance": 7,
        "residualBefore": 18,
        "residualAfter": 7,
        "alternate": false
      },
      {
        "x": 36,
        "z": 13,
        "previousDistance": 6,
        "residualBefore": 7,
        "residualAfter": 1,
        "alternate": false
      },
      {
        "x": 37,
        "z": 18,
        "previousDistance": 6,
        "residualBefore": 1,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 12,
    "priorReachable": 602,
    "remainingReachable": 599,
    "before": {
      "positions": 822,
      "over5": 18,
      "max": 7,
      "anchors": 189
    },
    "after": {
      "positions": 822,
      "over5": 0,
      "max": 5,
      "anchors": 192
    },
    "counts": {
      "fixture": 918,
      "door": 360,
      "sweep": 15
    },
    "rejections": {
      "physical": 0,
      "access": 0
    },
    "structuralStrengthQualified": false,
    "terrainContactQualified": false,
    "visualQualified": false,
    "protectedSchema": {
      "valid": true,
      "voxels": 4163,
      "uniqueCells": 4163,
      "rooms": 3
    },
    "predecessorPreserved": true
  },
  {
    "id": "r2:magic-shop:enchanted-forest:small:04",
    "predecessor": "S44 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 23,
        "z": 21,
        "previousDistance": 6,
        "residualBefore": 16,
        "residualAfter": 14,
        "alternate": false
      },
      {
        "x": 42,
        "z": 27,
        "previousDistance": 6,
        "residualBefore": 14,
        "residualAfter": 2,
        "alternate": false
      },
      {
        "x": 43,
        "z": 22,
        "previousDistance": 6,
        "residualBefore": 2,
        "residualAfter": 1,
        "alternate": false
      },
      {
        "x": 24,
        "z": 14,
        "previousDistance": 5,
        "residualBefore": 1,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 16,
    "priorReachable": 886,
    "remainingReachable": 882,
    "before": {
      "positions": 1192,
      "over5": 16,
      "max": 6,
      "anchors": 263
    },
    "after": {
      "positions": 1192,
      "over5": 0,
      "max": 5,
      "anchors": 267
    },
    "counts": {
      "fixture": 1644,
      "door": 576,
      "sweep": 24
    },
    "rejections": {
      "physical": 0,
      "access": 0
    },
    "structuralStrengthQualified": false,
    "terrainContactQualified": false,
    "visualQualified": false,
    "protectedSchema": {
      "valid": true,
      "voxels": 5984,
      "uniqueCells": 5984,
      "rooms": 4
    },
    "predecessorPreserved": true
  }
];
export function getBuilderCSession44BearingVersions(){return getBuilderCSession44OrientationSuccessors().map(bp=>{const p=BEARING_PLANS.find(p=>p.id===bp.id);if(!p||p.after.over5!==0)throw Error('missing qualified plan');const occupied=new Set(bp.voxels.map(v=>[v.x,v.y,v.z].join(','))),added=p.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',role:'S44 bounded roof bearing pier'})));if(added.length!==p.addedCells||added.some(v=>occupied.has([v.x,v.y,v.z].join(','))))throw Error('plan mismatch');return {...bp,voxels:[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...p.piers.map(({x,z})=>({x,z,roofElevation:6}))],roofBearingSuccessor:p};});}
