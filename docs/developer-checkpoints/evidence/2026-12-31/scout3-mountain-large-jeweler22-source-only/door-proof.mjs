import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pack2CycleState,pack2WorldVertices,pack2ShapeOf,pack2BodyIntersects,pack2RayHit} from './src/pack2-integration.mjs'
import {fittedBearingRuntime as fit} from './src/civilization/fitted-bearing-runtime.mjs'
import {collides} from './src/voxel.mjs'
import {candidateSurface} from './src/block-packs/pack-1/webgl2-candidates.mjs'
const axes=[0,1,2],eps=1e-6,shift=(a,j,n)=>a.map((x,i)=>j===i?x+n:x)
function faces(v,stride){
 const result=[]
 for(let j=0;j<v.length;j+=stride*3){
  const t=[0,1,2].map(k=>axes.map(i=>v[j+k*stride+i]))
  const lo=axes.map(i=>Math.min(...t.map(p=>p[i]))),hi=axes.map(i=>Math.max(...t.map(p=>p[i])))
  const axis=axes.find(i=>lo[i]===hi[i]);if(axis===undefined)continue
  const k=(axis+1)%3,l=(axis+2)%3
  if(hi[k]-lo[k]>eps&&hi[l]-lo[l]>eps)result.push(Object.assign([...lo,...hi],{t,axis}))
 }
 return result
}
function triangleOverlap(f,g,k){
 if(f.t&&f.axis!==k||g.t&&g.axis!==k)return false
 const u=(k+1)%3,v=(k+2)%3
 const pts=b=>b.t?b.t.map(p=>[p[u],p[v]]):[[b[u],b[v]],[b[u+3],b[v]],[b[u+3],b[v+3]],[b[u],b[v+3]]]
 const a=pts(f),b=pts(g)
 for(const polygon of [a,b])for(let i=0;i<polygon.length;i++){
  const [x,y]=polygon[i],[p,q]=polygon[(i+1)%polygon.length],proj=([r,s])=>(q-y)*r-(p-x)*s
  const h=a.map(proj),j=b.map(proj)
  if(Math.min(Math.max(...h),Math.max(...j))-Math.max(Math.min(...h),Math.min(...j))<=1e-10)return false
 }
 return true
}
function contact(a,b,axis,offset=0){
 return a.some(x=>b.some(y=>Math.abs(x[axis+3]-y[axis]-offset)<eps&&axes.every(i=>i===axis||Math.min(x[i+3],y[i+3])-Math.max(x[i],y[i])>eps)&&triangleOverlap(x,y,axis)))
}
export function doorProof(w,session,to,p,layer){
 return [p.profile.doorHinge].map(h=>{
 const west=p.profile.west,a=to(h.at),cells=[a,shift(a,1,1)],read=t=>w.getPack2State(...t),sill=read(to(h.sill.at))
 assert.equal(sill.id,59)
 const deck=faces(pack2WorldVertices(59,{...sill},[0,0,0]),9)
 const rounds=[]
 for(const open of [true,false,true]){
  let lower
  const panels=cells.map(t=>{
   assert(fit.hingeAt(w,...t));assert(!fit.reserved(w,...t))
   if(rounds.length){
    const old=read(t),next=pack2CycleState(67,old,'toggle')
    assert(w.updatePack2State(...t,next));assert.throws(()=>fit.pack2Parts(old,t))
   }
   const v=read(t)
   assert.equal(v.open,open);assert.equal(v.id,67)
   assert(!w.updatePack2State(...t,{...v,rotation:1}))
   assert(!w.set(...t,0));assert.equal(read(t),v)
   assert.throws(()=>fit.pack2Parts(v,shift(t,0,1)))
   assert.equal(fit.pack2Parts({...v},t),null)
   const parts=fit.pack2Parts(v,t).map(r=>r.box)
   assert.deepEqual(parts,h.parts)
   const raw=pack2WorldVertices(67,{...v},t),full=pack2WorldVertices(67,v,t)
   assert.deepEqual(full.slice(0,raw.length),raw);assert.equal(full.length,raw.length+972)
   const local=arr=>faces(Array.from(arr,(v,i)=>i%9<3?v-t[i%9]:v),9)
   const draw=local(raw),extras=parts.map((_,j)=>local(full.slice(raw.length+324*j,raw.length+324*(j+1))))
   const solid=pack2ShapeOf(67,v).boxes
   for(const [geometry,panel,addon] of [['draw',draw,extras],['solid',solid,parts.map(b=>[b])]]){
    assert(contact(lower?lower[geometry]:geometry==='draw'?deck:pack2ShapeOf(59,sill).boxes,addon[0],1,1),'sill/stile '+geometry)
    for(const leaf of addon.slice(1)){
     assert(west?contact(leaf,addon[0],2):contact(addon[0],leaf,0),'stile joint '+geometry)
     assert(west?contact(panel,leaf,2):contact(leaf,panel,0),'hinge joint '+geometry)
    }
   }
   lower={solid:[parts[0]],draw:extras[0]}
   for(const b of parts){
    const [x,y,z]=t.map((n,k)=>n+(b[k]+b[k+3])/2)
    const body={x,feet:y,z,height:.001,radius:.001}
    assert(pack2BodyIntersects(67,v,t,body)&&!pack2BodyIntersects(67,{...v},t,body))
    assert(west?pack2RayHit(67,v,[t[0]+b[0]-.005,y,z],[1,0,0],t,.009):pack2RayHit(67,v,[x,y,t[2]+b[2]-.005],[0,0,1],t,.009))
   }
   session.registerUpperTradeCell(...t)
   return {at:t,triangles:full.length/27,rawTriangles:raw.length/27,mesh:createHash('sha256').update(full).digest('hex'),jointsPerGraph:5}
  })
  const [x,y,z]=a
  assert.equal(collides(w,x+(west?.5:.6),y,z+(west?.4:.5)),!open)
  if(open)for(let i=-28;i<=128;i++)assert(!(west?collides(w,x+i/100,y,z+.4):collides(w,x+.6,y,z+i/100)),'door sweep '+i)
  const caps=session.validateUpperFurnishings().sort((a,b)=>a.key.localeCompare(b.key))
  rounds.push({open,panels,caps})
 }
 assert.deepEqual(rounds[0],rounds[2])
 return rounds
 })
}
