import {reviewedUpperDrawLimit,reviewedNativeUpperLimit,measureReviewedNativeUpper} from './civilization/reviewed-settlement-upper-allowance.mjs';
// Retain authenticated upper source budgets: 24,576 vertices x 36 bytes,
 // 2 MiB total staged bytes, at most eight nonempty upper owners.
import {isIndexedTransparentStream,transparentStreamBytes} from './indexed-transparent-stream.mjs';
import {SKY_MESH_VERTEX_BYTES,SKY_MESH_MAX_STAGED_BYTES} from './floating-islands/sky-source-mesh.mjs';
import {UPPER_SECTION_BYTES,UpperTerrainBudgetExceeded} from './world-height-mesh-pages.mjs';
import {PACK3_ROOF_INSTANCE_FIELDS,PACK3_ROOF_STRIP_SELECTORS,pack3RoofInstanceBytes} from './builder-assets/pack3-roof-instancing.mjs';
import {PACK3_RUNTIME_CHUNK_VERTEX_LIMIT} from './builder-assets/pack3-runtime.mjs';
import {MANUAL14_VERTICES_PER_CHUNK,MANUAL14_PACKED_INPUTS_PER_CHUNK,MANUAL14_PACKED_BYTES_PER_CHUNK} from './builder-assets/manual14-mesh.mjs';
import {MAX_INDEXED_TERRAIN_VERTICES} from './indexed-terrain-geometry.mjs';
export {UPPER_SECTION_BYTES,UpperTerrainBudgetExceeded};
export const UPPER_STAGE_BYTES=SKY_MESH_MAX_STAGED_BYTES;
// One synchronous stock upper CPU composition may retain raw and indexed sources
// together. Never use this transient scratch allowance for retained draw/upload bytes.
export const UPPER_CPU_COMPOSITION_BYTES=8*1024*1024;
// Only a stock-owned upper exact styled packet may use the wider individual ceiling.
// Do not change the historical raw/natural budgets or whole-owner aggregate formula.
export const OWNED_UPPER_STYLED_SECTION_BYTES=1536*1024;
const ownedUpperStyledPackets=new WeakSet(),ownedGroundStyledRoofPackets=new WeakSet();
export function markOwnedUpperStyledPacket(packet){ownedUpperStyledPackets.add(packet);return packet;}
export function markOwnedGroundStyledRoofPacket(packet){ownedGroundStyledRoofPackets.add(packet);return packet;}
export function isOwnedGroundStyledRoofPacket(packet){return ownedGroundStyledRoofPackets.has(packet);}
export const UPPER_GPU_OWNERS=8;
export const SURFACE_CONSTRUCTION_GPU_OWNERS=12;
export const UPPER_RESIDENT_BYTES=UPPER_GPU_OWNERS*UPPER_SECTION_BYTES;

// Native first-placement projection: stock progressively streams individual
// source-owned sections, rather than requiring one giant staged GPU allocation.
// These phases describe each checked upload set; they grant no runtime budget.
export function planNativeUpperStaging(rows){
  const seen=new Set(), phases=[];
  if(!Array.isArray(rows)||!rows.length)return null;
  for(const row of rows){
    const {section,bytes}=row??{};
    if(!/^sky:-?\d+,-?\d+,\d+$/.test(section??'')||seen.has(section)||
       !Number.isSafeInteger(bytes)||bytes<0||bytes>UPPER_STAGE_BYTES)return null;
    seen.add(section);
  }
  const nonempty=rows.filter(row=>row.bytes>0).sort((a,b)=>b.bytes-a.bytes||a.section.localeCompare(b.section));
  const residentBytes=nonempty.reduce((sum,row)=>sum+row.bytes,0);
  if(nonempty.length>SURFACE_CONSTRUCTION_GPU_OWNERS||residentBytes>SURFACE_CONSTRUCTION_GPU_OWNERS*UPPER_SECTION_BYTES)return null;
  for(const {section,bytes} of nonempty){
    let phase=phases.find(p=>p.bytes+bytes<=UPPER_STAGE_BYTES);
    if(!phase){phase={bytes:0,sections:[]};phases.push(phase);}
    phase.bytes+=bytes;phase.sections.push(section);
  }
  return {phases,residentBytes,residentOwners:nonempty.length,residentOwnerLimit:SURFACE_CONSTRUCTION_GPU_OWNERS,
    residentByteLimit:SURFACE_CONSTRUCTION_GPU_OWNERS*UPPER_SECTION_BYTES,stagingByteLimit:UPPER_STAGE_BYTES};
}
export const terrainGpuChunkBytes=c=>(c.count+c.waterCount)*SKY_MESH_VERTEX_BYTES+
 ((c.indexCount??0)+(c.waterIndexCount??0))*Uint16Array.BYTES_PER_ELEMENT+(c.packedOpaque?.bytes??0)+(c.instancedRoof?.bytes??0)+(c.styledOpaque?.bytes??0);
