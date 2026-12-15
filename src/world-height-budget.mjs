// Retain authenticated upper source budgets: 24,576 vertices x 36 bytes,
 // 2 MiB total staged bytes, at most eight nonempty upper owners.
import {SKY_MESH_MAX_VERTICES,SKY_MESH_VERTEX_BYTES,SKY_MESH_MAX_STAGED_BYTES} from './floating-islands/sky-source-mesh.mjs';
import {PACK3_ROOF_INSTANCE_FIELDS,PACK3_ROOF_STRIP_SELECTORS,pack3RoofInstanceBytes} from './builder-assets/pack3-roof-instancing.mjs';
import {upperSectionPaletteBudget} from './terrain-section-palette.mjs';
export const UPPER_SECTION_BYTES=SKY_MESH_MAX_VERTICES*SKY_MESH_VERTEX_BYTES;
export const UPPER_STAGE_BYTES=SKY_MESH_MAX_STAGED_BYTES;
export const UPPER_GPU_OWNERS=8;
export const UPPER_RESIDENT_BYTES=UPPER_GPU_OWNERS*UPPER_SECTION_BYTES;
export class UpperTerrainBudgetExceeded extends RangeError {}
export const terrainGpuChunkBytes=c=>(c.count+c.waterCount)*SKY_MESH_VERTEX_BYTES+
 (c.indexCount??0)*Uint16Array.BYTES_PER_ELEMENT+(c.packedOpaque?.bytes??0)+(c.instancedRoof?.bytes??0)+
 (c.sectionPalette?.stats.uploadBytes??0);
export function upperGpuStats(chunks){
 let bytes=0,owners=0;
 for(const chunk of chunks.values()){
  if(chunk.section<=0)continue;
  const size=terrainGpuChunkBytes(chunk);
  if(size>0){bytes+=size;owners++;}
 }
 return {bytes,owners};
}
export function validateUpperSectionGeometry(vertices,water,indices,packedOpaque,roofInstances,sectionPalette){
 if(!(vertices instanceof Float32Array)||!(water instanceof Float32Array)||vertices.length%9||water.length%9)throw Error('Invalid upper packed vertices');
 if(indices&&(!(indices instanceof Uint16Array)||indices.length%3))throw Error('Invalid upper terrain indices');
 if(sectionPalette){
  if(vertices.length||indices?.length||packedOpaque||roofInstances)throw Error('Palette must own the complete opaque upper section');
  const palette=upperSectionPaletteBudget(sectionPalette);
  const bytes=palette.uploadBytes+water.byteLength;
  if(bytes>UPPER_SECTION_BYTES)throw new UpperTerrainBudgetExceeded('Upper section exceeds inherited 864 KiB budget');
  validatePaletteStaging(palette,water,0);
  return bytes;
 }
 let packedBytes=0;
 if(packedOpaque){
  const {vertices:packed,indices:elements}=packedOpaque;
  if(!(packed instanceof Float32Array)||!packed.length||packed.length%8||
    !(elements instanceof Uint16Array)||!elements.length||elements.length%3||
    elements.some(index=>index>=packed.length/8))throw Error('Invalid packed opaque upper terrain');
  packedBytes=packed.byteLength+elements.byteLength;
  if(packed.length/8>12000||elements.length>24000||packedBytes>432000)
   throw new UpperTerrainBudgetExceeded('Packed opaque terrain exceeds the inherited Manual 1/4 section budget');
 }
 let instancedBytes=0;
 if(roofInstances){
  if(!(roofInstances instanceof Float32Array)||!roofInstances.length||roofInstances.length%PACK3_ROOF_INSTANCE_FIELDS||
    roofInstances.length/PACK3_ROOF_INSTANCE_FIELDS*PACK3_ROOF_STRIP_SELECTORS.length>12000||!indices?.length)
   throw Error('Invalid instanced Pack 3 roof section');
  instancedBytes=pack3RoofInstanceBytes(roofInstances)+indices.byteLength;
 }
 const n=vertices.byteLength+water.byteLength+(indices?.byteLength??0)+packedBytes+instancedBytes;
 if(n>UPPER_SECTION_BYTES)throw new UpperTerrainBudgetExceeded('Upper section exceeds inherited 864 KiB budget');
 return n;
}

function validatePaletteStaging(palette,water,priorBytes){
 if(palette.stagingBytes+water.buffer.byteLength+priorBytes>UPPER_STAGE_BYTES)
  throw new UpperTerrainBudgetExceeded('Upper terrain palette and its retained companions exceed the staging budget');
}

function retainedUpperDataBytes({vertices,water,indices,packedOpaque,roofInstances,sectionPalette}){
 const buffers=new Set([vertices,water,indices,packedOpaque?.vertices,packedOpaque?.indices,roofInstances,
  sectionPalette?.rows,sectionPalette?.elements,sectionPalette?.rgbPalette,sectionPalette?.materialPalette]
  .filter(Boolean).map(view=>view.buffer));
 let bytes=0;
 for(const buffer of buffers)bytes+=buffer.byteLength;
 return bytes;
}
// Validate BEFORE any GPU allocation. Replacement peak retains all old
// buffers plus new staging bytes until atomic publication.
export function admitUpperGpuBatch(chunks,batch){
 let {bytes,owners}=upperGpuStats(chunks),staged=0,priorBytes=0;
 const seen=new Set();
 for(const item of batch){
  if(item.section<=0)continue;
  if(seen.has(item.key))throw Error('Duplicate upper GPU owner');
  seen.add(item.key);
  const n=validateUpperSectionGeometry(item.vertices,item.water,item.indices,item.packedOpaque,item.roofInstances,item.sectionPalette);
  if(item.sectionPalette)validatePaletteStaging(upperSectionPaletteBudget(item.sectionPalette),item.water,priorBytes);
  const old=chunks.get(item.key),prior=old?terrainGpuChunkBytes(old):0;
  staged+=n;bytes+=n-prior;owners+=Number(n>0)-Number(prior>0);
  priorBytes+=retainedUpperDataBytes(item);
 }
 if(staged>UPPER_STAGE_BYTES||bytes>UPPER_RESIDENT_BYTES||owners>UPPER_GPU_OWNERS)
  throw Error('Upper aggregate GPU budget exceeded');
 return {bytes,owners,staged,peak:upperGpuStats(chunks).bytes+staged};
}

// Retain only resident replacement work; unloaded owners are checked individually.
export function createUpperBatchBuilder(isResident){
 if(typeof isResident!=='function')throw TypeError('Invalid resident predicate');
 const batch=[];let staged=0,priorBytes=0;
 return Object.freeze({add(item){
  if(item.section>0){
   const n=validateUpperSectionGeometry(item.vertices,item.water,item.indices,item.packedOpaque,item.roofInstances,item.sectionPalette);
   if(item.sectionPalette)validatePaletteStaging(upperSectionPaletteBudget(item.sectionPalette),item.water,priorBytes);
   if(!isResident(item.key))return;
   if(staged+n>UPPER_STAGE_BYTES)throw Error('Upper staging budget exceeded before retaining batch');
   staged+=n;priorBytes+=retainedUpperDataBytes(item);
  }else if(!isResident(item.key))return;
  batch.push(item);
 },get staged(){return staged;},get priorBytes(){return priorBytes;},finish:()=>batch});
}
