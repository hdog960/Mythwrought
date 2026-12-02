import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../aw-source/src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../aw-source/src/aetherwilds/composed-world.mjs';
import {architecture21} from '../aw-source/src/aetherwilds/architecture-twentyone.mjs';
import {diagnoseSurface21} from '../aw-source/src/aetherwilds/surface-placement-twentyone.mjs';
import {CANDIDATE_MATERIALS,SYMBOLS} from '../aw-source/src/aetherwilds/material-port.mjs';
import {reviewRaisedSurface} from '../src/age-of-integration/aw-raised-surface-review.mjs';
let assertions=0,reads=0,originalAttempts=0,foundationWitnesses=0,verifiedCells=0,routePositions=0,preserved=0;
const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);},key=(x,y,z)=>[x,y,z].join(','),solidIds=new Set(CANDIDATE_MATERIALS.filter(v=>v.solid).map(v=>v.id)),known=new Set(SYMBOLS),solid=v=>solidIds.has(v),obstructions={},reasons={},alternatives={},witnesses=[],found=new Map(),budgets=new Map();
const w=createComposedWorld(createAetherwildsProvider({worldSeed:9801,isolatedCandidate:true}),{expandedMorphology:true});
let last=null;const traced={...w,cell:(x,y,z)=>{reads++;const value=w.cell(x,y,z);last={x,y,z,value};return value;}};
search:for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++)for(let dz=-24;dz<=24;dz+=6)for(let dx=-24;dx<=24;dx+=6){
 if(BIOMES.every(b=>(budgets.get(b)??0)>=64||found.has(b)))break search;
 const x=i*768+384+dx,z=j*768+384+dz,p=w.surface(x,z),b=p.biome;if(found.has(b)||(budgets.get(b)??0)>=64||w.aerialSite(Math.floor(x/192),Math.floor(z/192))||w.wonderSite(Math.floor(x/192),Math.floor(z/192)))continue;
 if(![[-4,-5],[-4,5],[4,-5],[4,5],[0,-7],[0,7]].every(([u,v])=>Math.abs(w.surface(x+u,z+v).height-p.height)<=2))continue;
 budgets.set(b,(budgets.get(b)??0)+1);originalAttempts++;last=null;
 const original=diagnoseSurface21(traced,x,z,{experimental:true});reasons[original.reason]=(reasons[original.reason]??0)+1;
 if(original.reason==='foundation-obstruction'){
  const hit={...last};eq(hit.value!=='aw:air',true);eq(w.cell(hit.x,hit.y,hit.z),hit.value);eq(known.has(hit.value),true);
  const floor=architecture21(BIOMES.indexOf(b),0).cells.filter(c=>c.y===0),high=Math.max(...floor.map(c=>w.surface(x+c.x,z+c.z).height)),h=w.surface(hit.x,hit.z).height;
  eq(hit.y>h&&hit.y<high+1,true);eq(floor.some(c=>c.x+x===hit.x&&c.z+z===hit.z),true);
  foundationWitnesses++;const kind=solid(hit.value)?'solid':'non-solid';const k=b+':'+kind+':'+hit.value;obstructions[k]=(obstructions[k]??0)+1;if(witnesses.length<12)witnesses.push({biome:b,site:[x,z],...hit,height:h,high,kind});
 }
 if(original.plan||!['foundation-obstruction','building-obstruction'].includes(original.reason))continue;
 const a=architecture21(BIOMES.indexOf(b),0),r=reviewRaisedSurface({world:w,building:a,x,z,solid,experimental:true});alternatives[r.reason]=(alternatives[r.reason]??0)+1;if(!r.plan)continue;
 const q=r.plan,map=new Map(q.cells.map(c=>[key(c.x,c.y,c.z),c.material]));eq(map.size,q.cells.length);eq(q.originalAccepted,false);eq(q.placementAuthorized,false);
 for(const c of q.cells){eq(w.cell(c.x,c.y,c.z),'aw:air');eq(solid(c.material),true);verifiedCells++;}
 for(const c of a.cells)eq(map.get(key(x+c.x,q.y+c.y,z+c.z)),c.material);
 const support=new Set(q.supportColumns),floor=a.cells.filter(c=>c.y===0);let omitted=0;
 for(const c of floor){const xx=x+c.x,zz=z+c.z,h=w.surface(xx,zz).height;eq(solid(w.cell(xx,h,zz)),true);
  if(support.has(key(c.x,0,c.z))){for(let yy=h+1;yy<q.y;yy++)eq(map.get(key(xx,yy,zz)),c.material);}else{
   eq([[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>support.has(key(c.x+u,0,c.z+v))),true);
   for(let yy=h+1;yy<q.y;yy++){if(w.cell(xx,yy,zz)!=='aw:air'){eq(map.has(key(xx,yy,zz)),false);omitted++;}}
  }}
 eq(omitted,q.preserved);preserved+=omitted;
 const cell=(x,y,z)=>map.get(key(x,y,z))??w.cell(x,y,z);for(const route of q.routes)for(const v of route){eq(solid(cell(v.x,v.y-1,v.z)),true);eq(cell(v.x,v.y,v.z),'aw:air');eq(cell(v.x,v.y+1,v.z),'aw:air');routePositions++;}
 found.set(b,{biome:b,x,y:q.y,z,authored:a.cells.length,cells:q.cells.length,support:q.supportColumns.length,floor:q.floorCount,preserved:q.preserved});
}
eq(foundationWitnesses>0,true);eq(Object.values(obstructions).reduce((a,b)=>a+b,0),foundationWitnesses);eq(reviewRaisedSurface({world:w}).reason,'boundary');
console.log('S98 AW surface obstruction and raised review',JSON.stringify({assertions,reads,originalAttempts,foundationWitnesses,reasons,obstructions,witnesses,alternatives,verifiedCells,routePositions,preserved,sites:[...found.values()],originalSurfaceQualified:false,placementAuthorized:false}));
