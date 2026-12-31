import {readOriginalTradeRouteTargets,orientedTradeShape}from'./src/civilization/trade-materializer.mjs'
import fs from'node:fs';import{resolveManualFivePackAsset as resolve}from'./src/builder-assets/manual-five-pack.mjs';import{resolveAuthoredPack3Asset as roof}from'./src/builder-assets/pack3.mjs';import{biome130Block as biome}from'./src/biome130-registry.mjs'
import{createHash}from'node:crypto'
const read=f=>JSON.parse(fs.readFileSync(f)),stock=new Map,cube=[[0,0,0,1,1,1]],key=([x,y,z])=>x+1024*z+1048576*y
function shape(v){
let {asset:a,orientation:o=v.facing??'north',variant:t=null}=v;if(o==='none')o='north';let k=[a,o,t].join();if(stock.has(k))return stock.get(k)
let pair
if(/^(live|builtin|base):(stone|wood|deepstone|crystal)$/.test(a))pair=[cube,cube]
else if(a.startsWith('biome130:')){let b=biome(a,typeof o==='number'?o:['north','east','south','west'].indexOf(o));pair=[b.boxes,b.boxes]}
else if(a.startsWith('pack3:')){let r=roof(a,o);pair=[r.parts.map(p=>p.box),r.shape.boxes]}
else {let r=resolve(a,{orientation:o,variant:t});pair=[r.visibleBoxes,r.collisionBoxes]}
stock.set(k,pair);return pair}
function test(v,sh,h,R,F){
let base=new Uint32Array(v.length+1),l=1,idx=new Map
for(let i=0;i<v.length;i++){let t=v[i].at;if(t[0]>=1023||t[2]>=1023||idx.has(key(t)))throw Error('coordinate');idx.set(key(t),i);base[i]=l;l+=sh[i][h].length}
let p=Uint32Array.from({length:l},(_,i)=>i)
function root(x){while(x!==p[x]){p[x]=p[p[x]];x=p[x]}return x}
function union(x,y){x=root(x);y=root(y);if(x!==y)p[Math.max(x,y)]=Math.min(x,y)}
for(let i=0;i<v.length;i++){
 let t=v[i].at,k=key(t),A=sh[i][h]
 for(let r=0;r<A.length;r++){
 let a=A[r];if(t[1]===0&&a[1]===0)union(0,base[i]+r)
 for(let d=0;d<4;d++){
 if(d<3&&a[d]>1e-9)continue
 let j=d===3?i:idx.get(k-(d===0?1:d===1?1048576:1024));if(j===undefined)continue
 let B=sh[j][h]
 for(let s=0;s<(d===3?r:B.length);s++){let b=B[s],n=0
 for(let z=0;z<3;z++){let off=z===d?1:0,w=Math.min(a[z+3],b[z+3]-off)-Math.max(a[z],b[z]-off);if(w< -1e-8){n=-1;break}if(w>1e-8)n++}
 if(n>=2)union(base[i]+r,base[j]+s)
 }
 }
 }}
let loose={},examples=[],parts=l-1,rooted=parts,roof=0,fixtures=0
for(let i=0;i<v.length;i++){let ok=true;for(let r=0;r<sh[i][h].length;r++)if(root(base[i]+r)){rooted--;ok=false;let a=v[i].asset;loose[a]=(loose[a]??0)+1;if(examples.length<4)examples.push([v[i].at,a,r])}
 if(ok&&R.has(key(v[i].at)))roof++;if(ok&&F.has(key(v[i].at)))fixtures++}
return {parts,rooted,roof,fixtures,loose,examples}}
import assert from'node:assert/strict'
import {fittedBearingRuntime as fit}from './src/civilization/fitted-bearing-runtime.mjs'
import {collides}from './src/voxel.mjs'
export function evidence(w,rows,origin,b,priorOwner,c){
 const manual=new Map([...w.manual14Layer.entries()].map(r=>[r.at.join(),r]))
 const R=new Set,F=new Set,pos=a=>a.map((v,i)=>v+origin[i])
 const parts=rows.map(r=>{
  const cell=pos(r.at),asset=r.asset
  if(/roof|rafter/.test(r.role)||asset.startsWith('pack3:'))R.add(key(r.at))
  if(/equipment-store/.test(r.role)||asset.startsWith('pack5:'))F.add(key(r.at))
  if(/^pack[14]/.test(asset)){
   const x=manual.get(cell.join());assert.equal(x?.asset,asset);assert.equal(x.variant,r.variant??(asset.startsWith('pack1:')?'lower':null))
   return [x.shape.visibleBoxes,x.shape.collisionBoxes]
  }
  if(asset.startsWith('pack3:')){
   let x=w.pack3Runtime.get(cell);assert.equal(x?.asset,asset)
   return [roof(x.asset,x.yaw).parts.map(p=>p.box).concat((fit.worldParts(w,cell,asset)??[]).map(p=>p.box)),w.pack3Runtime.readShape(...cell).boxes]
  }
  let more=[]
  if(asset.startsWith('pack2:')){
   const x=w.getPack2State(...cell),a=resolve(asset,{orientation:r.orientation});assert.equal(x.id,a.numericId);assert.equal(x.rotation,a.orientation)
   more=fit.pack2Parts(x,cell)??[]
  }else if(asset.startsWith('pack5:')){
   const x=w.pack5Layer.cell(cell);assert.equal(x.rotation,r.orientation);assert.equal(x?.symbolicId,asset);assert.equal(x.variant,r.variant)
   more=fit.worldParts(w,cell,asset)??[]
  }else if(asset.startsWith('builtin:')){assert.equal(w.get(...cell),{'builtin:wood':4,'builtin:stone':3,'builtin:crystal':5}[asset]);return [cube,cube]}else assert.fail(asset)
  return shape(r).map(a=>a.concat(more.map(p=>p.box)))
 })
 const physical=[0,1].map(h=>test(rows,parts,h,R,F))
 for(let a of physical)assert.equal(a.rooted,a.parts,JSON.stringify(a))


const clear=new Set(),adj=([x,z])=>[[x+1,z],[x-1,z],[x,z+1],[x,z-1]],entry=[19,41]
const free=(x,z,y=2)=>!collides(w,...pos([x+.5,y,z+.5]))
for(const [x,,z]of b.modules[1].cells)if(free(x,z)&&!free(x,z,1.995))clear.add([x,z].join())
function flood(ban){
 const q=[entry],seen=new Set([entry.join()])
 for(const v of q)for(const u of adj(v)){
 const k=u.join()
 if(seen.has(k)||ban===k||!clear.has(k))continue
 if(![.25,.5,.75].every(t=>free(v[0]+(u[0]-v[0])*t,v[1]+(u[1]-v[1])*t)))continue
 seen.add(k);q.push(u)
 }
 return seen
}
const seen=flood(null),corridors=new Set()
for(const {x,y,z,width,height,depth} of b.clearances)for(let u=x;u<x+width;u++)for(let v=z;v<z+depth;v++){
 assert(seen.has([u,v].join()),'clearance '+[u,v])
 corridors.add([u,v].join())
 for(let j=0;j<height;j++)assert.equal(w.get(...pos([u,y+j,v])),0)
}
for(const t of b.navigation.nodes)assert(seen.has([t.x,t.z].join()))
const access=[]
for(const [x,y,z]of b.modules[2].cells)if(y===2){
 const a=adj([x,z]).filter(p=>seen.has(p.join()))
 assert(a.length,'blocked '+[x,z])
 if(x!==27){assert.deepEqual(a,[[x+1,z]]);const n=flood([x+1,z].join());assert(!adj([x,z]).some(t=>n.has(t.join())))}
 access.push({x,z,a})
}
return{physical,access,reachable:seen.size,corridors:corridors.size,navigation:b.navigation.nodes.length}
}
