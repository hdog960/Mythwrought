import {previewUpperLimit} from './civilization/prestige-whole-source-preview.mjs';
import {reviewedUpperDrawLimit,reviewedNativeUpperLimit,measureReviewedNativeUpper} from './civilization/reviewed-settlement-upper-allowance.mjs';
// Retain authenticated upper source budgets: 24,576 vertices x 36 bytes,
 // 2 MiB total staged bytes, at most eight nonempty upper owners.
import {isIndexedTransparentStream,transparentStreamBytes} from './indexed-transparent-stream.mjs';
import {SKY_MESH_VERTEX_BYTES,SKY_MESH_MAX_STAGED_BYTES} from './floating-islands/sky-source-mesh.mjs';
import {UPPER_SECTION_BYTES,UpperTerrainBudgetExceeded} from './world-height-mesh-pages.mjs';
import {PACK3_ROOF_INSTANCE_FIELDS,PACK3_ROOF_STRIP_SELECTORS,pack3RoofInstanceBytes} from './builder-assets/pack3-roof-instancing.mjs';
import {PACK3_RUNTIME_CHUNK_VERTEX_LIMIT} from './builder-assets/pack3-runtime.mjs';
import {MANUAL14_VERTICES_PER_CHUNK,MANUAL14_PACKED_INPUTS_PER_CHUNK,MANUAL14_PACKED_BYTES_PER_CHUNK} from './builder-assets/manual14-mesh.mjs';
import {MAX_INDEXED_TERRAIN_VERTICES,validTerrainIndexRanges} from './indexed-terrain-geometry.mjs';
export {UPPER_SECTION_BYTES,UpperTerrainBudgetExceeded};
export const UPPER_STAGE_BYTES=SKY_MESH_MAX_STAGED_BYTES;
// One synchronous stock upper CPU composition may retain raw and indexed sources
// together. Never use this transient scratch allowance for retained draw/upload bytes.
export const UPPER_CPU_COMPOSITION_BYTES=8*1024*1024;
// Only a stock-owned upper exact styled packet may use the wider individual ceiling.
// Do not change the historical raw/natural budgets or whole-owner aggregate formula.
export const OWNED_UPPER_STYLED_SECTION_BYTES=UPPER_STAGE_BYTES;
// Ground is not governed by the upper owner aggregate; preserve its own bound.
export const OWNED_GROUND_STYLED_SECTION_BYTES=1536*1024;
import {exactPack5BrickBytes} from './pack5-integration/exact-brick-roof-plan.mjs';
const ownedUpperStyledPackets=new WeakSet(),ownedGroundStyledRoofPackets=new WeakSet(),ownedUpperStyledResidents=new WeakSet(),sharedGroundStyleIndices=new WeakSet();
export function markSharedGroundStyleIndex(packet){sharedGroundStyleIndices.add(packet);return packet;}
export function hasSharedGroundStyleIndex(packet){return sharedGroundStyleIndices.has(packet)||ownedGroundStyledRoofPackets.has(packet);}
export function markOwnedUpperStyledPacket(packet){ownedUpperStyledPackets.add(packet);return packet;}
export function markOwnedGroundStyledRoofPacket(packet){ownedGroundStyledRoofPackets.add(packet);return packet;}
export function isOwnedGroundStyledRoofPacket(packet){return ownedGroundStyledRoofPackets.has(packet);}
// Carry the original packet brand only after successful exact stock GL upload.
export function markOwnedUpperStyledResident(packet,part){
 if(ownedUpperStyledPackets.has(packet)&&part.bytes===packet.geometryBytes)ownedUpperStyledResidents.add(part);
 return part;
}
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
 ((c.indexCount??0)+(c.waterIndexCount??0))*Uint16Array.BYTES_PER_ELEMENT+(c.packedOpaque?.bytes??0)+(c.instancedRoof?.bytes??0)+(c.styledOpaque?.bytes??0)+(c.brickRoof?.bytes??0);
