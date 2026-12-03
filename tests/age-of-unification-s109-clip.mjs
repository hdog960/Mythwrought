import {predictClipRaster} from '../src/age-of-integration/aw-clip-raster-diagnostic.mjs';

import {openProvenanceGpu} from './uni-s105-provenance-harness.mjs';
import {packTriangleProvenance,capturedDepthPlane,decodeUint,decodeDepthFloat,S104_DEPTH_LIMIT} from '../src/age-of-integration/aw-perspective-provenance.mjs';
import {perspectiveCamera,buildPerspectiveOracle,packPerspectiveGeometry} from '../src/age-of-integration/aw-perspective-diagnostic.mjs';
import {packFaceIds} from '../src/age-of-integration/aw-section-gpu-probe.mjs';
import {buildSourceVoxelExterior} from '../src/age-of-integration/aw-source-voxel-exterior.mjs';
import {buildGuardRepresentation} from '../src/age-of-integration/aw-guard-representation.mjs';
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
const prior=[{"biome":"elderwood","kind":"exposed-drop","x":-4993,"y":46,"z":-5022,"drop":5},{"biome":"elderwood","kind":"exposed-drop","x":-4991,"y":46,"z":-5022,"drop":4},{"biome":"elderwood","kind":"exposed-drop","x":-4993,"y":46,"z":-5010,"drop":4},{"biome":"elderwood","kind":"exposed-drop","x":-4991,"y":46,"z":-5010,"drop":3},{"biome":"elderwood","kind":"approach-drop","x":-4991,"y":45,"z":-5022,"drop":3},{"biome":"elderwood","kind":"approach-drop","x":-4993,"y":45,"z":-5022,"drop":4},{"biome":"elderwood","kind":"approach-drop","x":-4991,"y":44,"z":-5023,"drop":2},{"biome":"elderwood","kind":"approach-drop","x":-4993,"y":44,"z":-5023,"drop":3},{"biome":"elderwood","kind":"approach-drop","x":-4993,"y":43,"z":-5024,"drop":2},{"biome":"elderwood","kind":"approach-drop","x":-4991,"y":45,"z":-5010,"drop":2},{"biome":"elderwood","kind":"approach-drop","x":-4993,"y":45,"z":-5010,"drop":3},{"biome":"fungal-expanse","kind":"exposed-drop","x":-4237,"y":44,"z":-4992,"drop":2},{"biome":"fungal-expanse","kind":"exposed-drop","x":-4235,"y":44,"z":-4992,"drop":3},{"biome":"fungal-expanse","kind":"exposed-drop","x":-4237,"y":44,"z":-4980,"drop":2},{"biome":"fungal-expanse","kind":"exposed-drop","x":-4235,"y":44,"z":-4980,"drop":2},{"biome":"fungal-expanse","kind":"approach-drop","x":-4235,"y":43,"z":-4992,"drop":2},{"biome":"golden-savannah","kind":"exposed-drop","x":-3469,"y":44,"z":-5023,"drop":3},{"biome":"golden-savannah","kind":"exposed-drop","x":-3467,"y":44,"z":-5023,"drop":3},{"biome":"golden-savannah","kind":"exposed-drop","x":-3469,"y":44,"z":-5009,"drop":6},{"biome":"golden-savannah","kind":"exposed-drop","x":-3467,"y":44,"z":-5009,"drop":5},{"biome":"golden-savannah","kind":"approach-drop","x":-3467,"y":43,"z":-5023,"drop":2},{"biome":"golden-savannah","kind":"approach-drop","x":-3469,"y":43,"z":-5023,"drop":2},{"biome":"golden-savannah","kind":"approach-drop","x":-3467,"y":43,"z":-5009,"drop":4},{"biome":"golden-savannah","kind":"approach-drop","x":-3469,"y":43,"z":-5009,"drop":5},{"biome":"golden-savannah","kind":"approach-drop","x":-3467,"y":42,"z":-5008,"drop":4},{"biome":"golden-savannah","kind":"approach-drop","x":-3469,"y":42,"z":-5008,"drop":4},{"biome":"golden-savannah","kind":"approach-drop","x":-3467,"y":41,"z":-5007,"drop":3},{"biome":"golden-savannah","kind":"approach-drop","x":-3469,"y":41,"z":-5007,"drop":3},{"biome":"golden-savannah","kind":"approach-drop","x":-3467,"y":40,"z":-5006,"drop":2},{"biome":"golden-savannah","kind":"approach-drop","x":-3469,"y":40,"z":-5006,"drop":2},{"biome":"golden-savannah","kind":"approach-drop","x":-3467,"y":39,"z":-5005,"drop":2},{"biome":"golden-savannah","kind":"approach-drop","x":-3469,"y":39,"z":-5005,"drop":2},{"biome":"verdant-highlands","kind":"exposed-drop","x":-1177,"y":30,"z":-5022,"drop":2},{"biome":"verdant-highlands","kind":"exposed-drop","x":-1175,"y":30,"z":-5022,"drop":2},{"biome":"verdant-highlands","kind":"exposed-drop","x":-1177,"y":30,"z":-5010,"drop":3},{"biome":"verdant-highlands","kind":"exposed-drop","x":-1175,"y":30,"z":-5010,"drop":3},{"biome":"verdant-highlands","kind":"approach-drop","x":-1175,"y":29,"z":-5010,"drop":2},{"biome":"verdant-highlands","kind":"approach-drop","x":-1177,"y":29,"z":-5010,"drop":2},{"biome":"dreadmire","kind":"exposed-drop","x":4241,"y":24,"z":-4999,"drop":3},{"biome":"dreadmire","kind":"exposed-drop","x":4243,"y":24,"z":-4999,"drop":3},{"biome":"dreadmire","kind":"exposed-drop","x":4241,"y":24,"z":-4985,"drop":2},{"biome":"dreadmire","kind":"approach-drop","x":4243,"y":23,"z":-4999,"drop":2},{"biome":"dreadmire","kind":"approach-drop","x":4241,"y":23,"z":-4999,"drop":2},{"biome":"prismatic-valley","kind":"exposed-drop","x":-1895,"y":34,"z":-4999,"drop":4},{"biome":"prismatic-valley","kind":"exposed-drop","x":-1895,"y":34,"z":-4997,"drop":4},{"biome":"prismatic-valley","kind":"exposed-drop","x":-1909,"y":34,"z":-4999,"drop":2},{"biome":"prismatic-valley","kind":"exposed-drop","x":-1909,"y":34,"z":-4997,"drop":2},{"biome":"prismatic-valley","kind":"approach-drop","x":-1895,"y":33,"z":-4997,"drop":3},{"biome":"prismatic-valley","kind":"approach-drop","x":-1895,"y":33,"z":-4999,"drop":3},{"biome":"prismatic-valley","kind":"approach-drop","x":-1894,"y":32,"z":-4997,"drop":2},{"biome":"prismatic-valley","kind":"approach-drop","x":-1894,"y":32,"z":-4999,"drop":2}],w=createComposedWorld(createAetherwildsProvider({worldSeed:9801,isolatedCandidate:true}),{expandedMorphology:true}),solidIds=new Set(CANDIDATE_MATERIALS.filter(c=>c.solid).map(c=>c.id)),solid=v=>solidIds.has(v),air='aw:air',key=(x,y,z)=>[x,y,z].join(',');
import {crossesBox,overlaps} from '../src/age-of-integration/aw-side-panel-review.mjs';
const panelsByBiome={"elderwood":[[-4993,45.75,-5010,-4992,47.25,-5009.9375],[-4991,43.75,-5023,-4990.9375,45.25,-5022],[-4992.0625,44.75,-5010,-4992,46.25,-5009]],"fungal-expanse":[[-4235,43.75,-4980,-4234,45.25,-4979.9375]],"golden-savannah":[[-3467,43.75,-5009,-3466,45.25,-5008.9375],[-3467,42.75,-5009,-3466.9375,44.25,-5008],[-3467,40.75,-5007,-3466.9375,42.25,-5006],[-3468.0625,40.75,-5007,-3468,42.25,-5006],[-3468.0625,39.75,-5006,-3468,41.25,-5005]],"verdant-highlands":[],"dreadmire":[[4241,23.75,-4998.0625,4242,25.25,-4998],[4241.9375,22.75,-4999,4242,24.25,-4998]],"prismatic-valley":[[-1895,33.75,-4999,-1894.9375,35.25,-4998],[-1908.0625,33.75,-4999,-1908,35.25,-4998],[-1895,32.75,-4998.0625,-1894,34.25,-4998],[-1894,31.75,-4997,-1893,33.25,-4996.9375]]};
const descriptors=new Map([...CANDIDATE_MATERIALS,...VERDANT_PLANTS,...EXTRA_VERDANT,...ELDER_FLORA,...ELDER_MORE,...FUNGAL_FLORA,...FUNGAL_MORE,...DREAD_FLORA,...FLORA9.flat(),...FLORA10.flat()].map(m=>[m.id,m]));
const volume=b=>(b[3]-b[0])*(b[4]-b[1])*(b[5]-b[2]),intersection=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3]),Math.min(a[4],b[4]),Math.min(a[5],b[5])];
function subtract(a,b){if(!overlaps(a,b))return [a];const i=intersection(a,b),out=[],r=a.slice();for(let k=0;k<3;k++){if(r[k]<i[k]){const s=r.slice();s[k+3]=i[k];out.push(s);r[k]=i[k];}if(r[k+3]>i[k+3]){const s=r.slice();s[k]=i[k+3];out.push(s);r[k+3]=i[k+3];}}return out;}
function unionBoxes(boxes){const out=[];for(const b of boxes){let pieces=[b];for(const old of out)pieces=pieces.flatMap(p=>subtract(p,old));out.push(...pieces);}return out;}
const edgeRule='upper-right';
const gpu=await openProvenanceGpu(),results=[];
try {
let inputBoxes=0,unionParts=0,unionPairChecks=0,coverageChecks=0,descriptorChecks=0,descriptorPositiveIntersections=0,unionWalkingChecks=0,crossings=0,corners=0,blocked=0,blockedCorners=0,faces=0,unionVolume=0,rawVolume=0,uncovered=[],positiveProbe=0,negativeProbe=0;
let assertions=0,witnesses=0,uniqueTargets=0,covered=0,guardCells=0,physicalComparisons=0,positiveControls=0,negativeControls=0,groundContacts=0,retainedNaturalCells=0;
const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);},issues=[],sites=[],refusals={},intersect=(a,b)=>a[0]<b[3]-1e-9&&a[3]>b[0]+1e-9&&a[1]<b[4]-1e-9&&a[4]>b[1]+1e-9&&a[2]<b[5]-1e-9&&a[5]>b[2]+1e-9;
function swept(p,q){return [Math.min(p[0],q[0])-.3,Math.min(p[1],q[1]),Math.min(p[2],q[2])-.3,Math.max(p[0],q[0])+.3,Math.max(p[1],q[1])+1.72,Math.max(p[2],q[2])+.3];}
const cube=(x,y,z)=>[x,y,z,x+1,y+1,z+1];
for(const [b,x,z,rotation] of [[1,-4992,-5016,0],[2,-4236,-4986,0],[5,-3468,-5016,0],[0,-1176,-5016,0],[3,4242,-4992,0],[4,-1902,-4998,1]]){
 const a=architecture21(b,0),p=reviewOrientedRaisedSurface({world:w,building:a,x,z,rotation,solid,experimental:true}).plan;eq(!!p,true);
 const orig=new Map(p.cells.map(c=>[key(c.x,c.y,c.z),c.material])),extra=new Map(),base=(x,y,z)=>orig.get(key(x,y,z))??w.cell(x,y,z),cell=(x,y,z)=>extra.get(key(x,y,z))??base(x,y,z);
 const turn=c=>{let {x,z}=c;for(let n=0;n<rotation;n++)[x,z]=[-z,x];return {...c,x,z};},walk=new Map(),sweeps=[];
 for(const c of a.cells.filter(c=>c.y===0).map(turn)){const xx=x+c.x,zz=z+c.z,yy=p.y+1;if(base(xx,yy,zz)===air&&base(xx,yy+1,zz)===air)walk.set(key(xx,yy,zz),[xx+.5,yy,zz+.5]);}
 for(const v of walk.values()){sweeps.push(swept(v,v));for(const [dx,dz] of [[1,0],[0,1]]){const u=walk.get(key(Math.floor(v[0])+dx,v[1],Math.floor(v[2])+dz));if(u)sweeps.push(swept(v,u));}}
 for(const route of p.routes)for(let i=0;i<route.length;i++){const v=route[i],q=[v.x+.5,v.y,v.z+.5];sweeps.push(swept(q,q));if(i){const u=route[i-1],r=[u.x+.5,u.y,u.z+.5],top=Math.max(r[1],q[1]),s=[r[0],top,r[2]],t=[q[0],top,q[2]];sweeps.push(swept(r,s),swept(s,t),swept(t,q));}}
 eq(walk.size,p.reachable);
 // Positive and negative geometric controls on an actual original solid cube.
 const sample=p.cells.find(c=>solid(c.material));eq(!!sample,true);const bx=cube(sample.x,sample.y,sample.z);
 eq(intersect(bx,swept([sample.x+.5,sample.y,sample.z+.5],[sample.x+.5,sample.y,sample.z+.5])),true);positiveControls++;
 eq(intersect(bx,swept([sample.x+.5,sample.y+1,sample.z+.5],[sample.x+.5,sample.y+1,sample.z+.5])),false);negativeControls++;
 const routePoints=new Map(p.routes.flat().map(v=>[key(v.x,v.y,v.z),[v.x+.5,v.y,v.z+.5]]));
 const targets=prior.filter(v=>v.biome===a.biome),groups=new Map();for(const v of targets){const k=key(v.x,v.y,v.z);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(v);}uniqueTargets+=groups.size;witnesses+=targets.length;
 let localCovered=0,localCells=0;const ar=w.arrival(),protectedAt=(xx,zz)=>{if(Math.max(Math.abs(xx-Math.floor(ar.x)),Math.abs(zz-Math.floor(ar.z)))<=8)return true;const e=w.entrance(Math.floor(xx/256),Math.floor(zz/256));return !!(e&&xx>=e.start-2&&xx<=e.end+5&&Math.abs(zz-e.z)<=4||w.aerialSite(Math.floor(xx/192),Math.floor(zz/192))||w.wonderSite(Math.floor(xx/192),Math.floor(zz/192)));};
 for(const [k,vs] of groups){const {x:xx,y:yy,z:zz,drop}=vs[0];let depth=0;while(depth<8&&!solid(base(xx,yy-1-depth,zz)))depth++;eq(depth,drop);eq(depth>=2,true);
  let reason=null,foot=yy-1-depth;const pending=[];
  if(depth>=8&&!solid(cell(xx,foot,zz)))reason='no-ground';
  if(w.surface(xx,zz).biome!==a.biome||protectedAt(xx,zz)||yy+1>110)reason='protected-or-height';
  for(let h=foot+1;h<=yy+1&&!reason;h++){if(extra.has(key(xx,h,zz)))continue;const v=base(xx,h,zz);if(v!==air){reason='source-or-original-obstruction';retainedNaturalCells++;break;}const bb=cube(xx,h,zz);for(const sweep of sweeps){physicalComparisons++;if(intersect(bb,sweep)){reason='walking-envelope';break;}}if(!reason)pending.push([xx,h,zz]);}
  if(reason){refusals[reason]=(refusals[reason]??0)+1;issues.push({biome:a.biome,x:xx,y:yy,z:zz,drop,reason});continue;}
  eq(solid(cell(xx,foot,zz)),true);groundContacts++;for(const [xx,h,zz] of pending){eq(w.cell(xx,h,zz),air);eq(orig.has(key(xx,h,zz)),false);extra.set(key(xx,h,zz),a.cells[0].material);localCells++;}
  eq(solid(cell(xx,yy,zz)),true);eq(solid(cell(xx,yy+1,zz)),true);covered+=vs.length;localCovered+=vs.length;
 }
 for(const [k,mat] of extra){const [xx,yy,zz]=k.split(',').map(Number);eq(solid(mat),true);eq(solid(cell(xx,yy-1,zz)),true);for(const s of sweeps){physicalComparisons++;eq(intersect(cube(xx,yy,zz),s),false);}}
 const inputs=[...extra.keys()].map(k=>cube(...k.split(',').map(Number))).concat(panelsByBiome[a.biome]??[]),union=unionBoxes(inputs);
 const rep=buildGuardRepresentation(union);
 const min=[0,1,2].map(i=>Math.floor(Math.min(...union.map(b=>b[i])))-9),max=[0,1,2].map(i=>Math.ceil(Math.max(...union.map(b=>b[i+3])))+9);
 const terrain=buildSourceVoxelExterior((...q)=>!!descriptors.get(w.cell(...q))?.solid,min,max);
 const guardVerts=new Float32Array(rep.triangles.flatMap(t=>t.flatMap(p=>p.map((v,i)=>v-min[i])))),oracle=buildPerspectiveOracle(guardVerts,terrain.vertices),packed=packPerspectiveGeometry(guardVerts,terrain.vertices);
 const center=[0,1,2].map(i=>(Math.min(...union.map(b=>b[i]))+Math.max(...union.map(b=>b[i+3])))/2-min[i]);
 const cams=[[18,12,17],[-17,9,16],[13,6,-19]].map(d=>perspectiveCamera(center.map((v,i)=>v+d[i]),center));
 const batch=await gpu.draw(packTriangleProvenance(packed),cams),out={biome:a.biome,pixels:0,covered:0,primitiveMismatch:0,categoryMismatch:0,coverageMismatch:0,depthResiduals:0,depthMax:0,coplanarAdjacent:0,models:{},elderwood:[]};
 const allVerts=[...guardVerts,...terrain.vertices],cat=id=>id===0?0:id<=guardVerts.length/9?1:2;
 function sharedCoplanar(a,b){if(!a||!b||cat(a)!==cat(b))return false;const points=id=>Array.from({length:3},(_,j)=>allVerts.slice((id-1)*9+j*3,(id-1)*9+j*3+3)),p=points(a),q=points(b),shared=p.filter(v=>q.some(w=>v.every((x,i)=>x===w[i]))).length;if(shared!==2)return false;const u=p[1].map((v,i)=>v-p[0][i]),v=p[2].map((v,i)=>v-p[0][i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];return q.every(v=>Math.abs(v.reduce((s,x,i)=>s+(x-p[0][i])*n[i],0))<1e-9);}
 for(let j=0;j<cams.length;j++){const b=batch.results[j];eq(b.clip.length,oracle.count*12);
 const models=[['full',{sideClip:true}],['floatClip',{sideClip:true,clipMode:'float'}],['weightedClip',{sideClip:true,clipMode:'weighted'}],['fan1',{sideClip:true,fan:1}],['fan2',{sideClip:true,fan:2}],['originalPlane',{sideClip:true,depthMode:'original'}],['originalFloatPlane',{sideClip:true,depthMode:'original-f32'}],['floatProjection',{sideClip:true,projection:'float'}]].map(([name,opts])=>[name,predictClipRaster(b.clip,16,batch.subpixel,{...opts,edgeRule})]);const m=models[0][1];
 for(let i=0;i<256;i++){const tri=decodeUint(b.winner,4*i),d=decodeDepthFloat(b.depth,4*i),pred=m.winner[i];out.pixels++;if(tri)out.covered++;if(pred!==tri){out.primitiveMismatch++;if(sharedCoplanar(pred,tri))out.coplanarAdjacent++;}if(cat(pred)!==cat(tri))out.categoryMismatch++;if(!!pred!==!!tri)out.coverageMismatch++;
 if(tri&&pred){const e=Math.abs(m.depth[i]-d);out.depthMax=Math.max(out.depthMax,e);if(e>S104_DEPTH_LIMIT)out.depthResiduals++;}
 for(const [name,r] of models){const x=out.models[name]??={primitive:0,category:0,coverage:0,depth:0,max:0};const p=r.winner[i];if(p!==tri)x.primitive++;if(cat(p)!==cat(tri))x.category++;if(!!p!==!!tri)x.coverage++;if(p&&tri){const e=Math.abs(r.depth[i]-d);x.max=Math.max(x.max,e);if(e>S104_DEPTH_LIMIT)x.depth++;}}
 if(pred!==tri||tri&&pred&&Math.abs(m.depth[i]-d)>S104_DEPTH_LIMIT){const cp=id=>id?b.clip.slice((id-1)*12,id*12):null;out.elderwood.push({view:j,x:i%16,y:Math.floor(i/16),tri,pred,gpu:d,cpu:m.depth[i],actualClip:cp(tri),predictedClip:cp(pred),alternatives:models.map(([name,r])=>({name,id:r.winner[i],depth:r.depth[i]}))});}
 }}
 eq(out.pixels,768);results.push(out);inputBoxes+=inputs.length;unionParts+=union.length;
}
eq(inputBoxes,138);eq(unionParts,142);
const floatPlaneQualified=results.every(({models:{originalFloatPlane:m}})=>
 !m.primitive&&!m.depth&&!m.coverage&&!m.category);
console.log('S109 independent clip arithmetic and fan diagnosis',JSON.stringify({
 edgeRule,limit:S104_DEPTH_LIMIT,results,
 parityQualified:results.every(r=>!r.primitiveMismatch&&!r.depthResiduals&&!r.coverageMismatch),
 floatPlaneQualified
}));
assert.ok(floatPlaneQualified,'original float32 scanline depth or primitive parity failed');
}finally{await gpu.close();}
