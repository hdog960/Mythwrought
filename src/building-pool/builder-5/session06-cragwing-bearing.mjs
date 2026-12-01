// B5-owned Cragwing; exact S34 orientation predecessor. No shared registration or quota increase.
import {getBuilderCSession34OrientationSuccessors} from '../builder-c-bastions/session34-orientation-successor.mjs';
import {auditS10RoofPaths} from '../builder-c-bastions/session12-roof-support.mjs';
export const CRAGWING_PLAN=Object.freeze({
  "id": "r2:pet-shop:mountain:small:03",
  "before": {
    "positions": 980,
    "over5": 2,
    "max": 6
  },
  "after": {
    "positions": 980,
    "over5": 0,
    "max": 5
  },
  "piers": [
    {
      "x": 13,
      "z": 9,
      "residualBefore": 2,
      "residualAfter": 0
    }
  ],
  "addedCells": 4,
  "priorReachable": 722,
  "remainingReachable": 721,
  "counts": {
    "fixture": 345,
    "door": 144,
    "sweep": 6
  },
  "rejections": {
    "physical": 0,
    "access": 0
  },
  "fixtureBoxes": 345,
  "doorBoxes": 144,
  "sweeps": 6,
  "priorCells": 4931,
  "structuralStrengthQualified": false,
  "terrainContactQualified": false,
  "visualQualified": false
});
export function getBuilder5Session06Cragwing(){
 const p=CRAGWING_PLAN,bp=getBuilderCSession34OrientationSuccessors().find(b=>b.id===p.id),key=(x,y,z)=>[x,y,z].join(',');
 if(!bp||bp.voxels.length!==p.priorCells||auditS10RoofPaths(bp).over5!==p.before.over5)throw Error('Cragwing predecessor drift');
 const map=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),added=[];
 for(const {x,z} of p.piers){
  if(map.get(key(x,0,z))?.material!=='pack1:002'||map.get(key(x,1,z))?.material!=='pack2:013'||map.get(key(x,6,z))?.material!=='pack2:013')throw Error('bearing contact drift');
  for(let y=2;y<=5;y++){if(map.has(key(x,y,z)))throw Error('pier occupancy drift');added.push({x,y,z,kind:'wall',material:'pack2:013',role:'B5 S06 bounded roof bearing pier'});}
 }
 const out={...bp,voxels:[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...p.piers.map(({x,z})=>({x,z,roofElevation:6}))],roofBearingSuccessor:{...p,quotaDelta:0}};
 const after=auditS10RoofPaths(out);if(added.length!==p.addedCells||after.over5!==p.after.over5||after.positions!==p.after.positions||after.max!==p.after.max)throw Error('bearing result drift');return out;
}
