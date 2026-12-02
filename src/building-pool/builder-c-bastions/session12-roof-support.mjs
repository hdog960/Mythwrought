// S12 bounded same-ID roof support successor; original S10 geometry remains immutable.
import {getBuilderCSession10Commerce} from './session10-commerce.mjs';
const key=(x,y,z)=>[x,y,z].join(','),k=(x,z)=>[x,z].join(','),dirs=[[1,0],[-1,0],[0,1],[0,-1]],oak='pack2:013';
function reach(bp,map,blocked=new Set()){
 const entry=bp.openings.find(v=>v.type==='entrance'),clear=(x,z)=>!blocked.has(k(x,z))&&map.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!map.has(key(x,y,z)));
 if(!clear(entry.x,entry.z))throw Error('entry blocked');
 const q=[[entry.x,entry.z]],seen=new Set([k(entry.x,entry.z)]);
 for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [a,b] of dirs){const xx=x+a,zz=z+b,id=k(xx,zz);if(!seen.has(id)&&clear(xx,zz)){seen.add(id);q.push([xx,zz]);}}}return seen;
}
function distances(deck,anchors){
 const d=new Map(),q=[];for(const id of anchors){if(!deck.has(id))throw Error('anchor outside deck');d.set(id,0);q.push(id)}
 for(let i=0;i<q.length;i++){const id=q[i],[x,z]=id.split(',').map(Number);for(const [a,b] of dirs){const n=k(x+a,z+b);if(deck.has(n)&&!d.has(n)){d.set(n,d.get(id)+1);q.push(n)}}}
 if(d.size!==deck.size)throw Error('deck disconnected');return d;
}
const metrics=d=>({positions:d.size,over5:[...d.values()].filter(v=>v>5).length,max:Math.max(...d.values())});
function setup(bp){
 const map=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),deck=new Set(bp.voxels.filter(v=>v.y===6&&v.material===oak).map(v=>k(v.x,v.z))),anchors=new Set();
 for(const id of deck){const [x,z]=id.split(',').map(Number);if(map.get(key(x,0,z))?.material==='pack1:002'&&[1,2,3,4,5].every(y=>map.get(key(x,y,z))?.material===oak))anchors.add(id)}
 return {map,deck,anchors};
}
export function auditS10RoofPaths(bp){const {deck,anchors}=setup(bp);return {...metrics(distances(deck,anchors)),anchors:anchors.size}}
export function reinforceMoonvineRoof(bp,{limit=8}={}){
 if(bp.id!=='r2:market-square:enchanted-forest:medium:03'||!Number.isInteger(limit)||limit<1||limit>8)throw Error('unassigned support scope');
 const {map,deck,anchors}=setup(bp),prior=reach(bp,map),before=metrics(distances(deck,anchors)),blocked=new Set(),piers=[];
 const openings=bp.openings.filter(o=>o.type!=='window'),fixtures=bp.voxels.filter(v=>['fixture','decor'].includes(v.kind));
 const safe=(x,z)=>openings.every(v=>Math.max(Math.abs(v.x-x),Math.abs(v.z-z))>=3)&&fixtures.every(v=>Math.max(Math.abs(v.x-x),Math.abs(v.z-z))>=2)&&bp.routeTargets.every(v=>v.x!==x||v.z!==z);
 let d=distances(deck,anchors);
 for(let i=0;i<limit;i++){
  const candidates=[...prior].filter(id=>!blocked.has(id)&&d.get(id)>5).map(id=>{const [x,z]=id.split(',').map(Number);return {id,x,z,d:d.get(id)}}).filter(({x,z})=>safe(x,z)&&[2,3,4,5].every(y=>!map.has(key(x,y,z)))&&map.get(key(x,0,z))?.material==='pack1:002'&&map.get(key(x,1,z))?.material===oak).sort((a,b)=>b.d-a.d||a.x-b.x||a.z-b.z);
  let picked=null;
  for(const c of candidates){const trial=new Set([...blocked,c.id]),seen=reach(bp,map,trial);if(seen.size!==prior.size-trial.size||bp.routeTargets.some(v=>!seen.has(k(v.x,v.z)))||fixtures.some(v=>!dirs.some(([a,b])=>seen.has(k(v.x+a,v.z+b)))))continue;picked=c;break}
  if(!picked)break;blocked.add(picked.id);anchors.add(picked.id);piers.push({x:picked.x,z:picked.z,previousDistance:picked.d});d=distances(deck,anchors);
 }
 if(!piers.length)throw Error('no safe reinforcement');const added=piers.flatMap(({x,z})=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:oak,role:'S12 bounded roof bearing pier'})));
 const out={...bp,voxels:[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...piers.map(({x,z})=>({x,z,roofElevation:6}))],roofBearingSuccessor:{originalId:bp.id,quotaDelta:0,piers,addedCells:added.length,priorReachable:prior.size,remainingReachable:reach(bp,map,blocked).size,before,after:metrics(d),materialEvidence:'actual full-cube oak59 and masonry10; source-space direct face contacts',structuralStrengthQualified:false,terrainContactQualified:false,visualQualified:false}};
 if(out.roofBearingSuccessor.after.over5>=before.over5)throw Error('no support improvement');return out;
}
export function getBuilderCSession12RoofSuccessors(){return getBuilderCSession10Commerce().map(bp=>bp.id==='r2:market-square:enchanted-forest:medium:03'?reinforceMoonvineRoof(bp):bp)}
