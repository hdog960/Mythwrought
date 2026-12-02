import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../aw-source/src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../aw-source/src/aetherwilds/composed-world.mjs';
import {architecture21} from '../aw-source/src/aetherwilds/architecture-twentyone.mjs';
import {CANDIDATE_MATERIALS,VERDANT_PLANTS} from '../aw-source/src/aetherwilds/material-port.mjs';
import {EXTRA_VERDANT} from '../aw-source/src/aetherwilds/verdant-flora.mjs';
import {ELDER_FLORA} from '../aw-source/src/aetherwilds/regional-content.mjs';
import {ELDER_MORE,FUNGAL_FLORA} from '../aw-source/src/aetherwilds/content-seven.mjs';
import {FUNGAL_MORE,DREAD_FLORA} from '../aw-source/src/aetherwilds/content-eight.mjs';
import {FLORA9} from '../aw-source/src/aetherwilds/content-nine.mjs';
import {FLORA10} from '../aw-source/src/aetherwilds/content-ten.mjs';
import {reviewOrientedRaisedSurface} from '../src/age-of-integration/aw-oriented-raised-review.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:9801,isolatedCandidate:true}),{expandedMorphology:true}),materials=new Map([...CANDIDATE_MATERIALS,...VERDANT_PLANTS,...EXTRA_VERDANT,...ELDER_FLORA,...ELDER_MORE,...FUNGAL_FLORA,...FUNGAL_MORE,...DREAD_FLORA,...FLORA9.flat(),...FLORA10.flat()].map(m=>[m.id,m])),solid=v=>materials.get(v)?.solid===true,key=(x,y,z)=>[x,y,z].join(','),air='aw:air';
let assertions=0,bodySamples=0,bodyBoxChecks=0,blockedSamples=0,walkEdges=0,routeSegments=0,edgeChecks=0,exposedDrops=0,floraCells=0,floraBoxes=0,floraIntersections=0,footprintColumns=0,foundationVolume=0,exteriorReads=0,spanCells=0;
const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);},sites=[],issues=[],directions=[[1,0],[-1,0],[0,1],[0,-1]];
const intersects=(a,b)=>a[0]<b[3]-1e-9&&a[3]>b[0]+1e-9&&a[1]<b[4]-1e-9&&a[4]>b[1]+1e-9&&a[2]<b[5]-1e-9&&a[5]>b[2]+1e-9;
for(const [b,x,z,rotation] of [[1,-4992,-5016,0],[2,-4236,-4986,0],[5,-3468,-5016,0],[0,-1176,-5016,0],[3,4242,-4992,0],[4,-1902,-4998,1]]){
 const a=architecture21(b,0),r=reviewOrientedRaisedSurface({world:w,building:a,x,z,rotation,solid,experimental:true});eq(r.reason,'review-only');const q=r.plan,m=new Map(q.cells.map(c=>[key(c.x,c.y,c.z),c.material])),cell=(x,y,z)=>m.get(key(x,y,z))??w.cell(x,y,z),turn=c=>{let {x,z}=c;for(let n=0;n<rotation;n++)[x,z]=[-z,x];return {...c,x,z};};
 const floors=a.cells.filter(c=>c.y===0).map(turn),support=new Set(q.supportColumns),walk=new Map(),counts={body:0,blocked:0,drops:0,flora:0,floraIntersections:0,edges:0,spans:0};const issue=(kind,facts)=>{if(issues.length<80)issues.push({biome:a.biome,kind,...facts});};
 function body(px,py,pz){const box=[px-.3,py,pz-.3,px+.3,py+1.72,pz+.3];bodySamples++;counts.body++;let blocked=false;
  for(let xx=Math.floor(box[0]);xx<=Math.floor(box[3]-1e-9);xx++)for(let yy=Math.floor(box[1]);yy<=Math.floor(box[4]-1e-9);yy++)for(let zz=Math.floor(box[2]);zz<=Math.floor(box[5]-1e-9);zz++){const v=cell(xx,yy,zz);if(v===air)continue;const mat=materials.get(v);eq(!!mat,true);if(!mat.solid)continue;for(const p of mat.boxes){bodyBoxChecks++;if(intersects(box,[p[0]+xx,p[1]+yy,p[2]+zz,p[3]+xx,p[4]+yy,p[5]+zz]))blocked=true;}}
  if(blocked){blockedSamples++;counts.blocked++;issue('body-overlap',{px,py,pz});}return !blocked;}
 function segment(p,q){for(let i=0;i<=8;i++){const t=i/8;body(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t);}}
 for(const c of floors){const xx=x+c.x,zz=z+c.z,h=w.surface(xx,zz).height;footprintColumns++;eq(solid(w.cell(xx,h,zz)),true);
  for(let yy=h+1;yy<q.y;yy++){foundationVolume++;const v=w.cell(xx,yy,zz);if(v===air)continue;eq(cell(xx,yy,zz),v);eq(m.has(key(xx,yy,zz)),false);const mat=materials.get(v);eq(!!mat,true);eq(mat.solid,false);floraCells++;counts.flora++;
   for(const b of mat.boxes){floraBoxes++;const fb=[b[0]+xx,b[1]+yy,b[2]+zz,b[3]+xx,b[4]+yy,b[5]+zz];for(let ix=Math.floor(fb[0]);ix<=Math.floor(fb[3]-1e-9);ix++)for(let iy=Math.floor(fb[1]);iy<=Math.floor(fb[4]-1e-9);iy++)for(let iz=Math.floor(fb[2]);iz<=Math.floor(fb[5]-1e-9);iz++)if(m.has(key(ix,iy,iz))&&intersects(fb,[ix,iy,iz,ix+1,iy+1,iz+1])){floraIntersections++;counts.floraIntersections++;issue('flora-intersection',{x:xx,y:yy,z:zz,material:v});}}
  }
  if(!support.has(key(c.x,0,c.z))){spanCells++;counts.spans++;eq(directions.some(([u,v])=>support.has(key(c.x+u,0,c.z+v))),true);}
  if(cell(xx,q.y+1,zz)===air&&cell(xx,q.y+2,zz)===air){eq(solid(cell(xx,q.y,zz)),true);walk.set(key(xx,q.y+1,zz),[xx+.5,q.y+1,zz+.5]);}
 }
 eq(walk.size,q.reachable);eq(counts.flora,q.preserved);
 for(const p of walk.values()){body(...p);for(const [dx,dz] of directions){const xx=Math.floor(p[0])+dx,zz=Math.floor(p[2])+dz,yy=p[1],next=walk.get(key(xx,yy,zz));if(next){walkEdges++;segment(p,next);continue;}
  edgeChecks++;counts.edges++;if(solid(cell(xx,yy,zz))||solid(cell(xx,yy+1,zz)))continue;let drop=0;while(drop<8&&!solid(cell(xx,yy-1-drop,zz)))drop++;if(drop>=2){exposedDrops++;counts.drops++;issue('exposed-drop',{x:xx,y:yy,z:zz,drop});}
 }}
 for(const route of q.routes)for(let i=0;i<route.length;i++){const v=route[i],p=[v.x+.5,v.y,v.z+.5];body(...p);if(i){const u=route[i-1],prev=[u.x+.5,u.y,u.z+.5],top=Math.max(prev[1],p[1]);segment(prev,[prev[0],top,prev[2]]);segment([prev[0],top,prev[2]],[p[0],top,p[2]]);segment([p[0],top,p[2]],p);routeSegments++;
  for(const [dx,dz] of directions){if(dx===v.x-u.x&&dz===v.z-u.z||dx===u.x-v.x&&dz===u.z-v.z)continue;const xx=v.x+dx,zz=v.z+dz;edgeChecks++;counts.edges++;if(solid(cell(xx,v.y,zz))||solid(cell(xx,v.y+1,zz)))continue;let drop=0;while(drop<8&&!solid(cell(xx,v.y-1-drop,zz)))drop++;if(drop>=2){exposedDrops++;counts.drops++;issue('approach-drop',{x:xx,y:v.y,z:zz,drop});}}
 }}
 // Full one-cell exterior shell of actual proposal bounds, original materials unchanged.
 const min=[Math.min(...q.cells.map(c=>c.x)),Math.min(...q.cells.map(c=>c.y)),Math.min(...q.cells.map(c=>c.z))],max=[Math.max(...q.cells.map(c=>c.x)),Math.max(...q.cells.map(c=>c.y)),Math.max(...q.cells.map(c=>c.z))];
 for(let xx=min[0]-1;xx<=max[0]+1;xx++)for(let yy=min[1]-1;yy<=max[1]+1;yy++)for(let zz=min[2]-1;zz<=max[2]+1;zz++){if(xx!==min[0]-1&&xx!==max[0]+1&&yy!==min[1]-1&&yy!==max[1]+1&&zz!==min[2]-1&&zz!==max[2]+1)continue;eq(cell(xx,yy,zz),w.cell(xx,yy,zz));exteriorReads++;}
 sites.push({biome:a.biome,...counts});
}
eq(floraCells,198);eq(sites.length,6);
console.log('S99 AW raised physical envelope review',JSON.stringify({assertions,bodySamples,bodyBoxChecks,blockedSamples,walkEdges,routeSegments,edgeChecks,exposedDrops,floraCells,floraBoxes,floraIntersections,footprintColumns,foundationVolume,exteriorReads,spanCells,sites,issues,originalSurfaceQualified:false,placementAuthorized:false}));
