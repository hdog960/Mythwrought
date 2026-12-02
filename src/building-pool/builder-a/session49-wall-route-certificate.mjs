// S49 geometric body certificate, not a Physics runtime or gameplay qualification.
import {wallMaterialSidecar,resolveRegionalWall} from './session49-wall-material-sidecar.mjs';
const EPS=1e-7,R=.28,H=1.78,STEP=.5;
const overlap=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-EPS&&a[i+3]>b[i]+EPS);
export function qualifyPhysicalWallRoutes(bp,plan,crate){
 const cells=new Map(),assetCache=new Map();
 for(const s of wallMaterialSidecar(bp,plan)){const k=s.alternateRef+'|'+s.alternateYaw;let boxes=assetCache.get(k);
  if(!boxes){boxes=s.alternateRef==='pack4:057'?crate.collisionBoxes:resolveRegionalWall(s.alternateRef,s.alternateYaw)?.boxes;if(!boxes)throw Error('unresolved family '+s.alternateRef);assetCache.set(k,boxes);}
  cells.set(s.at.join(','),boxes);
 }
 const stats={edges:0,passedEdges:0,positions:0,supportedPositions:0,staticBodies:0,horizontalSweeps:0,verticalSweeps:0,boxComparisons:0,maximumRise:0,failedEdges:[],reachableFacilities:0,alternateReachableFacilities:0};
 function eachBox(box,fn){for(let x=Math.floor(box[0]);x<=Math.floor(box[3]-EPS);x++)for(let y=Math.floor(box[1]);y<=Math.floor(box[4]-EPS);y++)for(let z=Math.floor(box[2]);z<=Math.floor(box[5]-EPS);z++)for(const b of cells.get([x,y,z].join(','))??[]){stats.boxComparisons++;const world=b.map((n,i)=>n+[x,y,z][i%3]);fn(world);}}
 const body=(x,y,z)=>[x-R,y,z-R,x+R,y+H,z+R];
 function clear(box){let hit=null;eachBox(box,b=>{if(overlap(box,b)&&!hit)hit=b;});return hit;}
 function surface(x,z,y){let top=-Infinity;eachBox([x-R,y-1.01,z-R,x+R,y+.51,z+R],b=>{if(b[4]<=y+.500001&&b[4]>=y-1.000001&&b[0]<x+R-EPS&&b[3]>x-R+EPS&&b[2]<z+R-EPS&&b[5]>z-R+EPS)top=Math.max(top,b[4]);});return top;}
 const by=new Map(bp.navigation.nodes.map(n=>[n.id,n])),good=[];
 for(const e of bp.navigation.edges){stats.edges++;const a=by.get(e.from),b=by.get(e.to),n=Math.max(1,Math.ceil(Math.max(Math.abs(b.x-a.x),Math.abs(b.z-a.z))*4));let previous=null,error=null;
  for(let i=0;i<=n;i++){const t=i/n,x=a.x+1+(b.x-a.x)*t,z=a.z+.5+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t,fy=surface(x,z,y);stats.positions++;if(!Number.isFinite(fy)){error={kind:'no support',at:[x,y,z]};break;}stats.supportedPositions++;const f=body(x,fy,z);stats.staticBodies++;const h=clear(f);if(h){error={kind:'static overlap',at:[x,fy,z],box:h};break;}
   if(previous){const [px,py,pz]=previous,dy=Math.abs(fy-py);stats.maximumRise=Math.max(stats.maximumRise,dy);if(dy>STEP+EPS){error={kind:'rise exceeds half-step',at:[x,fy,z],prior:previous};break;}
    const level=Math.max(fy,py),horizontal=[Math.min(px,x)-R,level,Math.min(pz,z)-R,Math.max(px,x)+R,level+H,Math.max(pz,z)+R];stats.horizontalSweeps++;const hh=clear(horizontal);if(hh){error={kind:'sweep overlap',at:[x,fy,z],box:hh};break;}
    if(dy>EPS){const [vx,vz]=fy>py?[px,pz]:[x,z],lo=Math.min(fy,py),vertical=[vx-R,lo,vz-R,vx+R,level+H,vz+R];stats.verticalSweeps++;const vh=clear(vertical);if(vh){error={kind:'vertical overlap',at:[vx,lo,vz],box:vh};break;}}
   }previous=[x,fy,z];
  }
  if(error)stats.failedEdges.push({from:e.from,to:e.to,...error});else{stats.passedEdges++;good.push(e);}
 }
 function reachable(deny){const adj=new Map(bp.navigation.nodes.map(n=>[n.id,[]]));for(const e of good)if(!deny(e.from)&&!deny(e.to)){adj.get(e.from).push(e.to);adj.get(e.to).push(e.from);}const seen=new Set(['outer-gate']),q=['outer-gate'];for(let i=0;i<q.length;i++)for(const n of adj.get(q[i]))if(!seen.has(n)){seen.add(n);q.push(n);}return seen;}
 const seen=reachable(()=>false),facilities=bp.spaces.filter(s=>s.kind.startsWith('covered'));stats.reachableFacilities=facilities.filter(s=>seen.has(s.accessNode)).length;stats.facilities=facilities.length;
 if(plan.secondRun!==undefined){const deny=id=>id==='stair-base'||id.startsWith('step-')||id==='landing'||id==='bridge-turn',alt=reachable(deny);stats.alternateReachableFacilities=facilities.filter(s=>alt.has(s.accessNode)).length;}
 return {id:bp.id,body:{radius:R,height:H,maxGeometricStep:STEP},...stats,livePlaced:false,physicsControllerQualified:false};
}