import {MAX_CHUNK_UPLOAD_BYTES} from './gpu-recovery.mjs';
const components = 9;
// WebGL2 reserves 0xffff for fixed primitive restart, including triangle lists.
export const MAX_INDEXED_TERRAIN_VERTICES = 0xffff;

function terrainInputCount(parts) {
  if (!Array.isArray(parts) || parts.some(part => !(part instanceof Float32Array) || part.length % (3 * components)))
    throw new TypeError('Expected complete packed terrain triangles');
  return parts.reduce((sum, part) => sum + part.length / components, 0);
}

function writeTerrainIndices(parts, indices, vertices, written = 0, indexed = 0) {
  for (const part of parts) {
    const bits = new Uint32Array(part.buffer, part.byteOffset, part.length);
    const length = part.length / components;
    for (let current = 0; current < length; current++) {
      let matching = current - current % 6;
      while (matching < current && !sameVertex(bits, matching, current)) matching++;
      if (matching < current) {
        indices[indexed + current] = indices[indexed + matching];
      } else {
        if (written === MAX_INDEXED_TERRAIN_VERTICES) throw new RangeError('Indexed terrain section exceeds addressable vertices');
        if (vertices) {
          const start = current * components;
          vertices.set(part.subarray(start, start + components), written * components);
        }
        indices[indexed + current] = written++;
      }
    }
    indexed += length;
  }
  return written;
}

/** Preserve every triangle and vertex attribute while sharing vertices within triangle pairs. */
export function indexTerrainTriangles(parts) {
  const count = terrainInputCount(parts);
  if(count>MAX_INDEXED_TERRAIN_VERTICES){
    // Legacy/surface callers gain the same exact fallback with the existing
    // chunk allocation ceiling; normal small draw construction is unchanged.
    const retained=[...new Set(parts.map(p=>p.buffer))].reduce((n,b)=>n+b.byteLength,0);
    return indexTerrainTrianglesInFinalBuffers(parts,null,bytes=>{if(retained+bytes>MAX_CHUNK_UPLOAD_BYTES)throw new RangeError('Chunk geometry exceeds the safe staging budget');},{allowGlobalDedup:true});
  }
  const vertices = new Float32Array(count * components);
  const indices = new Uint16Array(count);
  const written = writeTerrainIndices(parts, indices, vertices);
  return { vertices: vertices.subarray(0, written * components), indices };
}

/** Plan one element stream in the inherited triangle order before allocating its attributes. */
export function planIndexedTerrainFinalBuffers(parts, suffix, requireIndexBudget,{allowGlobalDedup=false, indexStorage}={}) {
  const spans = (suffix ? [...parts, suffix] : parts).map(part => {
    if (part instanceof Float32Array) return { raw: part, count: terrainInputCount([part]) };
    if (!(part?.vertices instanceof Float32Array) || part.vertices.length % components ||
        !(part.indices instanceof Uint16Array) || part.indices.length % 3)
      throw new TypeError('Expected complete indexed terrain triangles');
    return { packed: part, count: part.indices.length };
  });
  const indexCount = spans.reduce((sum, span) => sum + span.count, 0);
  const elementBytes = indexCount * Uint16Array.BYTES_PER_ELEMENT;
  const packedVertexBytes = spans.reduce((sum, span) => sum + (span.packed?.vertices.byteLength ?? 0), 0);
  requireIndexBudget(elementBytes, packedVertexBytes);
  if (indexStorage && (!(indexStorage instanceof Uint16Array) || indexStorage.length !== indexCount))
    throw new RangeError('Invalid terrain index storage');
  const indices = indexStorage ?? new Uint16Array(indexCount);
  let vertexCount = 0, indexOffset = 0;
  try {for (const span of spans) {
    span.vertexOffset = vertexCount;
    span.indexOffset = indexOffset;
    if (span.packed) {
      const count = span.packed.vertices.length / components;
      if (vertexCount + count > MAX_INDEXED_TERRAIN_VERTICES)
        throw new RangeError('Indexed terrain section exceeds addressable vertices');
      for (const value of span.packed.indices) {
        if (value >= count) throw new RangeError('Indexed terrain triangle refers to an unavailable vertex');
        indices[indexOffset++] = vertexCount + value;
      }
      vertexCount += count;
    } else {
      vertexCount = writeTerrainIndices([span.raw], indices, undefined, vertexCount, indexOffset);
      indexOffset += span.count;
    }
  }
  }catch(error){
    if(!allowGlobalDedup||!(error instanceof RangeError)||error.message!=='Indexed terrain section exceeds addressable vertices')throw error;
    return globallyDeduplicatedTerrain(spans,indices,(scratch)=>requireIndexBudget(elementBytes,packedVertexBytes,scratch));
  }
  function materializeVertices() {
    const vertices = new Float32Array(vertexCount * components);
    for (const { raw, packed, vertexOffset, indexOffset } of spans) {
      if (packed) {
        vertices.set(packed.vertices, vertexOffset * components);
        continue;
      }
      let written = vertexOffset, indexed = indexOffset;
      for (let start = 0; start < raw.length; start += components) {
        if (indices[indexed++] === written) {
          vertices.set(raw.subarray(start, start + components), written * components);
          written++;
        }
      }
    }
    return vertices;
  }
  function visitVertexWords(visitor) {
    for (const { raw, packed, vertexOffset, indexOffset } of spans) {
      const input = packed?.vertices ?? raw;
      const words = new Uint32Array(input.buffer, input.byteOffset, input.length);
      if (packed) {
        for (let offset = 0; offset < words.length; offset += components)
          visitor(words, offset, vertexOffset + offset / components);
        continue;
      }
      let vertex = vertexOffset, index = indexOffset;
      for (let offset = 0; offset < words.length; offset += components)
        if (indices[index++] === vertex) visitor(words, offset, vertex++);
    }
  }
  return { indices, vertexCount, materializeVertices, visitVertexWords };
}