export function upperGpuStats(chunks){
 let bytes=0,owners=0;
 for(const chunk of chunks.values()){
  if(chunk.section<=0)continue;
  const size=terrainGpuChunkBytes(chunk);
  if(size>0){bytes+=size;owners++;}
 }
 return {bytes,owners};
}
export function validateUpperSectionGeometry(vertices,water,indices,packedOpaque,roofInstances,indexedRoofSelectors=false,styledOpaque, reviewedSectionToken, runtimeKey, brickRoof){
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
  instancedBytes=pack3RoofInstanceBytes(roofInstances,indexedRoofSelectors)+(hasSharedGroundStyleIndex(styledOpaque)?0:indices.byteLength);
 }
 if(styledOpaque?.indexRanges&&(!ownedUpperStyledPackets.has(styledOpaque)||!validTerrainIndexRanges(indices,styledOpaque.positions.length/3,styledOpaque.indexRanges)))throw Error('Invalid segmented owned upper geometry');
 if(styledOpaque&&(vertices.length||indices!==styledOpaque.indices||
   styledOpaque.geometryBytes!==styledOpaque.positions.byteLength+styledOpaque.styleIds.byteLength+styledOpaque.texels.byteLength+indices.byteLength))
  throw Error('Invalid styled opaque terrain section');
 const opaqueBytes=styledOpaque?.geometryBytes??vertices.byteLength+(indices?.byteLength??0);
 const n=opaqueBytes+transparentStreamBytes(water)+packedBytes+instancedBytes+exactPack5BrickBytes(brickRoof,runtimeKey);
 const ownedLimit=ownedGroundRoof?OWNED_GROUND_STYLED_SECTION_BYTES:styledOpaque&&ownedUpperStyledPackets.has(styledOpaque)?OWNED_UPPER_STYLED_SECTION_BYTES:UPPER_SECTION_BYTES;
 const limit=Math.max(ownedLimit,reviewedNativeUpperLimit(reviewedSectionToken),measureReviewedNativeUpper(reviewedSectionToken,n),reviewedUpperDrawLimit(vertices,indices,water,runtimeKey));
 if(n>limit){const error=new UpperTerrainBudgetExceeded(ownedLimit>UPPER_SECTION_BYTES?'Owned '+(ownedGroundRoof?'ground':'upper')+' styled section exceeds the '+(ownedLimit/1048576)+' MiB budget':'Upper section exceeds inherited 864 KiB budget');error.renderBudget={phase:'section-resident',bytes:n,cap:limit};throw error;}
 return n;
}
// Validate BEFORE any GPU allocation. Replacement peak retains all old
// buffers plus new staging bytes until atomic publication.
export function admitUpperGpuBatch(chunks,batch,ownerCapacity=UPPER_GPU_OWNERS,{sourceAuthored=()=>false,previewGrant=null}={}){
 if(typeof sourceAuthored!=='function')throw TypeError('Invalid upper source owner proof');
 const ownerLimit=previewGrant?previewUpperLimit(previewGrant,ownerCapacity,[...chunks.keys(),...batch.map(item=>item.key)]):SURFACE_CONSTRUCTION_GPU_OWNERS;
 if(!Number.isInteger(ownerCapacity)||ownerCapacity<UPPER_GPU_OWNERS||ownerCapacity>ownerLimit)throw Error('Invalid upper owner capacity');
 const before=upperGpuStats(chunks);
 let {bytes,owners}=before,staged=0;
 const rows=[];
 const excess=(key,n,styled,brand)=>brand.has(styled)&&sourceAuthored(key)===true&&n<=OWNED_UPPER_STYLED_SECTION_BYTES?Math.max(0,n-UPPER_SECTION_BYTES):0;
 const previousExcess=new Map([...chunks].filter(([,c])=>c.section>0).map(([key,c])=>[key,excess(key,terrainGpuChunkBytes(c),c.styledOpaque,ownedUpperStyledResidents)]));
 let authoredExcess=[...previousExcess.values()].reduce((a,b)=>a+b,0);
 const seen=new Set();
 for(const item of batch){
  if(item.section<=0)continue;
  if(seen.has(item.key))throw Error('Duplicate upper GPU owner');
  seen.add(item.key);
  const n=validateUpperSectionGeometry(item.vertices,item.water,item.indices,item.packedOpaque,item.roofInstances,item.indexedRoofSelectors,item.styledOpaque,undefined,item.key,item.brickRoof);
  const old=chunks.get(item.key),prior=old?terrainGpuChunkBytes(old):0;
  const currentExcess=excess(item.key,n,item.styledOpaque,ownedUpperStyledPackets),priorExcess=previousExcess.get(item.key)??0;
  authoredExcess+=currentExcess-priorExcess;
  rows.push({key:item.key,bytes:n,prior,styled:!!item.styledOpaque,authoredExcess:currentExcess,priorExcess});
  staged+=n;bytes+=n-prior;owners+=Number(n>0)-Number(prior>0);
 }
 const baseCap=ownerCapacity*UPPER_SECTION_BYTES,cap=baseCap+authoredExcess,violations=[];
 if(staged>UPPER_STAGE_BYTES)violations.push('staged');
 if(bytes>cap)violations.push('resident-bytes');
 if(owners>ownerCapacity)violations.push('resident-owners');
 if(violations.length){
  const error=Error('Upper aggregate GPU budget exceeded');
  error.renderBudget={phase:'aggregate-admission',violations,before,staged,stageCap:UPPER_STAGE_BYTES,bytes,cap,baseCap,authoredExcess,owners,ownerCapacity,peak:before.bytes+staged,rows,
   residents:[...chunks].filter(([,c])=>c.section>0&&terrainGpuChunkBytes(c)>0).map(([key,c])=>({key,bytes:terrainGpuChunkBytes(c),styled:!!c.styledOpaque,authoredExcess:previousExcess.get(key)??0}))};
  throw error;
 }
 return {bytes,owners,staged,peak:upperGpuStats(chunks).bytes+staged};
}

// Retain only resident replacement work; unloaded owners are checked individually.
export function createUpperBatchBuilder(isResident){
 if(typeof isResident!=='function')throw TypeError('Invalid resident predicate');
 const batch=[];let staged=0;
 return Object.freeze({add(item){
  if(item.section>0){
   const n=validateUpperSectionGeometry(item.vertices,item.water,item.indices,item.packedOpaque,item.roofInstances,item.indexedRoofSelectors,item.styledOpaque,undefined,item.key,item.brickRoof);
   if(!isResident(item.key))return;
   if(staged+n>UPPER_STAGE_BYTES)throw Error('Upper staging budget exceeded before retaining batch');
   staged+=n;
  }else if(!isResident(item.key))return;
  batch.push(item);
 },get staged(){return staged;},finish:()=>batch});
}

