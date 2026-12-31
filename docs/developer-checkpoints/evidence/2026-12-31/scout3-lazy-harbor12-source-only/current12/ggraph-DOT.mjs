import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {scoutTradeRows} from './src/civilization/scout4-trade-rows.mjs'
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
 const {localBearings,...old}=b;const prior=read('before'),extra=old.placements.slice(prior.placements.length)
 assert.deepEqual(extra,p.profile.underlaps.map(j=>{const r=prior.placements[j];return {...r,at:shift(r.at,1,-1)}}))
 assert.deepEqual({...old,placements:old.placements.slice(0,prior.placements.length)},prior)
 const rows=b.placements.map(({at,asset,role,orientation,variant})=>({at,asset,role,orientation,variant}));assert.equal(hash(rows),p.stockRowsSha256)
 const sites=new Map(p.sites.map(t=>[String(t.at),t])),map=new Map(),types=new Map(),result={},details={}
 for(const t of rows){
  const k=[t.asset,t.orientation,t.variant].join(),site=sites.get(String(t.at)),parts=site?.parts??[]
  if(!types.has(k)){
   if(t.asset.startsWith('live:'))types.set(k,{draw:[[0,0,0,1,1,1]],solid:[[0,0,0,1,1,1]]});else{const d=stock(t.asset,{...t,orientation:t.orientation==='none'?0:t.orientation})
   types.set(k,{solid:d.collisionBoxes,draw:stockDraw(t,d)})}
  }
  const g=types.get(k)
  const trim=faces(fit.appendPacked(new Float32Array(),parts.map(box=>({box,tint:[1,1,1]})),[0,0,0]),9)
  const r={...t,glass:t.role==='roof'&&t.asset==='pack4:030',struct:t.asset!=='pack4:030'&&!['window','fixture','decor','furnishing'].includes(t.role),draw:g.draw.concat(trim),solid:g.solid.concat(parts)}
  map.set(String(t.at),r)
  for(const mode of ['solid','draw'])for(const [j,v] of parts.entries()){
   const axis=t.asset==='pack2:015'&&v[1]===0&&v[4]===1?(['east','west'].includes(t.orientation)?0:2):t.asset==='pack4:030'?(j<2?(['east','west'].includes(t.orientation)?2:0):1):t.asset==='pack2:022'?0:1
   const positive=t.asset==='pack4:030'?j%2===0:v[axis]===0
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
  for(const v of extra){
   const r=map.get(String(v.at)),top=map.get(String(shift(v.at,1,1)))
   assert(seen.has(r)&&touch(r,top,1,1),'upper contact '+r.at)
   assert([0,2].some(k=>[-1,1].some(d=>{const n=map.get(String(shift(v.at,k,d)));return n?.asset===r.asset&&touch(r,n,k,d)})),'side contact '+r.at)
  }
  const roofGlass=[...map.values()].filter(t=>t.glass),held=new Set(),directContacts=[],glazingEdges=[]
  for(const t of roofGlass){
   for(const k of axes)for(const d of [-1,1]){
    const n=map.get(String(shift(t.at,k,d)))
    if(seen.has(n)&&touch(t,n,k,d)){held.add(t);directContacts.push({glass:t.at,rooted:n.at,rootedAsset:n.asset,rootedRole:n.role,axis:k,direction:d})}
   }
  }
  const seats=held.size
  for(const t of held)for(const k of axes)for(const d of [-1,1]){
   const n=map.get(String(shift(t.at,k,d)))
   if(n?.glass&&touch(t,n,k,d)){if(!held.has(n))glazingEdges.push({from:t.at,to:n.at,axis:k,direction:d});held.add(n)}
  }
  assert(held.size===roofGlass.length,'unseated glazing '+held.size+'/'+roofGlass.length)
  let joins=0;const edges=[],sideContacts=[]
  for(const t of map.values())if(!t.struct){
   if(t.glass){joins++;continue}
   if(t.role==='window'){
    for(const k of [['east','west'].includes(t.orientation)?2:0,1])for(const d of [-1,1]){
     const n=map.get(String(shift(t.at,k,d)))
     if(!n){
      const edgeKey=[...t.at,k,d].join()
      if(+i===5&&edgeKey==="4,2,25,0,-1"){for(const dy of [-1,1]){const beam=map.get(String(shift(t.at,1,dy)));assert(beam?.role==="wall"&&seen.has(beam)&&touch(t,beam,1,dy));assert(!map.has(String(shift(beam.at,k,d))))}const face=map.get("4,2,24");assert(face?.role==="wall"&&seen.has(face));const right=map.get("5,2,25");assert(right?.role==="wall"&&seen.has(right)&&touch(t,right,k,1));edges.push(edgeKey);continue}
      const open={61:[[18,9,0,-1]],44:[[13,14,2,-1],[24,25,0,-1]],55:[[19,45,2,-1],[27,13,0,-1]],20:[[32,15,0,1]],31:[[28,15,0,1],[0,25,0,-1]],23:[[26,36,0,-1]],14:[[46,38,0,1]],30:[[19,0,0,1],[39,30,0,1]],118:[[8,10,0,1]],121:[[25,0,0,-1],[12,13,2,-1],[37,32,0,-1]],130:[[15,28,0,-1],[19,28,0,1]]}
      assert((t.asset==='pack4:032'&&k===1&&d===1&&[130,139].includes(+i))||open[i]?.some(([x,z,a,s])=>x===t.at[0]&&z===t.at[2]&&a===k&&d===s),'Unapproved open edge '+edgeKey)
      const opposite=map.get(String(shift(t.at,k,-d)))
      assert(opposite&&touch(t,opposite,k,-d));if(+i===61)assert(b.portals.some(p=>String(shift(p.at,1,1))===String(shift(t.at,k,d))))
      edges.push(edgeKey);continue
     }
     assert((seen.has(n)||n.role==='window')&&touch(t,n,k,d),mode+' jamb '+t.at+' '+k+' '+d);joins++;sideContacts.push({window:t.at,orientation:t.orientation,neighbor:n.at,role:n.role,asset:n.asset,neighborRooted:seen.has(n),axis:k,direction:d})
    }
   }else{
    if(t.asset==='pack4:061'){
     const ceiling=map.get(String(shift(t.at,1,1)))
     assert(seen.has(ceiling)&&ceiling.asset==='pack3:023'&&touch(t,ceiling,1,1),mode+' notice '+t.at)
     joins++;continue
    }
    const floor=map.get(String(shift(t.at,1,-1)))
    assert(seen.has(floor)&&touch(t,floor,1,-1),mode+' floor '+t.at)
    joins++
   }
  }
  assert(sideContacts.length===24&&new Set(sideContacts.map(x=>String(x.window))).size===6);assert(roofGlass.length===27&&seats===1&&glazingEdges.length===26);details[mode]={sideContacts,directContacts,glazingEdges};result[mode]={seats,glazing:held.size,grounded:base.length,connected:seen.size,exposedCasing:edges,joins,stock:hash([...types].map(([k,g])=>[k,g[mode]]))}
 }
 console.log(i,"PASS",result.draw.connected)
 fs.writeFileSync(dir+'structure.json',JSON.stringify(result));fs.writeFileSync(dir+'seat-contact-witnesses.json',JSON.stringify(details))
}catch(e){console.error(i,e.message.slice(0,240));process.exitCode=1}}