// Rare upper overflow fallback: exact full 9-word identity across spans. The
// table is temporary and fixed-size; the representative index remains charged
// until attributes are materialized. First-source ordering permits existing
// in-place style encoding without overwriting unread original positions.
function globallyDeduplicatedTerrain(spans,indices,requireScratch){
  const tableSlots=1<<17, representativeSlots=MAX_INDEXED_TERRAIN_VERTICES;
  const tableBytes=tableSlots*Uint16Array.BYTES_PER_ELEMENT,retainedIndexScratchBytes=representativeSlots*Uint32Array.BYTES_PER_ELEMENT;
  requireScratch(tableBytes+retainedIndexScratchBytes);
  const representatives=new Uint32Array(representativeSlots);
  const inputs=[];let total=0;
  for(const {raw,packed} of spans){
    const v=packed?.vertices??raw,words=new Uint32Array(v.buffer,v.byteOffset,v.length),count=words.length/components;
    if(!Number.isSafeInteger(total+count)||total+count>0xffffffff)throw new RangeError('Indexed terrain input address overflow');
    inputs.push({words,base:total,end:total+count,indices:packed?.indices});total+=count;
  }
  // Release the lookup table from the result closure after assigning all indices.
  let table=new Uint16Array(tableSlots),vertexCount=0,indexOffset=0; // zero empty; IDs 1..65535 fit exactly
  function source(ref){for(const input of inputs)if(ref<input.end)return input;throw new RangeError('Unavailable global source vertex');}
  function find(input,local,add){
    const offset=local*components,{words}=input;let h=2166136261;
    for(let j=0;j<components;j++)h=Math.imul(h^words[offset+j],16777619);
    let slot=(h^(h>>>16))&(tableSlots-1);
    for(let n=0;n<tableSlots;n++,slot=(slot+1)&(tableSlots-1)){
      const encoded=table[slot];
      if(!encoded){
        if(!add)throw new RangeError('Indexed terrain triangle refers to an unavailable vertex');
        if(vertexCount===representativeSlots){const error=new RangeError('Indexed terrain section exceeds addressable vertices');error.indexBudget={phase:'global-exact-unique',requiredAtLeast:vertexCount+1,cap:representativeSlots};throw error;}
        representatives[vertexCount]=input.base+local;
        table[slot]=++vertexCount;return vertexCount-1;
      }
      const ref=representatives[encoded-1],other=source(ref),start=(ref-other.base)*components;
      let equal=true;for(let j=0;j<components;j++)if(other.words[start+j]!==words[offset+j]){equal=false;break}
      if(equal)return encoded-1;
    }
    throw new RangeError('Indexed terrain section exceeds addressable vertices');
  }
  for(const input of inputs){
    const count=input.end-input.base;
    for(let i=0;i<count;i++){const index=find(input,i,true);if(!input.indices)indices[indexOffset++]=index;}
    if(input.indices)for(const i of input.indices){if(i>=count)throw new RangeError('Indexed terrain triangle refers to an unavailable vertex');indices[indexOffset++]=find(input,i,false);}
  }
  if(typeof table.buffer.transferToFixedLength==='function')table.buffer.transferToFixedLength(0);
  table=null;
  function visitVertexWords(visitor){for(let i=0;i<vertexCount;i++){const ref=representatives[i],input=source(ref);visitor(input.words,(ref-input.base)*components,i);}}
  function materializeVertices(){const vertices=new Float32Array(vertexCount*components),words=new Uint32Array(vertices.buffer);visitVertexWords((source,start,i)=>words.set(source.subarray(start,start+components),i*components));return vertices;}
  return {indices,vertexCount,materializeVertices,visitVertexWords,retainedIndexScratchBytes,globalDedup:true};
}

