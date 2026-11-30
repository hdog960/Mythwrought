import {familyOverlay22} from './elevated-family-twentytwo.mjs';
import {aerialOverlay22} from './aerial-family-twentytwo.mjs';
const key=(x,y,z)=>[x,y,z].join(','),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const section=(x,y,z)=>key(Math.floor(x/16),Math.floor(y/16),Math.floor(z/16));
const cap=2097152,sectionCap=884736;
function bounds(cells){let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;for(const c of cells){minX=Math.min(minX,c.x);maxX=Math.max(maxX,c.x);minZ=Math.min(minZ,c.z);maxZ=Math.max(maxZ,c.z);}return Object.freeze({minX:minX-1,maxX:maxX+1,minZ:minZ-1,maxZ:maxZ+1});}
const intersects=(a,b)=>a.minX<=b.maxX&&a.maxX>=b.minX&&a.minZ<=b.maxZ&&a.maxZ>=b.minZ;
// Isolated deterministic staging preview. Exact issued plans only; conservative horizontal
// exclusion also reserves their approaches. No persistent reservation or GPU allocation.
export function stageSites23(world,requests,{experimental=false,byteCap=cap,maxSites=8}={}){
 if(experimental!==true||!Array.isArray(requests)||requests.length>16||!Number.isSafeInteger(byteCap)||byteCap<0||byteCap>cap||!Number.isSafeInteger(maxSites)||maxSites<1||maxSites>8)return null;
 const selected=[],rejected=[],sections=new Map(),boxes=[],ids=new Set();let bytes=0;
 for(const r of requests){
 if(!r||!['surface','aerial'].includes(r.kind)||!r.plan||typeof r.plan.id!=='string')return null;
 const id=r.plan.id;let overlay;try{overlay=r.kind==='surface'?familyOverlay22(world,r.plan,{experimental:true}):aerialOverlay22(world,r.plan,{experimental:true});}catch{return null;}
 if(ids.has(id)){rejected.push({id,reason:'duplicate'});continue;}
 if(selected.length>=maxSites){rejected.push({id,reason:'site-cap'});continue;}
 const box=bounds([...overlay.cells,...(r.plan.routes??[]).flat()]);if(boxes.some(b=>intersects(b,box))){rejected.push({id,reason:'spatial-conflict'});continue;}
 if(overlay.cells.length>32768){rejected.push({id,reason:'cell-cap'});continue;}
 const palette=[...new Set(overlay.cells.map(c=>c.material))].sort(),mat=new Map(palette.map((v,i)=>[v,i])),counts=new Map();
 // Count first; reject before allocating any packed descriptor arrays.
 for(const c of overlay.cells)for(const [dx,dy,dz] of dirs)if(overlay.cell(c.x+dx,c.y+dy,c.z+dz)==='aw:air'){const s=section(c.x,c.y,c.z);counts.set(s,(counts.get(s)??0)+1);}
 const paletteBytes=palette.reduce((s,v)=>s+v.length*2,0),dataBytes=[...counts.values()].reduce((s,n)=>s+n*20,0),total=dataBytes+paletteBytes;
 if(bytes+total>byteCap||[...counts].some(([s,n])=>(sections.get(s)??0)+n*20>sectionCap)){rejected.push({id,reason:'byte-cap'});continue;}
 const buffers=new Map([...counts].map(([s,n])=>[s,new Int32Array(n*5)])),offsets=new Map();
 for(const c of overlay.cells)for(let f=0;f<6;f++){const [dx,dy,dz]=dirs[f];if(overlay.cell(c.x+dx,c.y+dy,c.z+dz)!=='aw:air')continue;const s=section(c.x,c.y,c.z),n=offsets.get(s)??0;buffers.get(s).set([c.x,c.y,c.z,f,mat.get(c.material)],n);offsets.set(s,n+5);}
 for(const [s,n] of counts)sections.set(s,(sections.get(s)??0)+n*20);
 bytes+=total;ids.add(id);boxes.push(box);selected.push(Object.freeze({id,kind:r.kind,box,palette:Object.freeze(palette),buffers:Object.freeze([...buffers].map(([section,packed])=>Object.freeze({section,packed}))),bytes:total}));
 }
 return Object.freeze({selected:Object.freeze(selected),rejected:Object.freeze(rejected.map(Object.freeze)),bytes,sections:Object.freeze([...sections].map(([id,bytes])=>Object.freeze({id,bytes}))),requiresHostReservation:true});
}
