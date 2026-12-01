import {dungeonBody24,rayDevice24,deviceFaces24} from './dungeon-physical-twentyfour.mjs';
import {puzzleStep22} from './puzzles-twentytwo.mjs';
const AIR='aw:air',EPS=1e-9,issued=new WeakMap();
const finite=v=>v&&[v.x,v.y,v.z].every(Number.isFinite);
export function physicalDungeon25(b,open=[]){
 const view=dungeonBody24(b,open);if(!view)return null;const q=Object.freeze({layout:view.layout,cell:view.cell});issued.set(q,{view,b,open:new Set(open)});return q;
}
// Analytic segment vs Minkowski-expanded voxel. Contact without penetration is allowed.
// Exact within the bounded straight-line AABB model; no engine acceleration/jump claim.
export function continuousSweep25(q,a,b,{width=.6,height=1.8}={}){
 if(!issued.has(q)||!finite(a)||!finite(b)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||width>1||height<=0||height>3||Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>8)return false;
 const o=[a.x,a.y,a.z],d=[b.x-a.x,b.y-a.y,b.z-a.z],ext=[width/2,0,width/2],top=[width/2,height,width/2];
 const low=o.map((v,i)=>Math.floor(Math.min(v,v+d[i])-ext[i])),high=o.map((v,i)=>Math.floor(Math.max(v,v+d[i])+top[i]));
 for(let z=low[2];z<=high[2];z++)for(let y=low[1];y<=high[1];y++)for(let x=low[0];x<=high[0];x++){
 if(q.cell(x,y,z)===AIR)continue;const v=[x,y,z];let enter=0,exit=1;
 for(let i=0;i<3;i++){const lo=v[i]-top[i]+EPS,hi=v[i]+1+ext[i]-EPS;if(d[i]===0){if(o[i]<lo||o[i]>hi){enter=2;break;}}else{const t0=(lo-o[i])/d[i],t1=(hi-o[i])/d[i];enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));if(enter>exit)break;}}
 if(enter<=exit&&enter<=1&&exit>=0)return false;
 }return true;
}
// Gate intent is constrained to its exact directed graph edge. Physical opening alone is not authority.
export function gateIntent25(q,id,from,to,revision){
 const a=issued.get(q);if(!a||!Number.isSafeInteger(revision)||revision<0||revision===Number.MAX_SAFE_INTEGER||!a.open.has(id))return null;
 const g=q.layout.gates.find(v=>v.id===id);if(!g||g.from!==from||g.to!==to)return null;
 return Object.freeze({kind:'request-owner-directed-transition',id,from,to,expectedRevision:revision});
}
// Outward CCW face corners; two triangles per face. Local CPU buffers only.
const corners=[[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]];
const normals=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
export function deviceMesh25(q,id){
 const a=issued.get(q);if(!a)return null;const faces=deviceFaces24(a.view,id);if(!faces)return null;
 const palette=[...new Set(faces.map(f=>f.material))].sort(),vertices=new Float32Array(faces.length*4*6),materials=new Uint16Array(faces.length*4),indices=new Uint16Array(faces.length*6);
 for(let i=0;i<faces.length;i++){const f=faces[i],n=normals[f.face];for(let j=0;j<4;j++){const c=corners[f.face][j];vertices.set([f.x+c[0],f.y+c[1],f.z+c[2],...n],(i*4+j)*6);materials[i*4+j]=palette.indexOf(f.material);}const k=i*4;indices.set([k,k+1,k+2,k,k+2,k+3],i*6);}
 return Object.freeze({palette:Object.freeze(palette),vertices,materials,indices,faces:faces.length,bytes:vertices.byteLength+materials.byteLength+indices.byteLength});
}
// Ray-derived target from exact local geometry, not caller-supplied hit coordinate.
export function observedDeviceStep25(q,state,e){
 const a=issued.get(q);if(!a||!e||!finite(e.origin)||!finite(e.target)||!finite(e.position))return null;
 const device=q.layout.devices.find(v=>v.id===e.device);if(!device||e.position.x!==device.approach.x||e.position.y!==device.approach.y||e.position.z!==device.approach.z||Math.abs(e.origin.x-(e.position.x+.5))>.3||Math.abs(e.origin.z-(e.position.z+.5))>.3||e.origin.y<e.position.y+1||e.origin.y>e.position.y+1.8)return null;
 const hit=rayDevice24(a.view,e.origin,e.target);if(!hit||hit.x!==device.interaction.x||hit.y!==device.interaction.y||hit.z!==device.interaction.z)return null;
 const trial=q.layout.rooms.find(r=>r.id===state?.room);if(!trial)return null;
 return puzzleStep22(a.b,state,{...e,marker:device.marker,observedMaterial:q.cell(e.position.x,e.position.y-1,e.position.z),position:{x:e.position.x-trial.x,y:e.position.y,z:e.position.z-trial.z}});
}
