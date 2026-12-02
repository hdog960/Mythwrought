import {getBuilderCSession47FirstBearingVersions,FIRST_PLANS} from './session47-first-bearing-versions.mjs';
export const CONTINUATION_PLANS=[
  {
    "id": "r2:magic-shop:snow:large:03",
    "predecessor": "S47 first bearing successor",
    "quotaDelta": 0,
    "piers": [
      {
        "x": 40,
        "z": 68,
        "previousDistance": 6,
        "residualBefore": 42,
        "residualAfter": 29,
        "alternate": false
      },
      {
        "x": 61,
        "z": 28,
        "previousDistance": 6,
        "residualBefore": 29,
        "residualAfter": 22,
        "alternate": false
      },
      {
        "x": 67,
        "z": 15,
        "previousDistance": 6,
        "residualBefore": 22,
        "residualAfter": 19,
        "alternate": false
      },
      {
        "x": 69,
        "z": 21,
        "previousDistance": 6,
        "residualBefore": 19,
        "residualAfter": 17,
        "alternate": false
      },
      {
        "x": 77,
        "z": 28,
        "previousDistance": 6,
        "residualBefore": 17,
        "residualAfter": 11,
        "alternate": false
      },
      {
        "x": 77,
        "z": 62,
        "previousDistance": 6,
        "residualBefore": 11,
        "residualAfter": 9,
        "alternate": false
      },
      {
        "x": 80,
        "z": 25,
        "previousDistance": 6,
        "residualBefore": 9,
        "residualAfter": 2,
        "alternate": false
      },
      {
        "x": 30,
        "z": 18,
        "previousDistance": 5,
        "residualBefore": 2,
        "residualAfter": 1,
        "alternate": false
      },
      {
        "x": 84,
        "z": 66,
        "previousDistance": 5,
        "residualBefore": 1,
        "residualAfter": 0,
        "alternate": false
      }
    ],
    "addedCells": 36,
    "priorReachable": 3386,
    "remainingReachable": 3377,
    "before": {
      "positions": 4012,
      "over5": 42,
      "max": 7,
      "anchors": 544
    },
    "after": {
      "positions": 4012,
      "over5": 0,
      "max": 5,
      "anchors": 553
    },
    "counts": {
      "fixture": 6264,
      "door": 1728,
      "sweep": 72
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
      "voxels": 18550,
      "uniqueCells": 18550,
      "rooms": 5
    },
    "predecessorPreserved": true
  }
];
export function getBuilderCSession47BearingVersions(){return getBuilderCSession47FirstBearingVersions().map(bp=>{const p=CONTINUATION_PLANS.find(p=>p.id===bp.id),first=FIRST_PLANS.find(p=>p.id===bp.id);if(!p){if(first.after.over5!==0)throw Error('unclosed first stage');return {...bp,roofBearingSuccessor:first};}if(p.before.over5!==first.after.over5||p.after.over5!==0)throw Error('unclosed continuation');const occupied=new Set(bp.voxels.map(v=>[v.x,v.y,v.z].join(','))),added=p.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',role:'S47 continuation roof bearing pier'})));if(added.length!==p.addedCells||added.some(v=>occupied.has([v.x,v.y,v.z].join(','))))throw Error('plan mismatch');return {...bp,voxels:[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...p.piers.map(({x,z})=>({x,z,roofElevation:6}))],roofBearingSuccessor:{...first,after:p.after,piers:[...first.piers,...p.piers],addedCells:first.addedCells+p.addedCells,remainingReachable:p.remainingReachable,continuation:p}};});}
