import {assert,hash} from './base.mjs'
import {meshChunk} from './src/voxel.mjs'
import {pack2WaterSectionVertices} from './src/pack2-integration.mjs'
import {meshManual14Chunk} from './src/builder-assets/manual14-mesh.mjs'
import {combineTerrainVertices,composeTerrainMesh} from './src/terrain-mesh-composition.mjs'
import {validateChunkUploadBytes,MAX_CHUNK_UPLOAD_BYTES} from './src/gpu-recovery.mjs'
import {validTerrainIndexRanges} from './src/indexed-terrain-geometry.mjs'
import {createHash} from 'node:crypto'
export async function verify(ctx){
 const {s,layers,p,bp,to,doorCells,r,id,origin}=ctx,w=s.world
 const sections=layers.validateUpperFurnishings().sort((a,b)=>a.key.localeCompare(b.key))
 console.log('render',id,sections.length)
 const keys=new Set([...r.map(t=>to(t.at)),...doorCells,...ctx.contract.foundations.map(([x,z])=>to([x,-1,z]))].filter(a=>a[1]<20).map(([x,y,z])=>[Math.floor(x/16),Math.floor(z/16)].join()))
 const ground=[],sum=createHash('sha256')
 for(let key of [...keys].sort()){
  const [x,z]=key.split(',').map(Number),f=meshManual14Chunk(layers.manual14.layer,x,z,0)
  const m=composeTerrainMesh(meshChunk(w,x,z,0),w.pack3Runtime,f.opaque,null,x,z,0,f.packedOpaque,f.indexedOpaque,{reuseSurfaceSource:true,retainedTransparent:f.indexedTransparent??f.transparent})
  assert(!m.roofInstances&&!m.styledOpaque&&!f.indexedTransparent)
  const natural=pack2WaterSectionVertices(w,x,z,0),water=f.packedOpaque||f.indexedOpaque?natural:combineTerrainVertices(natural,f.transparent)
  const v=validateChunkUploadBytes(m.vertices),a=validateChunkUploadBytes(water)
  if(m.indexRanges?.length>1)assert(validTerrainIndexRanges(m.indices,v/36,m.indexRanges))
  for(const arr of [m.indices,f.packedOpaque?.indices])if(arr)assert(arr instanceof Uint16Array&&arr.length%3===0&&arr.byteLength<=MAX_CHUNK_UPLOAD_BYTES)
  if(f.packedOpaque)assert(f.packedOpaque.vertices.length%8===0&&f.packedOpaque.vertices.byteLength<=MAX_CHUNK_UPLOAD_BYTES)
  for(const arr of [m.vertices,m.indices,f.packedOpaque?.vertices,f.packedOpaque?.indices,water])if(arr)sum.update(arr)
  ground.push([key,v,m.indices?.byteLength??0,a,f.packedOpaque?.vertices.byteLength??0,f.packedOpaque?.indices.byteLength??0])
 }
 console.log('ground',ground.length)
 return {ground,groundHash:sum.digest('hex'),groundLimit:MAX_CHUNK_UPLOAD_BYTES,...await (await import('./checks.mjs')).checks(ctx,sections)}
}
