import { MAX_CHUNK_UPLOAD_BYTES } from './gpu-recovery.mjs';
import { combinePack3ChunkMesh, PACK3_MAX_ADDED_VERTICES_PER_CHUNK } from './builder-assets/pack3-live.mjs';
import { PACK3_RUNTIME_EXPANDED_INPUT_LIMIT } from './builder-assets/pack3-runtime.mjs';
import { pack3RoofInstanceBytes } from './builder-assets/pack3-roof-instancing.mjs';
import { indexTerrainTriangles, indexTerrainTrianglesInFinalBuffers, MAX_INDEXED_TERRAIN_VERTICES, planIndexedTerrainFinalBuffers, planIndexedTerrainRanges } from './indexed-terrain-geometry.mjs';
import { encodeIndexedTerrainStyles } from './indexed-terrain-style.mjs';
import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES, UPPER_CPU_COMPOSITION_BYTES, UpperTerrainBudgetExceeded, validateUpperSectionGeometry, markSharedGroundStyleIndex } from './world-height-budget.mjs';

const vertexBytes = 9 * Float32Array.BYTES_PER_ELEMENT;
const indexBytes = Uint16Array.BYTES_PER_ELEMENT;

function requireUpperStaging(bytes, cpuLimit=UPPER_STAGE_BYTES,subphase) {
  if (bytes > cpuLimit) {
    const error=new UpperTerrainBudgetExceeded('Indexed upper terrain exceeds the staging budget');
    error.renderBudget={phase:'indexed-staging',bytes,cap:cpuLimit,...(subphase&&{subphase})};
    throw error;
  }
}

function countTerrainSources(parts, existingBuffers = []) {
  const sources = new Set(existingBuffers);
  for (const part of parts) {
    if (part instanceof Float32Array) sources.add(part.buffer);
    else sources.add(part.vertices.buffer).add(part.indices.buffer);
  }
  let retainedBytes = 0;
  for (const source of sources) retainedBytes += source.byteLength;
  return retainedBytes;
}

function indexUpperTerrain(parts, existingBuffers = [], extraBytes = 0, cpuLimit=UPPER_STAGE_BYTES) {
  const retainedBytes = countTerrainSources(parts, existingBuffers);
  return indexTerrainTrianglesInFinalBuffers(parts, null, (outputBytes,subphase) => requireUpperStaging(retainedBytes + outputBytes + extraBytes,cpuLimit,subphase),{allowGlobalDedup:cpuLimit>UPPER_STAGE_BYTES,sourcesAlreadyCharged:true});
}

// Called only on a fresh meshChunk result before the plain fittings are allocated.
// If even the initial element stream cannot coexist with both raw spans,
// fold the first span left and transfer its backing store at its exact size.
export function prepareOwnedUpperSource(original, fittingCount, {allowExpandedCpuScratch=false}={}) {
  const cpuLimit=allowExpandedCpuScratch?UPPER_CPU_COMPOSITION_BYTES:UPPER_STAGE_BYTES;
  const count = original.length / 9;
  // If the original/fitting/index spans already fit one wider synchronous CPU
  // pass, avoid the intermediate dense transfer. The final style path can
  // compact positions directly and keep its original GPU ceiling.
  if(allowExpandedCpuScratch&&(count+fittingCount)*(vertexBytes+indexBytes)<=cpuLimit)return original;
  if ((count + fittingCount) * (vertexBytes + indexBytes) <= UPPER_STAGE_BYTES ||
      original.byteOffset || original.byteLength !== original.buffer.byteLength ||
      !original.buffer.transferToFixedLength) return original;
  const plan = planIndexedTerrainFinalBuffers([original], null,
    (bytes,_packed,scratch=0) => requireUpperStaging(original.byteLength + bytes+scratch,cpuLimit,scratch?'global-hash':'index-elements'),{allowGlobalDedup:allowExpandedCpuScratch});
  const size = plan.vertexCount * vertexBytes;
  if(allowExpandedCpuScratch)requireUpperStaging(original.byteLength+plan.indices.byteLength+size+(plan.retainedIndexScratchBytes??0),cpuLimit);
  requireUpperStaging(size + plan.indices.byteLength + fittingCount * vertexBytes + (count + fittingCount) * indexBytes,cpuLimit);
  plan.visitVertexWords((words, start, vertex) => words.copyWithin(vertex * 9, start, start + 9));
  const vertices = new Float32Array(original.buffer.transferToFixedLength(size));
  return { vertices, indices: plan.indices };
}

