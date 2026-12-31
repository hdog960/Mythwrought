import {adaptSeatedPack5Descriptor as adapt} from './src/pack5-integration/seated-stock-descriptor.mjs'
import {assert,hash} from './base.mjs'
import {meshChunk} from './src/voxel.mjs'
import {pack2WaterSectionVertices} from './src/pack2-integration.mjs'
import {fittedBearingRuntime as fit} from './src/civilization/fitted-bearing-runtime.mjs'
import {meshManual14Chunk,manual14ChunkKey} from './src/builder-assets/manual14-mesh.mjs'
import {combineTerrainVertices,composeTerrainMesh} from './src/terrain-mesh-composition.mjs'
import {validateChunkUploadBytes,MAX_CHUNK_UPLOAD_BYTES} from './src/gpu-recovery.mjs'
import {validTerrainIndexRanges} from './src/indexed-terrain-geometry.mjs'
import {createHash} from 'node:crypto'
import {seals} from './seal.mjs'
import {createPack5GpuStream} from './src/pack5-integration/terrain-buffer.mjs'
import {composeIndexedTransparentStream} from './src/indexed-transparent-stream.mjs'
import {resolvePack5BuilderAsset} from './src/pack5-integration/catalog.mjs'
export async function extra(ctx){
 const {x,session:layers,p,bp,to,doorCells,r,id,origin}=ctx,w=x.world,layer=layers.manual14.layer
 const seal=seals(ctx), arches=[]
 for(const t of r.filter(t=>/^pack[14]:/.test(t.asset))){
  const at=to(t.at),row=layer.get(at)
  assert(row&&row.asset===t.asset&&(row.orientation??0)===(t.orientation??0)&&(row.variant??null)===(t.variant??(t.asset.startsWith('pack1:')?'lower':null)),JSON.stringify([t,row?.asset,row?.orientation,row?.variant]))
  if(t.asset!=='pack1:011')continue
  const n=t.at[0]===3?2:0,eye=[.39,.36,.39],dir=[0,0,0],target=at.slice()
  eye[n]=.96;dir[n]=-1;target[n]--
  for(const k of ['visible','collision','selection'])for(const b of row.shape[k+'Boxes'])assert(eye.some((v,i)=>i!==n&&(v<b[i]||v>b[i+3])),JSON.stringify([t,b]))
  const hit=layer.target(eye.map((v,i)=>v+at[i]),dir,1.85)
  assert.deepEqual(hit?.cell,target);assert(hit.distance>1.39&&hit.distance<1.52,JSON.stringify(hit))
  arches.push([t.at,hit.distance])
 }
 assert.equal(arches.length,0)
 const sections=new Set(p.sites.filter(t=>t.stock.asset==='pack3:025').map(t=>manual14ChunkKey(to(t.at))))
 const bearingBuffers=[]
 for(const key of [...sections].sort()){
  const [cx,cz,section]=key.split(',').map(Number)
  const mesh=meshManual14Chunk(layer,cx,cz,section)
  const rows=fit.roofRows(w,a=>manual14ChunkKey(a)===key)
  const expected=rows.reduce((v,row)=>fit.appendPacked(v,row.parts,row.at,0),new Float32Array())
  const dense=new Uint32Array(expected.buffer)
  let data=mesh.opaque,mode='tail'
  if(!mesh.instances){
   mode='indexed';const packet=mesh.indexedOpaque
   assert(packet&&!data.length&&packet.indices.length*9===expected.length)
   const bits=new Uint32Array(packet.vertices.buffer,packet.vertices.byteOffset,packet.vertices.length)
   for(let i=0;i<packet.indices.length;i++)for(let j=0;j<9;j++)assert.equal(bits[packet.indices[i]*9+j],dense[9*i+j])
  }else assert.deepEqual(data.slice(-expected.length),expected)
  bearingBuffers.push([key,mode,rows.length,dense.length,createHash('sha256').update(expected).digest('hex')])
 }
 assert.equal(bearingBuffers.reduce((n,t)=>n+t[2],0),p.sites.filter(t=>t.stock.asset==='pack3:025').length)
 const pl=w.pack5Layer, cost=[]
 for(const q of pl.list()){
  const a=q.anchor,m=pl.meshAt(a),{descriptor:d,mesh:make}=resolvePack5BuilderAsset(q.symbolicId,q.variant),base=make(q.symbolicId==="pack5:091"?adapt(q,d,"desk"):d,{rotation:q.rotation})
  for(let i=0;i<base.positions.length;i++)assert.equal(m.positions[i],Math.fround(base.positions[i]+a[i%3]))
  assert.deepEqual(m.colors.slice(0,base.colors.length),base.colors);assert.deepEqual(m.indices.slice(0,base.indices.length),base.indices)
  const parts=p.sites.filter(v=>v.stock.asset===q.symbolicId&&to(v.at).every((n,i)=>i===1?n===a[i]||n===a[i]+1:n===a[i])).reduce((n,v)=>n+v.parts.length,0)
  assert.equal(m.vertexCount,base.vertexCount+parts*36);cost.push([a,base.vertexCount,parts,m.vertexCount])
 }
 const gl={createBuffer:()=>({}),deleteBuffer(){},NO_ERROR:0,getError:()=>0,bindBuffer(){},bufferData(t,v){assert(v instanceof Float32Array)}}
 const stream=createPack5GpuStream(gl,pl,{includeRecord:r=>r.anchor[1]<20}),eye=to([28,3,24])
 for(let i=0;i<=80;i++){stream.refresh(eye,i*1000);if(!stream.stats().pendingPages)break}
 const stats=stream.stats()
 assert(stats.instances===3&&cost.length===3&&!stats.pendingPages&&!stats.budgetExcluded&&!stats.oversizedInstances&&!stats.uploadFailures&&stats.bytes<=stats.maxResidentBytes,JSON.stringify(stats))
 const keys=new Set([...r.map(t=>to(t.at)),...doorCells,...ctx.contract.foundations.map(([x,z])=>to([x,-1,z]))].filter(a=>a[1]<20).map(([x,y,z])=>[Math.floor(x/16),Math.floor(z/16)].join()))
 const ground=[],sum=createHash('sha256')
 for(let key of [...keys].sort()){
  const [x,z]=key.split(',').map(Number),f=meshManual14Chunk(layers.manual14.layer,x,z,0)
  const m=composeTerrainMesh(meshChunk(w,x,z,0),w.pack3Runtime,f.opaque,null,x,z,0,f.packedOpaque,f.indexedOpaque,{reuseSurfaceSource:true,retainedTransparent:f.indexedTransparent??f.transparent})
  assert(!m.roofInstances&&!m.styledOpaque)
  const natural=pack2WaterSectionVertices(w,x,z,0),stream=m.packedOpaque||m.indexedManual14?natural:f.indexedTransparent?composeIndexedTransparentStream(natural,f.indexedTransparent):combineTerrainVertices(natural,f.transparent),water=stream.vertices??stream
  const v=validateChunkUploadBytes(m.vertices),a=validateChunkUploadBytes(water)
  if(m.indexRanges?.length>1)assert(validTerrainIndexRanges(m.indices,v/36,m.indexRanges))
  for(const arr of [m.indices,f.packedOpaque?.indices,stream.indices])if(arr)assert(arr instanceof Uint16Array&&arr.length%3===0&&arr.byteLength<=MAX_CHUNK_UPLOAD_BYTES)
  if(f.packedOpaque)assert(f.packedOpaque.vertices.length%8===0&&f.packedOpaque.vertices.byteLength<=MAX_CHUNK_UPLOAD_BYTES)
  for(const arr of [m.vertices,m.indices,f.packedOpaque?.vertices,f.packedOpaque?.indices,water,stream.indices])if(arr)sum.update(arr)
  ground.push([key,v,m.indices?.byteLength??0,a,f.packedOpaque?.vertices.byteLength??0,f.packedOpaque?.indices.byteLength??0,stream.indices?.byteLength??0])
 }
 console.log('ground',ground.length)
 return {bearingBuffers,ground,groundHash:sum.digest('hex'),groundLimit:MAX_CHUNK_UPLOAD_BYTES,seal,arches,cost,stats}
}
