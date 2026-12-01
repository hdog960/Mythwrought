import {planAerial22,aerialOverlay22} from './aerial-family-twentytwo.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
// Local preview selection only. Not a host reservation store or GPU owner allocator.
// Resolve one candidate per lattice site, reject footprint overlap, cap exact packed bytes.
export function islandResidency22(world,requests,{experimental=false,byteCap=2097152,maxSites=8}={}){
 if(experimental!==true||!Array.isArray(requests)||requests.length>32||!Number.isSafeInteger(byteCap)||byteCap<0||byteCap>2097152||!Number.isSafeInteger(maxSites)||maxSites<1||maxSites>8)return null;
 const selected=[],rejected=[],sites=new Set(),occupied=new Set();let bytes=0;
 for(const r of requests){
 if(!r||![r.i,r.j,r.family].every(Number.isSafeInteger)||![4,5].includes(r.family))return null;
 const id=r.i+','+r.j;if(sites.has(id)){rejected.push({id,reason:'site-reserved'});continue;}
 if(selected.length>=maxSites){rejected.push({id,reason:'site-cap'});continue;}
 const p=planAerial22(world,r.i,r.j,{experimental:true,family:r.family});if(!p){rejected.push({id,reason:'geometry'});continue;}
 const o=aerialOverlay22(world,p,{experimental:true}),keys=o.cells.map(c=>key(c.x,c.y,c.z));if(keys.some(k=>occupied.has(k))){rejected.push({id,reason:'overlap'});continue;}
 // Local packed face descriptors (not renderer vertex buffers), material table is local.
 const palette=[...new Set(o.cells.map(c=>c.material))].sort(),mat=new Map(palette.map((v,i)=>[v,i])),faces=[];
 for(const c of o.cells)for(let f=0;f<6;f++){const [dx,dy,dz]=dirs[f];if(o.cell(c.x+dx,c.y+dy,c.z+dz)!=='aw:air')continue;faces.push(c.x,c.y,c.z,f,mat.get(c.material));}
 const dataBytes=faces.length*4,paletteBytes=palette.reduce((s,v)=>s+v.length*2,0),total=dataBytes+paletteBytes;
 if(total>884736||bytes+total>byteCap){rejected.push({id,reason:'byte-cap'});continue;}
 const packed=Int32Array.from(faces);bytes+=total;sites.add(id);for(const k of keys)occupied.add(k);
 selected.push(Object.freeze({id,plan:p,palette:Object.freeze(palette),packed,bytes:total,faceCount:packed.length/5}));
 }
 return Object.freeze({selected:Object.freeze(selected),rejected:Object.freeze(rejected.map(Object.freeze)),bytes,requiresHostBudget:true});
}