export function upperGpuStats(chunks){
 let bytes=0,owners=0;
 for(const chunk of chunks.values()){
  if(chunk.section<=0)continue;
  const size=terrainGpuChunkBytes(chunk);
  if(size>0){bytes+=size;owners++;}
 }
 return {bytes,owners};
}
export function validateUpperSectionGeometry(vertices,water,indices,packedOpaque,roofInstances,indexedRoofSelectors=false,styledOpaque, reviewedSectionToken, runtimeKey){
 if(!(vertices instanceof Float32Array)||vertices.length%9||
    !(water instanceof Float32Array&&water.length%9===0||isIndexedTransparentStream(water)))throw Error('Invalid upper packed vertices');
 if(indices&&(!(indices instanceof Uint16Array)||indices.length%3))throw Error('Invalid upper terrain indices');
 let packedBytes=0;
 if(packedOpaque){
  const {vertices:packed,indices:elements}=packedOpaque;
  if(!(packed instanceof Float32Array)||!packed.length||packed.length%8||
    !(elements instanceof Uint16Array)||!elements.length||elements.length%3||
    elements.some(index=>index>=packed.length/8))throw Error('Invalid packed opaque upper terrain');
  packedBytes=packed.byteLength+elements.byteLength;
  if(packed.length/8>Math.min(MANUAL14_VERTICES_PER_CHUNK,MAX_INDEXED_TERRAIN_VERTICES)||
     elements.length>MANUAL14_PACKED_INPUTS_PER_CHUNK||packedBytes>MANUAL14_PACKED_BYTES_PER_CHUNK)
   throw new UpperTerrainBudgetExceeded('Packed opaque terrain exceeds the Manual 1/4 section budget');
 }
 const ownedGroundRoof=!!roofInstances&&!!styledOpaque&&ownedGroundStyledRoofPackets.has(styledOpaque);
 let instancedBytes=0;
 if(roofInstances){
  if(!(roofInstances instanceof Float32Array)||!roofInstances.length||roofInstances.length%PACK3_ROOF_INSTANCE_FIELDS||
    roofInstances.length/PACK3_ROOF_INSTANCE_FIELDS*PACK3_ROOF_STRIP_SELECTORS.length>PACK3_RUNTIME_CHUNK_VERTEX_LIMIT||!indices?.length)
   throw Error('Invalid instanced Pack 3 roof section');
  // The ground style VAO already owns the single terrain EBO; the roof VAO
  // allocates its own selector/strip buffers, counted by pack3RoofInstanceBytes.
  // Preserve the conservative legacy accounting for every other packet.
  instancedBytes=pack3RoofInstanceBytes(roofInstances,indexedRoofSelectors)+(ownedGroundRoof?0:indices.byteLength);
 }
 if(styledOpaque&&(vertices.length||indices!==styledOpaque.indices||
   styledOpaque.geometryBytes!==styledOpaque.positions.byteLength+styledOpaque.styleIds.byteLength+styledOpaque.texels.byteLength+indices.byteLength))
  throw Error('Invalid styled opaque terrain section');
 const opaqueBytes=styledOpaque?.geometryBytes??vertices.byteLength+(indices?.byteLength??0);
 const n=opaqueBytes+transparentStreamBytes(water)+packedBytes+instancedBytes;
 const ownedLimit=styledOpaque&&(ownedUpperStyledPackets.has(styledOpaque)||ownedGroundRoof)?OWNED_UPPER_STYLED_SECTION_BYTES:UPPER_SECTION_BYTES;
 const limit=Math.max(ownedLimit,reviewedNativeUpperLimit(reviewedSectionToken),measureReviewedNativeUpper(reviewedSectionToken,n),reviewedUpperDrawLimit(vertices,indices,water,runtimeKey));
 if(n>limit){const error=new UpperTerrainBudgetExceeded(ownedLimit>UPPER_SECTION_BYTES?'Owned upper styled section exceeds the 1.5 MiB budget':'Upper section exceeds inherited 864 KiB budget');error.renderBudget={phase:'section-resident',bytes:n,cap:limit};throw error;}
 return n;
}
// Validate BEFORE any GPU allocation. Replacement peak retains all old
// buffers plus new staging bytes until atomic publication.
export function admitUpperGpuBatch(chunks,batch,ownerCapacity=UPPER_GPU_OWNERS){
 if(!Number.isInteger(ownerCapacity)||ownerCapacity<UPPER_GPU_OWNERS||ownerCapacity>SURFACE_CONSTRUCTION_GPU_OWNERS)throw Error('Invalid upper owner capacity');
 let {bytes,owners}=upperGpuStats(chunks),staged=0;
 const seen=new Set();
 for(const item of batch){
  if(item.section<=0)continue;
  if(seen.has(item.key))throw Error('Duplicate upper GPU owner');
  seen.add(item.key);
  const n=validateUpperSectionGeometry(item.vertices,item.water,item.indices,item.packedOpaque,item.roofInstances,item.indexedRoofSelectors,item.styledOpaque,undefined,item.key);
  const old=chunks.get(item.key),prior=old?terrainGpuChunkBytes(old):0;
  staged+=n;bytes+=n-prior;owners+=Number(n>0)-Number(prior>0);
 }
 if(staged>UPPER_STAGE_BYTES||bytes>ownerCapacity*UPPER_SECTION_BYTES||owners>ownerCapacity)
  throw Error('Upper aggregate GPU budget exceeded');
 return {bytes,owners,staged,peak:upperGpuStats(chunks).bytes+staged};
}

// Retain only resident replacement work; unloaded owners are checked individually.
export function createUpperBatchBuilder(isResident){
 if(typeof isResident!=='function')throw TypeError('Invalid resident predicate');
 const batch=[];let staged=0;
 return Object.freeze({add(item){
  if(item.section>0){
   const n=validateUpperSectionGeometry(item.vertices,item.water,item.indices,item.packedOpaque,item.roofInstances,item.indexedRoofSelectors,item.styledOpaque,undefined,item.key);
   if(!isResident(item.key))return;
   if(staged+n>UPPER_STAGE_BYTES)throw Error('Upper staging budget exceeded before retaining batch');
   staged+=n;
  }else if(!isResident(item.key))return;
  batch.push(item);
 },get staged(){return staged;},finish:()=>batch});
}
