import {getBuilderCSession43OrientationSuccessors} from './session43-orientation-successor.mjs';
export const BEARING_PLANS=[
  {
    "id": "r2:magic-shop:snow:medium:04",
    "predecessor": "S43 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 32,
        "z": 15,
        "previousDistance": 10,
        "residualBefore": 145,
        "residualAfter": 89,
        "alternate": false
      },
      {
        "x": 32,
        "z": 42,
        "previousDistance": 8,
        "residualBefore": 89,
        "residualAfter": 68,
        "alternate": false
      },
      {
        "x": 42,
        "z": 42,
        "previousDistance": 8,
        "residualBefore": 68,
        "residualAfter": 47,
        "alternate": false
      },
      {
        "x": 23,
        "z": 42,
        "previousDistance": 7,
        "residualBefore": 47,
        "residualAfter": 23,
        "alternate": false
      },
      {
        "x": 28,
        "z": 18,
        "previousDistance": 7,
        "residualBefore": 23,
        "residualAfter": 14,
        "alternate": false
      },
      {
        "x": 29,
        "z": 11,
        "previousDistance": 6,
        "residualBefore": 14,
        "residualAfter": 5,
        "alternate": false
      },
      {
        "x": 34,
        "z": 19,
        "previousDistance": 6,
        "residualBefore": 5,
        "residualAfter": 2,
        "alternate": false
      },
      {
        "x": 35,
        "z": 11,
        "previousDistance": 6,
        "residualBefore": 2,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 32,
    "priorReachable": 1197,
    "remainingReachable": 1189,
    "before": {
      "positions": 1543,
      "over5": 145,
      "max": 10,
      "anchors": 294
    },
    "after": {
      "positions": 1543,
      "over5": 0,
      "max": 5,
      "anchors": 302
    },
    "counts": {
      "fixture": 3584,
      "door": 1344,
      "sweep": 56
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
      "voxels": 7566,
      "uniqueCells": 7566,
      "rooms": 4
    },
    "predecessorPreserved": true
  },
  {
    "id": "r2:potion-shop:enchanted-forest:small:04",
    "predecessor": "S43 orientation successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 36,
        "z": 35,
        "previousDistance": 7,
        "residualBefore": 24,
        "residualAfter": 13,
        "alternate": false
      },
      {
        "x": 15,
        "z": 14,
        "previousDistance": 6,
        "residualBefore": 13,
        "residualAfter": 6,
        "alternate": false
      },
      {
        "x": 22,
        "z": 14,
        "previousDistance": 6,
        "residualBefore": 6,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 12,
    "priorReachable": 732,
    "remainingReachable": 729,
    "before": {
      "positions": 982,
      "over5": 24,
      "max": 7,
      "anchors": 211
    },
    "after": {
      "positions": 982,
      "over5": 0,
      "max": 5,
      "anchors": 214
    },
    "counts": {
      "fixture": 1077,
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
      "voxels": 4920,
      "uniqueCells": 4920,
      "rooms": 3
    },
    "predecessorPreserved": true
  }
];
export function getBuilderCSession43BearingVersions(){return getBuilderCSession43OrientationSuccessors().map(bp=>{const p=BEARING_PLANS.find(p=>p.id===bp.id);if(!p||p.after.over5!==0)throw Error('missing qualified plan');const occupied=new Set(bp.voxels.map(v=>[v.x,v.y,v.z].join(','))),added=p.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',role:'S43 bounded roof bearing pier'})));if(added.length!==p.addedCells||added.some(v=>occupied.has([v.x,v.y,v.z].join(','))))throw Error('plan mismatch');return {...bp,voxels:[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...p.piers.map(({x,z})=>({x,z,roofElevation:6}))],roofBearingSuccessor:p};});}
