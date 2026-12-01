import {getBuilderCSession44EarlyOrientationSuccessors} from './session44-early-orientation-successor.mjs';
export const BEARING_PLANS=[
  {
    "id": "r2:general-store:temperate:small:03",
    "predecessor": "S44 early orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 34,
        "z": 15,
        "previousDistance": 9,
        "residualBefore": 51,
        "residualAfter": 7,
        "alternate": false
      },
      {
        "x": 9,
        "z": 13,
        "previousDistance": 6,
        "residualBefore": 7,
        "residualAfter": 2,
        "alternate": false
      },
      {
        "x": 36,
        "z": 19,
        "previousDistance": 6,
        "residualBefore": 2,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 12,
    "priorReachable": 763,
    "remainingReachable": 760,
    "before": {
      "positions": 1006,
      "over5": 51,
      "max": 9,
      "anchors": 208
    },
    "after": {
      "positions": 1006,
      "over5": 0,
      "max": 5,
      "anchors": 211
    },
    "counts": {
      "fixture": 1044,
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
      "voxels": 4985,
      "uniqueCells": 4985,
      "rooms": 3
    },
    "predecessorPreserved": true
  },
  {
    "id": "r2:pet-shop:snow:small:01",
    "predecessor": "S44 early orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 11,
        "z": 31,
        "previousDistance": 7,
        "residualBefore": 15,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 4,
    "priorReachable": 826,
    "remainingReachable": 825,
    "before": {
      "positions": 1102,
      "over5": 15,
      "max": 8,
      "anchors": 234
    },
    "after": {
      "positions": 1102,
      "over5": 0,
      "max": 5,
      "anchors": 235
    },
    "counts": {
      "fixture": 386,
      "door": 120,
      "sweep": 5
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
      "voxels": 5490,
      "uniqueCells": 5490,
      "rooms": 3
    },
    "predecessorPreserved": true
  }
];
export function getBuilderCSession45EarlyBearingVersions(){return getBuilderCSession44EarlyOrientationSuccessors().map(bp=>{const p=BEARING_PLANS.find(p=>p.id===bp.id);if(!p||p.after.over5!==0)throw Error('missing qualified plan');const occupied=new Set(bp.voxels.map(v=>[v.x,v.y,v.z].join(','))),added=p.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',role:'S45 early bounded roof bearing pier'})));if(added.length!==p.addedCells||added.some(v=>occupied.has([v.x,v.y,v.z].join(','))))throw Error('plan mismatch');return {...bp,voxels:[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...p.piers.map(({x,z})=>({x,z,roofElevation:6}))],roofBearingSuccessor:p};});}
