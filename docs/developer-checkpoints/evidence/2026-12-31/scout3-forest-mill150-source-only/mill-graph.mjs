import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {moduleRows} from './module-rows.mjs'
import {resolveManualFivePackAsset as stock} from './src/builder-assets/manual-five-pack.mjs'
import {pack4BuilderAsset} from './src/block-packs/pack-4/builder-handoff.mjs'
import {pack2WorldVertices} from './src/pack2-integration.mjs'
import {resolvePack5BuilderAsset} from './src/pack5-integration/catalog.mjs'
import {candidateSurface} from './src/block-packs/pack-1/webgl2-candidates.mjs'
import {meshPack3PhysicalAsset} from './src/builder-assets/pack3-runtime.mjs'
import {fittedBearingRuntime as fit} from './src/civilization/fitted-bearing-runtime.mjs'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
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
function stockDraw(r,d){
 const a=r.asset
 if(d.sourcePack===1)return faces(candidateSurface(d.numericId,d.orientation,d.variant).quads.flatMap(f=>f.positions.flat()),3)
 if(d.sourcePack===2)return faces(pack2WorldVertices(d.numericId,{rotation:d.orientation},[0,0,0]),9)
 if(d.sourcePack===3)return faces(meshPack3PhysicalAsset(a,d.orientation).vertices,9)
 if(d.sourcePack===4){
  const m=pack4BuilderAsset(a,{candidateId:d.numericId,rotation:d.orientation}).previewMesh
  return [...faces(m.opaque,10),...faces(m.translucent,10)]
 }
 const {descriptor,mesh}=resolvePack5BuilderAsset(a,d.variant),m=mesh(descriptor,{rotation:d.orientation})
 return faces(Array.from(m.indices).flatMap(i=>Array.from(m.positions.slice(3*i,3*i+3))),3)
}
for(const i of process.argv.slice(2)){try{
 const dir='out/'+i+'/',read=n=>JSON.parse(fs.readFileSync(dir+n+'.json')),b=read('after'),p=read('pin')
 const {localBearings,...old}=b;old.modules=structuredClone(old.modules);for(const [j,k,c] of p.profile.restack){assert.deepEqual(old.modules[j].cells[k],[c[0],6,c[2]-2,'pack4:057']);old.modules[j].cells[k]=c}for(const [j,k] of p.profile.divider??[])assert.deepEqual(old.modules[j].cells[k].pop(),{orientation:'east'});for(const [j,k] of [...p.profile.pairedFloor,...(p.profile.platform??[])])assert.deepEqual(old.modules[j].cells[k].pop(),{orientation:'north',variant:'paired-stone-slab'});assert.deepEqual(old,read('before'))
 const rows=moduleRows(b,p.sourceVersion);assert.equal(hash(rows),p.stockRowsSha256)
 const sites=new Map(p.sites.map(t=>[String(t.at),t])),map=new Map(),types=new Map(),result={}
 for(const t of rows){
  const k=[t.asset,t.orientation,t.variant].join(),site=sites.get(String(t.at)),parts=site?.parts??[]
  if(!types.has(k)){
   if(t.asset.startsWith('builtin:'))types.set(k,{solid:[[0,0,0,1,1,1]],draw:[[0,0,0,1,1,1]]})
   else {const d=stock(t.asset,t)
   types.set(k,{solid:d.collisionBoxes,draw:stockDraw(t,d)})}
  }
  const g=types.get(k)
  const trim=faces(fit.appendPacked(new Float32Array(),parts.map(box=>({box,tint:[1,1,1]})),[0,0,0]),9)
  const r={...t,struct:!t.asset.startsWith('pack4:'),draw:g.draw.concat(trim),solid:g.solid.concat(parts)}
  map.set(String(t.at),r)
  for(const mode of ['solid','draw'])for(const [j,v] of parts.entries()){
   const axis=v[0]===.74?0:t.asset==='pack1:010'?2:t.asset==='pack2:015'&&v[4]===.36?2:t.asset==='pack2:015'&&v[1]===0&&v[4]===1?(t.orientation===1?0:2):t.role==='window'?(j<2?(t.orientation===1?2:0):1):t.asset==='pack2:022'?0:1
   const positive=v[0]===.74?false:t.asset==='pack1:010'?v[2]===0:t.role==='window'?j%2===0:v[axis]===0
   const ok=positive?contact([v],g[mode],axis):contact(g[mode],[v],axis)
   assert(ok,'stock joint '+t.at+' '+t.asset+' '+mode+' '+j)
  }
 }
 for(const mode of ['solid','draw']){
  const base=[...map.values()].filter(t=>t.struct&&t.role==='foundation'&&t.at[1]===0&&t[mode].some(x=>x[1]===0))
  const seen=new Set(base),touch=(t,n,k,d)=>d>0?contact(t[mode],n[mode],k,1):contact(n[mode],t[mode],k,1)
  for(const t of seen)for(const k of axes)for(const d of [-1,1]){
   const n=map.get(String(shift(t.at,k,d)))
   if(n?.struct&&!seen.has(n)&&touch(t,n,k,d))seen.add(n)
  }
  const lost=[...map.values()].filter(t=>t.struct&&!seen.has(t))
  if(lost.length)console.log(lost.slice(0,5).map(v=>[v.at,v.asset]));assert(!lost.length,mode+' island '+lost.length+' '+lost[0]?.at+' '+lost[0]?.asset)
  let joins=0;const edges=[]
  for(const t of map.values())if(!t.struct){
   const lower=map.get(String(shift(t.at,1,-1)))
   assert(lower&&touch(t,lower,1,-1),mode+' stacked stock '+t.at)
   let f=lower
   while(!f.struct)f=map.get(String(shift(f.at,1,-1)))
   assert(seen.has(f));joins++
  }
  result[mode]={grounded:base.length,connected:seen.size,exposedCasing:edges,joins,stock:hash([...types].map(([k,g])=>[k,g[mode]]))}
 }
 console.log(i,"PASS",result.draw.connected)
 fs.writeFileSync(dir+'structure.json',JSON.stringify(result))
}catch(e){console.error(i,e.message.slice(0,240));process.exitCode=1}}