// The first span must own its storage before the style encoder can reuse it.
// All other spans, including a packed roof, stay live and charged throughout.
function indexUpperSpans(parts, compact, packedOpaque, retainedBytes, reuseSurfaceSource, cpuLimit, {segmentedOnly=false,roofCompanionBytes=0}={}) {
  const original = parts[0].vertices ?? parts[0];
  const spans = compact ? [...parts, compact] : parts;
  const exclusive = reuseSurfaceSource && parts[0].indices?.buffer !== original.buffer &&
    !original.byteOffset && original.byteLength === original.buffer.byteLength &&
    !spans.slice(1).some(part => part instanceof Float32Array ? part.buffer === original.buffer :
      part.vertices.buffer === original.buffer || part.indices.buffer === original.buffer) &&
    packedOpaque?.vertices.buffer !== original.buffer && packedOpaque?.indices.buffer !== original.buffer;
  if (exclusive) {
    // The plan allocates just the index stream and visits the original
    // packed words in place. A dense copy is charged below only if built.
    let plan;
    const segmented=()=>planIndexedTerrainRanges(parts,compact,bytes=>requireUpperStaging(retainedBytes+bytes,cpuLimit,'segmented-index-elements'));
    if(segmentedOnly)plan=segmented();
    else try {
      plan=planIndexedTerrainFinalBuffers(parts,compact,
        (elements,_packed,scratch=0)=>requireUpperStaging(retainedBytes+elements+scratch,cpuLimit,scratch?'global-hash':'index-elements'),
        {allowGlobalDedup:cpuLimit>UPPER_STAGE_BYTES});
    } catch(error) {
      if(cpuLimit!==UPPER_CPU_COMPOSITION_BYTES||error.indexBudget?.phase!=='global-exact-unique')throw error;
      plan=segmented();
    }
    const actualRetained=retainedBytes+(plan.retainedIndexScratchBytes??0);
    const dense = plan.indices.byteLength + plan.vertexCount * vertexBytes;
    if (plan.indexRanges || actualRetained + dense > UPPER_STAGE_BYTES || dense > UPPER_SECTION_BYTES) {
      const residentCompanions = (packedOpaque ? packedOpaque.vertices.byteLength + packedOpaque.indices.byteLength : 0) + roofCompanionBytes + (roofCompanionBytes?plan.indices.byteLength:0);
      const styledOpaque = encodeIndexedTerrainStyles(plan, original, {
        residentCompanions, retainedSourceBytes: actualRetained, allowSeparatePositions: true,cpuLimit,
      });
      return { vertices: new Float32Array(), indices: plan.indices, styledOpaque, indexedUpperFittings: true };
    }
    return { vertices: plan.materializeVertices(), indices: plan.indices };
  }
  if(segmentedOnly)throw new RangeError('Indexed terrain section exceeds addressable vertices');
  return indexTerrainTrianglesInFinalBuffers(parts, compact, (outputBytes,subphase) => requireUpperStaging(retainedBytes + outputBytes,cpuLimit,subphase),{allowGlobalDedup:cpuLimit>UPPER_STAGE_BYTES,sourcesAlreadyCharged:true});
}

export function combineTerrainVertices(base, extra) {
  if (!extra.length) return base;
  const combined = new Float32Array(base.length + extra.length);
  combined.set(base);
  combined.set(extra, base.length);
  return combined;
}

