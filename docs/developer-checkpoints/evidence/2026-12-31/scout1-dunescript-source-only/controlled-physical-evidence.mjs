import{pack2WorldVertices}from'./src/pack2-integration.mjs'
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
  if(/rack|stock|fixture|pedestal/.test(r.role))F.add(key(r.at))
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
   const x=w.pack5Layer.cell(cell);assert.equal(x?.symbolicId,asset);assert.equal(x.variant,r.variant)
   more=fit.worldParts(w,cell,asset)??[]
  }else if(asset.startsWith('live:')){assert.equal(w.get(...cell),{'live:wood':4,'live:stone':3,'live:crystal':5}[asset]);return [cube,cube]}else assert.fail(asset)
  return shape(r).map(a=>a.concat(more.map(p=>p.box)))
 })
 const full=[...rows];for(const g of c.entrances)for(const dy of [0,1]){
 const [x,y,z]=g.at,at=[x,y+dy,z],cell=pos(at),st=w.getPack2State(...cell)
 const p=fit.pack2Parts(st,cell).map(t=>t.box)
 const raw=resolve('pack2:020',{orientation:3,state:{rotation:3,open:true}})
 const cellShape=pack2ShapeOf(st.id,st)
 assert.deepEqual(raw.collisionBoxes,cellShape.boxes)
 const original=pack2WorldVertices(st.id,{...st},cell),now=pack2WorldVertices(st.id,st,cell)
 assert.deepEqual(now.slice(0,original.length),original);assert.equal(now.length-original.length,324)
 full.push({at,asset:'pack2:020'});parts.push([raw.visibleBoxes.concat(p),cellShape.boxes.concat(p)])
 }
 const physical=[0,1].map(h=>test(full,parts,h,R,F))
 for(let a of physical)assert.equal(a.rooted,a.parts,JSON.stringify(a))


 const gates=c.entrances.map(t=>t.at),D=new Set(gates.map(t=>t.join()))
 const adj=([x,y,z])=>[[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]]
 const clear=new Map(),occupied=new Set(rows.map(r=>r.at.join()))
 for(const r of rows.filter(t=>t.role==='floor')){
  const [x,y,z]=r.at,k=[x,y+1,z].join(),pt=pos([x+.5,y+1,z+(D.has(k)?.4:.5)])
  if(!occupied.has(k)&&!occupied.has([x,y+2,z].join())&&!collides(w,...pt)&&collides(w,pt[0],pt[1]-.005,pt[2]))clear.set(k,pt)
 }
 const q=[gates[0]],s=new Set([q[0].join()])
 assert(clear.has(q[0].join()))
 for(let v of q)for(let u of adj(v)){
   if(s.has(u.join())||!clear.has(u.join()))continue
   if(D.has(v.join())||D.has(u.join())){
    let [x,y,z]=D.has(v.join())?v:u
    if(v[2]!==u[2])continue
    let a=Math.min(u[0],v[0])
    if(Array.from({length:21},(_,j)=>collides(w,...pos([a+.5+j/20,y,z+.4]))).some(Boolean))continue
   }
   q.push(u);s.add(u.join())
 }
 for(let a of gates)assert(s.has(a.join()),'gate '+a)
 const doorProof=gates.map(([x,y,z])=>{
  const d=b.openings.find(t=>t.type==='entrance'&&t.x===x&&t.y===y&&t.z===z)
  assert.equal(d.doorSymbol,'pack2:020');assert.equal(x,4)
  const states=[0,1].map(j=>w.getPack2State(...pos([x,y+j,z])))
  assert(states.every(st=>st.open===true&&st.rotation===3))
  let samples=0
  for(const sign of [1,-1])for(let j=0;j<=80;j++){
   const t=sign===1?j/80:1-j/80
   const a=pos([x+.5+t,y,z+.40+.10*Math.max(0,2*t-1)])
   assert(!collides(w,...a)&&collides(w,a[0],y+origin[1]-.002,a[2]));samples++
  }
  return{sweep:sweep(w,pos,x,y,z,states),states,samples,offset:.1,centerBlocked:collides(w,...pos([x+.5,y,z+.5]))}
 })
 const targets=readOriginalTradeRouteTargets(b)
 const rooms=b.rooms.map(({name,bounds:{x0,x1,z0,z1}})=>{
 const n=q.filter(([x,y,z])=>x>=x0&&x<=x1&&z>=z0&&z<=z1).length
 assert(n>0,name);return {name,reachable:n}
 })
 for(let a of targets)assert(s.has([a.x,a.y,a.z].join()),'target '+a.name)
 const passage=b.openings.filter(t=>t.type==='internal-doorway').map(t=>[t.x,t.y,t.z])
 for(const a of passage)assert(s.has(a.join()),'doorway '+a)
 const access=[]
 for(let r of rows.filter(r=>r.role==='fixture')){
  const a=adj(r.at).filter(u=>s.has(u.join()));assert(a.length,r.at.join())
  if(r.asset.startsWith('pack5:')){
    const [x,y,z]=r.at,[dx,dz]=[[0,1],[-1,0],[0,-1],[1,0]][r.orientation]
    if(r.asset==='pack5:086')assert(s.has([x-dx,y,z-dz].join()),'rear counter '+r.at)
    assert.equal(r.variant,{'pack5:084':'scholar-oak-stack','pack5:086':'ledger-service','pack5:087':'stepped-market-tray','pack5:090':'ashstone-bake-oven'}[r.asset])
    assert(s.has([x+dx,y,z+dz].join()),'blocked face '+r.at)
  }
  access.push([r.at,a])
 }
 return{physical,doorProof,passage,portal:gates,reachable:s.size,rooms,targets,access,wallWindows:rows.filter(t=>t.asset==='pack4:030').length}
}
import {BODY_HEIGHT,BODY_RADIUS}from './src/voxel.mjs'
import {pack2ShapeOf}from './src/pack2-integration.mjs'
function sweep(w,pos,x,y,z,states){
 const [X,Y,Z]=pos([x,y,z]),r=BODY_RADIUS
 const slab=(a,b,L,U)=>a===b?(L<a&&a<U?[-1,2]:[1,0]):[(L-a)/(b-a),(U-a)/(b-a)].sort((a,b)=>a-b)
 const across=(p,q,st)=>st.some((s,h)=>pack2ShapeOf(s.id,s).boxes.some(([l,b,n,u,t,v])=>{
   if(h+b>=BODY_HEIGHT||h+t<=0)return false
   const [s0,s1]=slab(p[0],q[0],l-r,u+r),[t0,t1]=slab(p[1],q[1],n-r,v+r)
   return Math.max(0,s0,t0)<Math.min(1,s1,t1)
 }))
 const hull=[X+.5-r,Y,Z+.4-r,X+1.5+r,Y+BODY_HEIGHT,Z+.5+r]
 assert(hull[0]>X&&hull[3]<X+2&&hull[2]>Z&&hull[5]<Z+1)
 for(let j=0;j<2;j++){
   const s=w.getPack2State(X+j,Y-1,Z)
   assert.equal(s.id,resolve('pack2:013',{orientation:0}).numericId)
   assert.deepEqual(pack2ShapeOf(s.id,s).boxes,[[0,0,0,1,1,1]])
   assert.equal(w.get(X+1,Y+j,Z),0)
   assert.equal(w.get(X,Y+j,Z),states[j].id)
   assert.equal(states[j].id,67);assert.equal(states[j].variant,'standard')
   assert.deepEqual(fit.pack2Parts(states[j],[X,Y+j,Z]).map(t=>t.box),[[.46,0,.86,.54,1,.91]])
 }
 for(let k of ['manual14Collision','pack5Collision','stagedNonblockCollision'])if(w[k])assert(!w[k](hull))
 assert(w.pack3Runtime.playerFits(hull,{overlayOnly:true}).fits)
 const path=[[.5,.4],[1,.4],[1.5,.5]]
 const hits=(p,st)=>p.slice(1).some((q,j)=>across(p[j],q,st))
 assert(!hits(path,states)&&!hits([...path].reverse(),states))
 assert(hits([[.5,.5],[1.5,.5]],states))
 assert(hits(path,states.map(s=>({...s,open:false}))))
 return {path,r,height:BODY_HEIGHT,closedRefused:true,centerRefused:true,floor:'two full pack2:013',continuous:true}
}
