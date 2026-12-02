// Builder 2 S01: actual box-face contact graph for the two owned S48 roofs.
// No new material, geometry, load capacity, live placement or acceptance claim.
import {wallMaterialSidecar,resolveRegionalWall} from '../builder-a/session49-wall-material-sidecar.mjs';
const EPS=1e-8,K=(x,y,z)=>[x,y,z].join(','),C=(x,z)=>x+','+z;
export const OWNED_WALLS=Object.freeze(['r3:city-wall:snow:large:1','r3:city-wall:mountain:large:3']);
const roofRole=r=>r!=='roof'&&(r.includes('roof')||r.includes('crest')||r.includes('ridge'));
export function positiveFaceContact(a,b,axis){
 return a.some(p=>Math.abs(p[axis+3]-1)<EPS&&b.some(q=>Math.abs(q[axis])<EPS&&[0,1,2].filter(i=>i!==axis).every(i=>Math.min(p[i+3],q[i+3])-Math.max(p[i],q[i])>EPS)));
}
export function auditOwnedRoofSpans(bp,plan,crate){
 if(!OWNED_WALLS.includes(bp.id))throw Error('Builder 2 ownership fence');
 const cols=new Set(),roofs=new Map(),rows=new Map(),shapes=new Map(),contacts=new Map();
 for(const m of bp.modules)if(roofRole(m.role))for(const [x,y,z] of m.cells)cols.add(C(x,z));
 for(const s of wallMaterialSidecar(bp,plan)){
  const [x,y,z]=s.at;if(!cols.has(C(x,z)))continue;
  const key=s.alternateRef+'|'+s.alternateYaw;let shape=shapes.get(key);
  if(s.alternateRef==='pack4:057'){
   if(!crate||crate.id!==bp.id||crate.at.join(',')!==s.at.join(',')||crate.rotation!==s.alternateYaw||!crate.allMountsSupported)throw Error('crate provenance');
   shape=crate.collisionBoxes;
  }else if(!shape){shape=resolveRegionalWall(s.alternateRef,s.alternateYaw)?.boxes;if(!shape)throw Error('unresolved shape '+key);shapes.set(key,shape);}
  const row={at:s.at,role:s.role,key,shape};rows.set(K(x,y,z),row);
  if(roofRole(s.role))roofs.set(K(x,y,z),row);
 }
 const touching=(a,b,axis)=>{const k=a.key+'>'+b.key+'|'+axis;if(!contacts.has(k))contacts.set(k,positiveFaceContact(a.shape,b.shape,axis));return contacts.get(k);};
 const rooted=new Map();
 function grounded(x,y,z){
  const k=K(x,y,z);if(rooted.has(k))return rooted.get(k);
  const a=rows.get(k);let yes=false;
  if(a){if(y===bp.envelope.y)yes=a.role==='foundation';
   else{const b=rows.get(K(x,y-1,z));yes=!!b&&touching(b,a,1)&&grounded(x,y-1,z);}}
  rooted.set(k,yes);return yes;
 }
 const stats={id:bp.id,roofCells:roofs.size,roofColumns:cols.size,sourceSpanCells:0,directBelowContact:0,groundedVerticalRoots:0,adjacencyEdges:0,reachableRoofCells:0,reachableSpanCells:0,unreachableSpanCells:0,unreachableRoofCells:0,maxContactHops:0,byRole:{},unreachableExamples:[],loadQualified:false,materialAlternativeAccepted:false,sourceChanged:false};
 const adj=new Map([...roofs.keys()].map(k=>[k,[]])),dist=new Map(),queue=[],spans=new Set();
 for(const [k,a] of roofs){
  const [x,y,z]=a.at,b=rows.get(K(x,y-1,z));
  const role=stats.byRole[a.role]??={cells:0,spanCells:0,roots:0,reachable:0,unreachable:0,maxHops:0};role.cells++;
  if(!b&&a.role.includes('roof')){spans.add(k);stats.sourceSpanCells++;role.spanCells++;}
  if(b&&touching(b,a,1))stats.directBelowContact++;
  if(grounded(x,y,z)){dist.set(k,0);queue.push(k);stats.groundedVerticalRoots++;role.roots++;}
  for(const [dx,dy,dz,axis] of [[1,0,0,0],[0,1,0,1],[0,0,1,2]]){
   const nk=K(x+dx,y+dy,z+dz),n=roofs.get(nk);
   if(n&&touching(a,n,axis)){adj.get(k).push(nk);adj.get(nk).push(k);stats.adjacencyEdges++;}
  }
 }
 for(let i=0;i<queue.length;i++)for(const n of adj.get(queue[i]))if(!dist.has(n)){dist.set(n,dist.get(queue[i])+1);queue.push(n);}
 for(const [k,a] of roofs){const role=stats.byRole[a.role];if(dist.has(k)){const d=dist.get(k);stats.reachableRoofCells++;role.reachable++;stats.maxContactHops=Math.max(stats.maxContactHops,d);role.maxHops=Math.max(role.maxHops,d);if(spans.has(k))stats.reachableSpanCells++;}else{stats.unreachableRoofCells++;role.unreachable++;if(spans.has(k))stats.unreachableSpanCells++;if(stats.unreachableExamples.length<20)stats.unreachableExamples.push({at:a.at,role:a.role});}}
 return stats;
}