// The surface uploader owns one VBO and one Uint16 EBO. Rebase only the
// attributes for each draw. Cut raw input between triangle pairs so the
// existing bitwise deduplication and primitive order remain unchanged.
function indexSurfaceRanges(parts, suffix) {
  const step = (MAX_INDEXED_TERRAIN_VERTICES - MAX_INDEXED_TERRAIN_VERTICES % 6) * 9;
  let vertexCount = 0, indexCount = 0;
  const spans = [];
  function append(part) {
    const plan = planIndexedTerrainFinalBuffers([part], null, bytes => {
      if (indexCount * indexBytes + bytes > MAX_CHUNK_UPLOAD_BYTES)
        throw new RangeError('Chunk indices exceed the safe staging budget');
    });
    vertexCount += plan.vertexCount;
    indexCount += plan.indices.length;
    if (vertexCount * vertexBytes > MAX_CHUNK_UPLOAD_BYTES)
      throw new RangeError('Chunk geometry exceeds the safe staging budget');
    spans.push(plan);
  }
  for (const part of parts)
    for (let start = 0; start < part.length; start += step) append(part.subarray(start, start + step));
  if (suffix) append(suffix);
  const vertices = new Float32Array(vertexCount * 9), indices = new Uint16Array(indexCount);
  const words = new Uint32Array(vertices.buffer);
  const ranges = [];
  let vertexOffset = 0, indexOffset = 0;
  for (const span of spans) {
    let range = ranges.at(-1);
    if (!range || vertexOffset - range.vertexOffset + span.vertexCount > MAX_INDEXED_TERRAIN_VERTICES) {
      range = { vertexOffset, indexOffset, count: 0 };
      ranges.push(range);
    }
    span.visitVertexWords((src, start, i) => words.set(src.subarray(start, start + 9), (vertexOffset + i) * 9));
    const base = vertexOffset - range.vertexOffset;
    for (const value of span.indices) indices[indexOffset++] = base + value;
    range.count += span.indices.length;
    vertexOffset += span.vertexCount;
  }
  return ranges.length > 1 ? {vertices,indices,indexRanges:ranges} : {vertices,indices};
}

// A fresh, full surface span can be folded in two independent passes at
// a triangle-pair boundary. Fold the tail first. Its reclaimed space holds
// the head indices, so only the smaller tail indices need a new allocation.
function foldSurfaceForInstances(original, fittings, viewBytes, bytes) {
  const { buffer } = original;
  // Keep both input stores, selector, remap and largest suffix source charged.
  // Only the packed prefix and instance attributes move inside the surface.
  const fixed = bytes - viewBytes;
  const refuse = () => requireUpperStaging(bytes, UPPER_STAGE_BYTES, 'roof-instance-staging');
  const split = Math.ceil(original.length / (2 * 6 * 9)) * 6 * 9;
  if (split >= original.length) refuse();
  function fold(raw, requireSpace, indexStorage) {
    const part = planIndexedTerrainFinalBuffers([raw], null, requireSpace, { indexStorage });
    part.visitVertexWords((words, start, i) => words.copyWithin(i * 9, start, start + 9));
    return { vertices: raw.subarray(0, part.vertexCount * 9), indices: part.indices };
  }
  const tail = fold(original.subarray(split),
    size => requireUpperStaging(fixed + size, UPPER_STAGE_BYTES, 'roof-instance-staging'));
  const retainedSourceBytes = fixed + tail.indices.byteLength;
  const headIndexStart = buffer.byteLength - split / 9 * indexBytes;
  const head = fold(original.subarray(0, split),
    () => { if (tail.vertices.byteOffset + tail.vertices.byteLength > headIndexStart) refuse(); },
    new Uint16Array(buffer, headIndexStart));
  original.copyWithin(head.vertices.length, split, split + tail.vertices.length);
  const end = head.vertices.length + tail.vertices.length;
  tail.vertices = original.subarray(head.vertices.length, end);

  // Reserve aligned, disjoint views in the unused tail. Neither input EBO
  // can be recycled until the final planner has copied and rebased both.
  let cursor = end * Float32Array.BYTES_PER_ELEMENT;
  function reserve(Type, count) {
    const size = Type.BYTES_PER_ELEMENT;
    const start = Math.ceil(cursor / size) * size;
    cursor = start + count * size;
    if (cursor > headIndexStart) refuse();
    return new Type(buffer, start, count);
  }
  // Put the roof prefix elements in the final EBO at their final offset.
  // The planner rebases that suffix in place, reading each value before writing.
  let indices;
  function reserveRoof(Type, count) {
    if (Type !== Uint16Array) return reserve(Type, count);
    const base = (original.length + fittings.length) / 9;
    if (!Number.isSafeInteger(base) || base % 3) throw new TypeError('Expected complete packed terrain triangles');
    indices = reserve(Uint16Array, base + count);
    return indices.subarray(base);
  }
  function finish(compact) {
    const views = [compact.vertices, compact.indices, compact.roofInstances];
    if (views.some(v => v.buffer !== buffer) || views.reduce((n, v) => n + v.byteLength, 0) !== viewBytes) refuse();
    const terrain = planIndexedTerrainFinalBuffers([head, tail, fittings, compact],
      null, size => { if (size !== indices.byteLength) refuse(); }, { indexStorage: indices });
    // Packed spans visit vertices directly. The old elements are now dead.
    if (terrain.vertexCount * 3 > end || cursor + terrain.vertexCount * indexBytes > buffer.byteLength) refuse();
    const elements = new Uint16Array(buffer, cursor, terrain.vertexCount);
    const textureSpace = new Float32Array(tail.indices.buffer, 0, Math.floor(tail.indices.byteLength / 4));
    const residentCompanions = pack3RoofInstanceBytes(compact.roofInstances, compact.indexedRoofSelectors);
    return markSharedGroundStyleIndex(encodeIndexedTerrainStyles(terrain, original, {
      residentCompanions, retainedSourceBytes, arena: { elements, textureSpace },
    }));
  }
  return { reserve: reserveRoof, finish };
}

