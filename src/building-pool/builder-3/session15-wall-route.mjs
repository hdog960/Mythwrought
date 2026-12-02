// Bounded actual producer AABB route certificate; unknown builtin treated conservatively as occupied only, never support.
import {buildWallAlternative} from './session15-wall-alternative.mjs';
const E=1e-7,R=.28,H=1.78,STEP=.5,FULL=[0,0,0,1,1,1];
const overlap=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-E&&a[i+3]>b[i]+E);
export function certifyWallAlternativeRoutes(id){
 const a=buildWallAlternative(id),{bp,p}=a;
 const s={edges:0,passedEdges:0,positions:0,supportedPositions:0,staticBodies:0,horizontalSweeps:0,verticalSweeps:0,boxComparisons:0,unknownConservativeBoxes:0,maximumRise:0,failedEdges:[],reachableFacilities:0,alternateReachableFacilities:0};
 function eachBox(q,fn){for(let x=Math.floor(q[0]);x<=Math.floor(q[3]-E);x++)for(let y=Math.floor(q[1]);y<=Math.floor(q[4]-E);y++)for(let z=Math.floor(q[2]);z<=Math.floor(q[5]-E);z++){const v=a.lookup(a.alternate,x,y,z);if(!v)continue;const known=!!v.boxes;for(const b of v.boxes??[FULL]){s.boxComparisons++;if(!known)s.unknownConservativeBoxes++;fn(b.map((n,i)=>n+[x,y,z][i%3]),known);}}}
 const body=(x,y,z)=>[x-R,y,z-R,x+R,y+H,z+R];
 function clear(q){let hit=null;eachBox(q,(b)=>{if(overlap(q,b)&&!hit)hit=b;});return hit;}
 function surface(x,z,y){let top=-Infinity;eachBox([x-R,y-1.01,z-R,x+R,y+.51,z+R],(b,known)=>{if(known&&b[4]<=y+.500001&&b[4]>=y-1.000001&&b[0]<x+R-E&&b[3]>x-R+E&&b[2]<z+R-E&&b[5]>z-R+E)top=Math.max(top,b[4]);});return top;}
 const by=new Map(bp.navigation.nodes.map(n=>[n.id,n])),good=[];
 for(const e of bp.navigation.edges){s.edges++;const u=by.get(e.from),v=by.get(e.to),n=Math.max(1,Math.ceil(Math.max(Math.abs(v.x-u.x),Math.abs(v.z-u.z))*4));let prev=null,error=null;
 for(let i=0;i<=n;i++){const t=i/n,x=u.x+1+(v.x-u.x)*t,z=u.z+.5+(v.z-u.z)*t,y=u.y+(v.y-u.y)*t,fy=surface(x,z,y);s.positions++;if(!Number.isFinite(fy)){error={kind:'no known support',at:[x,y,z]};break;}s.supportedPositions++;s.staticBodies++;const hit=clear(body(x,fy,z));if(hit){error={kind:'static overlap',at:[x,fy,z],box:hit};break;}
 if(prev){const [px,py,pz]=prev,dy=Math.abs(fy-py);s.maximumRise=Math.max(s.maximumRise,dy);if(dy>STEP+E){error={kind:'rise exceeds half-step',at:[x,fy,z],prior:prev};break;}const level=Math.max(fy,py);s.horizontalSweeps++;const hh=clear([Math.min(px,x)-R,level,Math.min(pz,z)-R,Math.max(px,x)+R,level+H,Math.max(pz,z)+R]);if(hh){error={kind:'sweep overlap',at:[x,fy,z],box:hh};break;}if(dy>E){const [vx,vz]=fy>py?[px,pz]:[x,z];s.verticalSweeps++;const vh=clear([vx-R,Math.min(fy,py),vz-R,vx+R,level+H,vz+R]);if(vh){error={kind:'vertical overlap',at:[vx,Math.min(fy,py),vz],box:vh};break;}}}
 prev=[x,fy,z];}
 if(error)s.failedEdges.push({from:e.from,to:e.to,...error});else{s.passedEdges++;good.push(e);}}
 function reach(deny){const adj=new Map(bp.navigation.nodes.map(n=>[n.id,[]]));for(const e of good)if(!deny(e.from)&&!deny(e.to)){adj.get(e.from).push(e.to);adj.get(e.to).push(e.from);}const seen=new Set(['outer-gate']),q=['outer-gate'];for(let i=0;i<q.length;i++)for(const n of adj.get(q[i]))if(!seen.has(n)){seen.add(n);q.push(n);}return seen;}
 const facilities=bp.spaces.filter(s=>s.kind.startsWith('covered')),seen=reach(()=>false),alt=reach(id=>id==='stair-base'||id.startsWith('step-')||id==='landing'||id==='bridge-turn'||id==='north-junction');
 s.facilities=facilities.length;s.reachableFacilities=facilities.filter(f=>seen.has(f.accessNode)).length;s.alternateReachableFacilities=facilities.filter(f=>alt.has(f.accessNode)).length;
 // Certify contiguous occupied base-guard neighbors, not every fall edge or player jump.
 let guards=0,guardNeighborPairs=0,guardFaceContacts=0,isolatedGuardCells=0;const Y=p.steps+1;
 for(const m of bp.modules.filter(m=>m.role==='battlement'))for(const [x,y,z] of m.cells){if(y!==Y)continue;guards++;let neighbors=0;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const src=a.lookup(a.source,x+dx,y,z+dz),dst=a.lookup(a.alternate,x+dx,y,z+dz);if(src?.ref!=='pack3:070')continue;neighbors++;if(dx<0||dz<0)continue;guardNeighborPairs++;if(dst?.boxes?.some(b=>b.every((v,i)=>v===FULL[i]))&&a.lookup(a.alternate,x,y,z).boxes.some(b=>b.every((v,i)=>v===FULL[i])))guardFaceContacts++;}if(!neighbors)isolatedGuardCells++;}
 return {id,body:{radius:R,height:H,maxStep:STEP},...s,guards,guardNeighborPairs,guardFaceContacts,isolatedGuardCells,guardScope:'Adjacent base guard cell faces only; no universal fall/jump protection claim',livePlaced:false,physicsControllerQualified:false};
}
