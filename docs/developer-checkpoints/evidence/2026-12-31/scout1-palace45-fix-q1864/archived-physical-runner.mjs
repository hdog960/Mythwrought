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
  if(/rack|stock|fixture|pedestal/.test(r.role)||asset.startsWith('pack5:'))F.add(key(r.at))
  if(/^pack[14]/.test(asset)){
   const x=manual.get(cell.join());assert.equal(x?.asset,asset);assert.equal(x.variant,r.variant??(asset.startsWith('pack1:')?'lower':null))
   return [x.shape.visibleBoxes,x.shape.collisionBoxes]
  }
  if(asset.startsWith('pack3:')){
   let x=w.pack3Runtime.get(cell);assert.equal(x?.asset,asset)
   return [roof(x.asset,x.yaw).parts.map(p=>p.box),w.pack3Runtime.readShape(...cell).boxes]
  }
  let more=[]
  if(asset.startsWith('pack2:')){
   const x=w.getPack2State(...cell),a=resolve(asset,{orientation:r.orientation});assert.equal(x.id,a.numericId);assert.equal(x.rotation,a.orientation)
   more=fit.pack2Parts(x,cell)??[]
  }else if(asset.startsWith('pack5:')){
   const x=w.pack5Layer.cell(cell);assert.equal(x?.symbolicId,asset);assert.equal(x.variant,r.variant)
   more=fit.worldParts(w,cell,asset)??[]
  }else if(asset.startsWith('live:')){assert.equal(w.get(...cell),{'live:wood':4,'live:stone':3,'live:crystal':5}[asset]);return [cube,cube]}else assert.fail(asset)
  return shape(r).map(a=>a.concat(more.map(p=>p.box)))
 })
 const physical=[0,1].map(h=>test(rows,parts,h,R,F))
 for(let a of physical)assert.equal(a.rooted,a.parts,JSON.stringify(a))

 const pts=new Map(b.navigation.filter(t=>t.mode==='walk').map(t=>[t.at.join(),t.at])),g=c.entrances[0].at
 const dirs=['north','east','south','west'],open=new Map(b.openings.filter(t=>t.plannedClosure).map(t=>[t.at.join(),dirs.indexOf(t.facing)]))
 const good=new Map(),adj=([x,y,z])=>[[x-1,y,z],[x+1,y,z],[x,y,z-1],[x,y,z+1]]
 for(let [k,v]of pts){
   let [x,y,z]=pos(v),yaw=open.get(k)
   let a=x+.5,d=z+.5
   if(yaw!==undefined){
    const state=w.getPack2State(x,y,z);assert(state?.open&&state.rotation===yaw)
    a+=[.1,0,-.1,0][yaw];d+=[0,.1,0,-.1][yaw]
   }
   if(collides(w,a,y,d)||!collides(w,a,y-.005,d))throw Error('nav blocked '+k+' yaw '+yaw)
   good.set(k,[a,y,d])
 }
 const q=[g],seen=new Set([g.join()]);assert(good.has(g.join()))
 for(let v of q)for(let u of adj(v)){
   let t=u.join();if(!good.has(t)||seen.has(t))continue
   let a=good.get(v.join()),z=good.get(t)
   if(open.has(t)||open.has(v.join())){
    let ok=true
    const o=open.has(t)?u:v,door=good.get(o.join()),dx=door[0]-o[0]-origin[0]-.5,dz=door[2]-o[2]-origin[2]-.5
    const ledge=open.has(t)?a:z
    let path=[ledge,[ledge[0]+dx,ledge[1],ledge[2]+dz],door]
    for(let k=1;k<3;k++)for(let j=0;j<=10;j++){
     let a=path[k-1],z=path[k]
     let step=a.map((v,i)=>v+(z[i]-v)*j/10);if(collides(w,...step)){ok=false;break}
    }
    if(!ok)continue
   }
   seen.add(t);q.push(u)
 }
 assert.equal(seen.size,pts.size,'unreachable navigation')
 const access=[]
 for(let r of rows.filter(r=>r.role==='fixture')){
   const a=adj(r.at).filter(u=>seen.has(u.join()));assert(a.length,r.at.join());access.push([r.at,a])
 }
 for(let sp of b.spaces)assert(seen.has(sp.access.join()),sp.id)
 return {physical,portal:g,doors:open.size,reachable:seen.size,access,wallWindows:rows.filter(t=>t.asset==='pack4:030').length}
}
