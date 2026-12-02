// S22 Moonvine alternate grounded support, preserve all predecessor cells and access.
import {getBuilderCSession13RoofSuccessor} from './session13-roof-support.mjs';
import {auditS10RoofPaths} from './session12-roof-support.mjs';
const plan={
  "id": "r2:market-square:enchanted-forest:medium:03",
  "before": 1,
  "after": 0,
  "walk": 1409,
  "piers": [
    [
      49,
      15,
      3
    ]
  ]
};
const key=(x,y,z)=>[x,y,z].join(','), floorKey=(x,z)=>[x,z].join(','), dirs=[[1,0],[-1,0],[0,1],[0,-1]];
function walk(bp,map){
 const e=bp.openings.find(o=>o.type==='entrance'), clear=(x,z)=>map.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!map.has(key(x,y,z)));
 if(!clear(e.x,e.z))throw Error('entry obstructed');
 const seen=new Set([floorKey(e.x,e.z)]),q=[[e.x,e.z]];
 for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [a,b] of dirs){const n=floorKey(x+a,z+b);if(!seen.has(n)&&clear(x+a,z+b)){seen.add(n);q.push([x+a,z+b]);}}}
 return seen;
}
function apply(bp,plan){
 if(bp.id!==plan.id||auditS10RoofPaths(bp).over5!==plan.before)throw Error('S22 predecessor mismatch');
 const map=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])), prior=walk(bp,map),added=[],piers=[];
 if(prior.size!==plan.walk)throw Error('S22 prior access mismatch');
 const fixtures=bp.voxels.filter(v=>v.kind==='fixture'||v.kind==='decor'), openings=bp.openings.filter(o=>o.type!=='window');
 for(const [x,z,previousDistance] of plan.piers){
  if(!prior.has(floorKey(x,z))||map.get(key(x,0,z))?.material!=='pack1:002'||map.get(key(x,1,z))?.material!=='pack2:013'||map.get(key(x,6,z))?.material!=='pack2:013'||openings.some(o=>Math.max(Math.abs(o.x-x),Math.abs(o.z-z))<3)||fixtures.some(o=>Math.max(Math.abs(o.x-x),Math.abs(o.z-z))<2)||bp.routeTargets.some(o=>o.x===x&&o.z===z))throw Error('unsafe pier');
  for(let y=2;y<=5;y++){const id=key(x,y,z);if(map.has(id))throw Error('occupied pier');const v={x,y,z,kind:'wall',material:'pack2:013',role:'S22 bounded roof bearing pier'};map.set(id,v);added.push(v);}
  piers.push({x,z,previousDistance});
  const seen=walk(bp,map);if(seen.size!==prior.size-piers.length||bp.routeTargets.some(v=>!seen.has(floorKey(v.x,v.z)))||fixtures.some(v=>!dirs.some(([a,b])=>seen.has(floorKey(v.x+a,v.z+b)))))throw Error('lost source access');
 }
 const voxels=[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x), old=bp.roofBearingSuccessor;
 const out={...bp,voxels,sourceSupportAudits:[...bp.sourceSupportAudits,...piers.map(({x,z})=>({x,z,roofElevation:6}))]};
 const after=auditS10RoofPaths(out);if(after.over5!==plan.after)throw Error('S22 roof audit mismatch');
 out.roofBearingSuccessor={originalId:bp.id,quotaDelta:0,piers:[...(old?.piers??[]),...piers],addedCells:(old?.addedCells??0)+added.length,before:old?.before??auditS10RoofPaths(bp),after,priorReachable:old?.priorReachable??prior.size,remainingReachable:walk(bp,map).size,increment:{piers,addedCells:added.length,before:auditS10RoofPaths(bp),after},materialEvidence:'source-space full-cube direct face contacts; actual incremental fixture/door clearance pending',structuralStrengthQualified:false,terrainContactQualified:false,visualQualified:false};
 return out;
}
export function getBuilderCSession22Moonvine(){return apply(getBuilderCSession13RoofSuccessor(),plan);}
