import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../aw-source/src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../aw-source/src/aetherwilds/composed-world.mjs';
import {architecture21} from '../aw-source/src/aetherwilds/architecture-twentyone.mjs';
import {CANDIDATE_MATERIALS} from '../aw-source/src/aetherwilds/material-port.mjs';
import {reviewOrientedRaisedSurface} from '../src/age-of-integration/aw-oriented-raised-review.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:9801,isolatedCandidate:true}),{expandedMorphology:true}),solidIds=new Set(CANDIDATE_MATERIALS.filter(c=>c.solid).map(c=>c.id)),solid=v=>solidIds.has(v),key=(x,y,z)=>[x,y,z].join(',');
let assertions=0,connectedCells=0,authoredReads=0,groundedPiers=0,reachable=0,stationChecks=0,routeChecks=0,preserved=0,prismSites=0,prismAttempts=0;
const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);},sites=[],refusals={};
function verify(a,x,z,rotation){
 const r=reviewOrientedRaisedSurface({world:w,building:a,x,z,rotation,solid,experimental:true});refusals[r.reason]=(refusals[r.reason]??0)+1;if(!r.plan){if(rotation===0)console.log('S98 oriented refusal',JSON.stringify({biome:a.biome,x,z,rotation,reason:r.reason}));return false;}
 const q=r.plan,m=new Map(q.cells.map(c=>[key(c.x,c.y,c.z),c.material]));eq(q.connected,m.size);eq(q.originalAccepted,false);eq(q.placementAuthorized,false);
 const turn=c=>{let {x,z}=c;for(let n=0;n<rotation;n++)[x,z]=[-z,x];return {...c,x,z};};
 const base=new Set(),queue=[],support=new Set(q.supportColumns),floors=a.cells.filter(c=>c.y===0).map(turn);
 for(const c of q.cells){eq(w.cell(c.x,c.y,c.z),'aw:air');eq(solid(c.material),true);const h=w.surface(c.x,c.z).height;if(c.y===h+1){eq(solid(w.cell(c.x,h,c.z)),true);const k=key(c.x,c.y,c.z);base.add(k);queue.push([c.x,c.y,c.z]);groundedPiers++;}}
 for(let i=0;i<queue.length;i++)for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const p=queue[i].map((v,j)=>v+d[j]),k=key(...p);if(m.has(k)&&!base.has(k)){base.add(k);queue.push(p);}}
 eq(base.size,m.size);connectedCells+=base.size;
 for(const c of a.cells.map(turn)){eq(m.get(key(x+c.x,q.y+c.y,z+c.z)),c.material);authoredReads++;}
 for(const c of floors){eq([[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>support.has(key(c.x+u,0,c.z+v))),true);if(!support.has(key(c.x,0,c.z))){const h=w.surface(x+c.x,z+c.z).height;for(let yy=h+1;yy<q.y;yy++)if(w.cell(x+c.x,yy,z+c.z)!=='aw:air'){eq(m.has(key(x+c.x,yy,z+c.z)),false);preserved++;}}}
 const cell=(xx,yy,zz)=>m.get(key(xx,yy,zz))??w.cell(xx,yy,zz),safe=new Set(floors.filter(c=>cell(x+c.x,q.y+1,z+c.z)==='aw:air'&&cell(x+c.x,q.y+2,z+c.z)==='aw:air').map(c=>key(c.x,1,c.z)));
 const e=turn(a.entrances[0]),walk=new Set([key(e.x,1,e.z)]),steps=[[e.x,1,e.z]];eq(safe.has(steps[0].join(',')),true);
 for(let i=0;i<steps.length;i++)for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){const [xx,yy,zz]=steps[i],p=[xx+u,yy,zz+v],k=p.join(',');if(safe.has(k)&&!walk.has(k)){walk.add(k);steps.push(p);}}
 eq(walk.size,safe.size);eq(walk.size,q.reachable);reachable+=walk.size;
 for(const s of a.stations??[]){const f=turn(s.fixture),p=turn(s.approach);eq(walk.has(key(p.x,p.y,p.z)),true);eq(solid(cell(x+f.x,q.y+f.y,z+f.z)),true);stationChecks++;}
 for(const route of q.routes)for(let i=0;i<route.length;i++){const p=route[i];eq(solid(cell(p.x,p.y-1,p.z)),true);eq(cell(p.x,p.y,p.z),'aw:air');eq(cell(p.x,p.y+1,p.z),'aw:air');if(i)eq(Math.abs(p.y-route[i-1].y)<=1&&Math.abs(p.x-route[i-1].x)+Math.abs(p.z-route[i-1].z)===1,true);routeChecks++;}
 sites.push({biome:a.biome,x,y:q.y,z,rotation,cells:m.size,support:support.size,reachable:q.reachable,stations:q.stations,preserved:q.preserved});return true;
}
for(const [b,x,z] of [[1,-4992,-5016],[2,-4236,-4986],[5,-3468,-5016],[0,-1176,-5016],[3,4242,-4992]])eq(verify(architecture21(b,0),x,z,0),true);
const a=architecture21(4,0);
search:for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++)for(let dz=-24;dz<=24;dz+=6)for(let dx=-24;dx<=24;dx+=6){if(prismSites>=96)break search;const x=i*768+384+dx,z=j*768+384+dz,p=w.surface(x,z);if(p.biome!==BIOMES[4]||w.aerialSite(Math.floor(x/192),Math.floor(z/192))||w.wonderSite(Math.floor(x/192),Math.floor(z/192)))continue;
 if(![[-4,-5],[-4,5],[4,-5],[4,5],[0,-7],[0,7]].every(([u,v])=>Math.abs(w.surface(x+u,z+v).height-p.height)<=2))continue;
 prismSites++;for(const rotation of [1,3,2]){prismAttempts++;if(verify(a,x,z,rotation))break search;}
}
for(const k of ['deepAnomalyExperiment','caveExperiment12','morphologyExperiment14','morphologyExperiment16','structureExperiment','treeExperiment'])eq(reviewOrientedRaisedSurface({world:{...w,metadata:{...w.metadata,[k]:false}},building:a,x:0,z:0,rotation:0,solid,experimental:true}).reason,'boundary');
eq(reviewOrientedRaisedSurface({world:w,building:a,x:0,z:0,rotation:4,solid,experimental:true}).reason,'boundary');
console.log('S98 AW oriented support review',JSON.stringify({assertions,connectedCells,authoredReads,groundedPiers,reachable,stationChecks,routeChecks,preserved,prismSites,prismAttempts,refusals,sites,originalSurfaceQualified:false,placementAuthorized:false}));