/** Assemble the same physical mesh for a proposed settlement and the stock renderer. */
export function composeTerrainMesh(original, roof, fittings, furniture, cx, cz, section, packedOpaque, indexedFittings, { reuseSurfaceSource = false, retainedTransparent } = {}) {
  // A fresh stock upper mesh or an exact authored indexed-roof ground owner
  // may need wider transient CPU scratch. Non-owned/natural ground stays bounded;
  // only an authenticated ground styled roof can use the existing 1.5MiB
  // styled owner ceiling. Aggregate/index/actual device upload guards stay intact.
  const authoredGround=section===0&&reuseSurfaceSource&&(roof?.hasOnlyAuthoredIndexedRoof?.(cx,cz,section)===true||roof?.hasReviewedExactGroundRoofOwner?.(cx,cz,section)===true);
  // The stock indexed-fitting packet also owns exact placed cells on ground.
  // Allow only the existing transient CPU scratch, not a larger retained/upload budget.
  const authoredGroundFittings=section===0&&reuseSurfaceSource&&!!indexedFittings;
  const cpuLimit=(section>0&&reuseSurfaceSource)||authoredGround||authoredGroundFittings?UPPER_CPU_COMPOSITION_BYTES:UPPER_STAGE_BYTES;
  const packedSources = packedOpaque ? [packedOpaque.vertices.buffer, packedOpaque.indices.buffer] : [];
  const roofNeedsIndex = roof?.chunkNeedsIndex(cx, cz, section);
  if (original.indices && (!reuseSurfaceSource || section <= 0 || !fittings.length || indexedFittings || packedOpaque || roofNeedsIndex))
    throw new TypeError('Unexpected preindexed upper terrain source');
  let folded;
  const compact = roofNeedsIndex ? roof.compactChunkMesh?.(cx, cz, section, { requireRoofInstanceStaging(bytes, viewBytes) {
    const sourceSpans = [original.buffer, fittings.buffer, furniture?.buffer, indexedFittings?.vertices.buffer,
      indexedFittings?.indices.buffer, ...packedSources].filter(Boolean);
    for (const source of new Set(sourceSpans)) bytes += source.byteLength;
    if (Number.isSafeInteger(viewBytes) && viewBytes > 0 && viewBytes < bytes &&
        bytes > cpuLimit && cpuLimit === UPPER_STAGE_BYTES && section === 0 && reuseSurfaceSource &&
        !furniture && !packedOpaque && !indexedFittings && original instanceof Float32Array &&
        original.buffer instanceof ArrayBuffer && !original.byteOffset && original.byteLength === original.buffer.byteLength &&
        original.buffer !== fittings.buffer && original.byteLength + fittings.buffer.byteLength <= cpuLimit) {
      // Surface fittings stay cached through the opaque pass. Count any
      // separate transparent stores too, even when their views are short.
      if (retainedTransparent) {
        const extra = retainedTransparent instanceof Float32Array ? [retainedTransparent.buffer] :
          [retainedTransparent.vertices.buffer, retainedTransparent.indices.buffer];
        if (extra.includes(original.buffer)) requireUpperStaging(bytes, cpuLimit, 'roof-instance-staging');
        for (const store of new Set(extra)) if (!sourceSpans.includes(store)) bytes += store.byteLength;
      }
      folded = foldSurfaceForInstances(original, fittings, viewBytes, bytes);
      return folded;
    }
    requireUpperStaging(bytes,cpuLimit,'roof-instance-staging');
  } }) : null;
  if (compact?.roofInstances) {
    const { roofInstances, roofInstanceScratchBytes, indexedRoofSelectors } = compact;
    const parts = [original, fittings, indexedFittings, furniture, compact].filter(Boolean);
    const roofBytes = pack3RoofInstanceBytes(roofInstances, indexedRoofSelectors);
    let vertices, indices, styledOpaque;
    if (folded) {
      styledOpaque = folded.finish(compact);
      indices = styledOpaque.indices;
      vertices = new Float32Array();
    } else if (section === 0 && reuseSurfaceSource &&
        !parts.slice(1).some(part => part instanceof Float32Array ? part.buffer === original.buffer :
          part.vertices.buffer === original.buffer || part.indices.buffer === original.buffer) &&
        !packedSources.includes(original.buffer)) {
      const retainedSourceBytes = countTerrainSources(parts, packedSources) + roofBytes + roofInstanceScratchBytes;
      const plan = planIndexedTerrainFinalBuffers(parts, null, (elementBytes,_packed,scratch=0) => requireUpperStaging(retainedSourceBytes + elementBytes+scratch,cpuLimit,scratch?'global-hash':'index-elements'),{allowGlobalDedup:authoredGround});
      const actualRetained=retainedSourceBytes+(plan.retainedIndexScratchBytes??0);
      indices = plan.indices;
      const bakedBytes = packedOpaque ? packedOpaque.vertices.byteLength + packedOpaque.indices.byteLength : 0;
      const residentCompanions = bakedBytes + roofBytes;
      const denseBytes = plan.vertexCount * vertexBytes + indices.byteLength;
      if (actualRetained + denseBytes > UPPER_STAGE_BYTES || residentCompanions + indices.byteLength + denseBytes > UPPER_SECTION_BYTES) {
        // The style packet owns the single terrain index buffer, so do not charge
        // it again as a roof companion for the exact ground style path.
        styledOpaque = encodeIndexedTerrainStyles(plan, original, { residentCompanions:residentCompanions, retainedSourceBytes:actualRetained,cpuLimit,expandedResident:authoredGround,ownedGroundRoof:authoredGround,allowSeparatePositions:authoredGround });
        markSharedGroundStyleIndex(styledOpaque);
        vertices = new Float32Array();
      } else {
        vertices = plan.materializeVertices();
      }
    } else {
      try { ({ vertices, indices } = indexUpperTerrain(parts, packedSources, roofBytes + roofInstanceScratchBytes,cpuLimit)); }
      catch(error) {
        if(section<=0||!reuseSurfaceSource||error.indexBudget?.phase!=='global-exact-unique')throw error;
        ({vertices,indices,styledOpaque}=indexUpperSpans(parts,null,packedOpaque,
          countTerrainSources(parts,packedSources)+roofBytes+roofInstanceScratchBytes,reuseSurfaceSource,cpuLimit,
          {segmentedOnly:true,roofCompanionBytes:roofBytes}));
      }
    }
    validateUpperSectionGeometry(vertices, new Float32Array(), indices, packedOpaque, roofInstances, indexedRoofSelectors, styledOpaque);
    return { vertices, indices, roofInstances, ...(indexedRoofSelectors && {indexedRoofSelectors}), ...(styledOpaque && {styledOpaque}) };
  }
  if (indexedFittings) {
    const roofVertices = !compact && roof?.chunkMesh(cx, cz, section, {
      maxVertices: roofNeedsIndex ? PACK3_RUNTIME_EXPANDED_INPUT_LIMIT : PACK3_MAX_ADDED_VERTICES_PER_CHUNK,
    });
    // Keep the stock opaque ordering, including the existing packed roof suffix.
    const parts = [original, roofVertices, fittings, indexedFittings, furniture, compact].filter(Boolean);
    // The existing exact upper style path can compact opaque positions and
    // attributes without materializing another dense copy of indexed fittings.
    // Retained companion buffers remain charged and exclusivity is checked
    // inside indexUpperSpans before it touches the input.
    if(section>0&&reuseSurfaceSource)return indexUpperSpans(parts,null,packedOpaque,countTerrainSources(parts,packedSources),reuseSurfaceSource,cpuLimit);
    return indexUpperTerrain(parts, packedSources,0,cpuLimit);
  }
  if (roofNeedsIndex) {
    const parts = compact ? [original, fittings] :
      [original, roof.chunkMesh(cx, cz, section, { maxVertices: PACK3_RUNTIME_EXPANDED_INPUT_LIMIT }), fittings];
    if (furniture) parts.push(furniture);
    if (section > 0) {
      const inputBytes = parts.reduce((total, part) => total + part.byteLength, 0);
      const sources = new Set([...parts.map(part => part.buffer), ...packedSources]);
      let suffixBytes = 0;
      if (compact) {
        sources.add(compact.vertices.buffer).add(compact.indices.buffer);
        suffixBytes = compact.vertices.byteLength + compact.indices.byteLength;
      }
      let retainedBytes = 0;
      for (const source of sources) retainedBytes += source.byteLength;
      const indexerBytes = inputBytes + inputBytes / vertexBytes * indexBytes;
      // Appending a packed roof normally retains the indexer's allocation
      // alongside the joined output, which is bounded by its full capacity.
      const allocationUpperBound = compact ? 2 * indexerBytes + suffixBytes : indexerBytes;
      if (retainedBytes + allocationUpperBound > UPPER_STAGE_BYTES) {
        return indexUpperSpans(parts, compact, packedOpaque, retainedBytes, reuseSurfaceSource,cpuLimit);
      }
      // The compact roof alone can exceed residency while a dense join fits
      // staging. Reuse the exact style encoder only for that oversized suffix,
      // retaining the normal staging cap and every original index.
      if (reuseSurfaceSource && compact && suffixBytes > UPPER_SECTION_BYTES &&
          !fittings.length && !packedOpaque && !furniture && (!retainedTransparent || retainedTransparent.byteLength === 0)) {
        return indexUpperSpans(parts, compact, packedOpaque, retainedBytes, reuseSurfaceSource, UPPER_STAGE_BYTES);
      }
    }
    // Only normal surface composition can submit rebased ranges. Upper, styled,
    // instanced and indexed-fitting paths retain their stricter stage budgets.
    if (section === 0 && reuseSurfaceSource &&
        parts.reduce((n, part) => n + part.length, compact?.vertices.length ?? 0) > MAX_INDEXED_TERRAIN_VERTICES * 9)
      return indexSurfaceRanges(parts, compact);
    const indexed = indexTerrainTriangles(parts);
    if (!compact) return indexed;
    const vertexOffset = indexed.vertices.length / 9;
    if (vertexOffset + compact.vertices.length / 9 > MAX_INDEXED_TERRAIN_VERTICES) throw new RangeError('Indexed terrain section exceeds addressable vertices');
    const indexCount = indexed.indices.length + compact.indices.length;
    const vertices = combineTerrainVertices(indexed.vertices, compact.vertices);
    const indices = new Uint16Array(indexCount);
    indices.set(indexed.indices);
    for (const [index, value] of compact.indices.entries()) indices[indexed.indices.length + index] = vertexOffset + value;
    return { vertices, indices };
  }
  if (packedOpaque) {
    const roofVertices = roof?.chunkMesh(cx, cz, section, { maxVertices: PACK3_MAX_ADDED_VERTICES_PER_CHUNK });
    const parts = [original, roofVertices, fittings, furniture].filter(part => part?.length);
    const retained = new Set([original.buffer, ...parts.map(part => part.buffer), ...packedSources]);
    const retainedBytes = [...retained].reduce((total, part) => total + part.byteLength, 0);
    const outputBytes = parts.length > 1 ? parts.reduce((total, part) => total + part.byteLength, 0) : 0;
    requireUpperStaging(retainedBytes + outputBytes,cpuLimit);
    if (!outputBytes) return { vertices: parts[0] ?? original };
    const vertices = new Float32Array(outputBytes / Float32Array.BYTES_PER_ELEMENT);
    let offset = 0;
    for (const part of parts) {
      vertices.set(part, offset);
      offset += part.length;
    }
    return { vertices };
  }
  if (section > 0 && fittings.length) {
    const roofVertices = roof?.size() ? roof.chunkMesh(cx, cz, section, { maxVertices: PACK3_MAX_ADDED_VERTICES_PER_CHUNK }) : null;
    if (roofVertices && (roofVertices.length % 9 || roofVertices.length / 9 > PACK3_MAX_ADDED_VERTICES_PER_CHUNK))
      throw new RangeError('Pack 3 GPU chunk vertex budget');
    const parts = [original, roofVertices, fittings, furniture].filter(Boolean);
    if (original.indices || parts.reduce((total, part) => total + part.byteLength, 0) > UPPER_SECTION_BYTES)
      return { ...indexUpperSpans(parts, null, null, countTerrainSources(parts), reuseSurfaceSource,cpuLimit), indexedUpperFittings: true };
    const fitted = combineTerrainVertices(roofVertices?.length ? combineTerrainVertices(original, roofVertices) : original, fittings);
    return { vertices: furniture ? combineTerrainVertices(fitted, furniture) : fitted };
  }
  // Plain authored roof overlays have no Manual 1/4 fittings to trigger the
  // existing upper compactor. Charge their exact triangles before combining,
  // then use the same source-preserving bounded indexed upload when necessary.
  if(section>0&&reuseSurfaceSource&&roof?.size()){
    const roofVertices=roof.chunkMesh(cx,cz,section,{maxVertices:PACK3_MAX_ADDED_VERTICES_PER_CHUNK});
    if(roofVertices.length%9||roofVertices.length/9>PACK3_MAX_ADDED_VERTICES_PER_CHUNK)
      throw new RangeError('Pack 3 GPU chunk vertex budget');
    const parts=[original,roofVertices,fittings,furniture].filter(Boolean);
    if(roofVertices.length&&parts.reduce((total,part)=>total+part.byteLength,0)>UPPER_SECTION_BYTES)
      return indexUpperSpans(parts,null,null,countTerrainSources(parts),reuseSurfaceSource,cpuLimit);
    const combined=combineTerrainVertices(combineTerrainVertices(original,roofVertices),fittings);
    return {vertices:furniture?combineTerrainVertices(combined,furniture):combined};
  }
  const roofAndTerrain = roof ? combinePack3ChunkMesh(original, roof, cx, cz, section) : original;
  // Dense ordinary ground can exceed the unchanged per-upload ceiling even without
  // authored indexed roofs. Reuse the existing exact rebased triangle ranges;
  // never omit foliage, materials, fittings, or any source triangles.
  if(section===0&&reuseSurfaceSource){
    const parts=[roofAndTerrain,fittings,furniture].filter(part=>part?.length);
    if(parts.reduce((bytes,part)=>bytes+part.byteLength,0)>MAX_CHUNK_UPLOAD_BYTES)
      return indexSurfaceRanges(parts,null);
  }
  const combined = combineTerrainVertices(roofAndTerrain, fittings);
  return { vertices: furniture ? combineTerrainVertices(combined, furniture) : combined };
}