/** Join ordinary and indexed triangle spans in source order with bounded draw buffers. */
export function indexTerrainTrianglesInFinalBuffers(parts, suffix, requireOutputBudget,options={}) {
  // Some stock composition callers pin and charge every input backing buffer
  // themselves. Do not charge the same packed attributes twice in that case.
  const plan = planIndexedTerrainFinalBuffers(parts, suffix,
    (elementBytes, packedVertexBytes,scratch=0) => requireOutputBudget(elementBytes + (options.sourcesAlreadyCharged?0:packedVertexBytes) + scratch,scratch?'global-hash':'index-elements'),options);
  requireOutputBudget(plan.indices.byteLength + plan.vertexCount * components * Float32Array.BYTES_PER_ELEMENT+(plan.retainedIndexScratchBytes??0),'dense-attributes');
  return { vertices: plan.materializeVertices(), indices: plan.indices };
}

function sameVertex(bits, first, second) {
  for (let field = 0; field < components; field++) {
    if (bits[first * components + field] !== bits[second * components + field]) return false;
  }
  return true;
}

// One owner, complete ordered triangles, independent local Uint16 namespaces.
export function planIndexedTerrainRanges(parts,suffix,requireBudget) {
  const step=(MAX_INDEXED_TERRAIN_VERTICES-MAX_INDEXED_TERRAIN_VERTICES%6)*components;
  const plans=[], ranges=[];
  let vertexCount=0,indexCount=0;
  function append(part) {
    const plan=planIndexedTerrainFinalBuffers([part],null,bytes=>requireBudget(indexCount*2+bytes));
    if(!plan.indices.length)return;
    ranges.push({vertexOffset:vertexCount,indexOffset:indexCount,count:plan.indices.length,vertexCount:plan.vertexCount});
    plans.push(plan);vertexCount+=plan.vertexCount;indexCount+=plan.indices.length;
  }
  for(const part of suffix?[...parts,suffix]:parts) {
    if(part instanceof Float32Array) {
      terrainInputCount([part]);
      for(let start=0;start<part.length;start+=step)append(part.subarray(start,start+step));
    } else append(part);
  }
  // Local streams and the joined stream coexist until the position pass.
  requireBudget(indexCount*4);
  const indices=new Uint16Array(indexCount);
  for(let i=0;i<plans.length;i++)indices.set(plans[i].indices,ranges[i].indexOffset);
  function visitVertexWords(visitor) {
    for(let i=0;i<plans.length;i++)plans[i].visitVertexWords((words,start,v)=>visitor(words,start,v+ranges[i].vertexOffset));
  }
  return {indices,vertexCount,visitVertexWords,indexRanges:ranges,retainedIndexScratchBytes:indexCount*2};
}
export function validTerrainIndexRanges(indices,vertexCount,ranges) {
  if(!(indices instanceof Uint16Array)||!Array.isArray(ranges)||ranges.length<2)return false;
  let vo=0,io=0;
  for(const r of ranges) {
    if(r?.vertexOffset!==vo||r.indexOffset!==io||!Number.isSafeInteger(r.vertexCount)||r.vertexCount<1||
       r.vertexCount>MAX_INDEXED_TERRAIN_VERTICES||!Number.isSafeInteger(r.count)||r.count<3||r.count%3||
       io+r.count>indices.length)return false;
    for(let i=io;i<io+r.count;i++)if(indices[i]>=r.vertexCount)return false;
    vo+=r.vertexCount;io+=r.count;
  }
  return vo===vertexCount&&io===indices.length;
}
