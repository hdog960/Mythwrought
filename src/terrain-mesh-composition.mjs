import { combinePack3ChunkMesh, PACK3_MAX_ADDED_VERTICES_PER_CHUNK } from './builder-assets/pack3-live.mjs';
import { PACK3_RUNTIME_INDEX_INPUT_LIMIT } from './builder-assets/pack3-runtime.mjs';
import { pack3RoofInstanceBytes } from './builder-assets/pack3-roof-instancing.mjs';
import { indexTerrainTriangles, indexTerrainTrianglesInFinalBuffers, MAX_INDEXED_TERRAIN_VERTICES,
  measureIndexedTerrainTriangles } from './indexed-terrain-geometry.mjs';
import { encodeUpperSectionPalette } from './terrain-section-palette.mjs';
import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded, validateUpperSectionGeometry } from './world-height-budget.mjs';

const vertexBytes = 9 * Float32Array.BYTES_PER_ELEMENT;
const indexBytes = Uint16Array.BYTES_PER_ELEMENT;

function requireUpperStaging(bytes) {
  if (bytes > UPPER_STAGE_BYTES)
    throw new UpperTerrainBudgetExceeded('Indexed upper terrain exceeds the staging budget');
}

function indexUpperTerrain(parts, existingBuffers = [], extraBytes = 0) {
  const sources = new Set(existingBuffers);
  for (const part of parts) {
    if (part instanceof Float32Array) sources.add(part.buffer);
    else sources.add(part.vertices.buffer).add(part.indices.buffer);
  }
  let retainedBytes = 0;
  for (const source of sources) retainedBytes += source.byteLength;
  return indexTerrainTrianglesInFinalBuffers(parts, null, outputBytes => requireUpperStaging(retainedBytes + outputBytes + extraBytes));
}

export function combineTerrainVertices(base, extra) {
  if (!extra.length) return base;
  const combined = new Float32Array(base.length + extra.length);
  combined.set(base);
  combined.set(extra, base.length);
  return combined;
}

/** Assemble the same physical mesh for a proposed settlement and the stock renderer. */
export function composeTerrainMesh(original, roof, fittings, furniture, cx, cz, section, packedOpaque, indexedFittings,
  { paletteCompanionBytes, palettePriorStagingBytes = 0 } = {}) {
  const packedSources = packedOpaque ? [packedOpaque.vertices.buffer, packedOpaque.indices.buffer] : [];
  const roofNeedsIndex = roof?.chunkNeedsIndex(cx, cz, section);
  const compact = roofNeedsIndex ? roof.compactChunkMesh?.(cx, cz, section, { requireRoofInstanceStaging(bytes) {
    const sourceSpans = [original.buffer, fittings.buffer, furniture?.buffer, indexedFittings?.vertices.buffer,
      indexedFittings?.indices.buffer, ...packedSources].filter(Boolean);
    for (const source of new Set(sourceSpans)) bytes += source.byteLength;
    requireUpperStaging(bytes);
  } }) : null;
  if (compact?.roofInstances) {
    const { roofInstances, roofInstanceScratchBytes } = compact;
    const parts = [original, fittings, indexedFittings, furniture, compact].filter(Boolean);
    const { vertices, indices } = indexUpperTerrain(parts, packedSources,
      pack3RoofInstanceBytes(roofInstances) + roofInstanceScratchBytes);
    validateUpperSectionGeometry(vertices, new Float32Array(), indices, packedOpaque, roofInstances);
    return { vertices, indices, roofInstances };
  }
  if (indexedFittings) {
    const roofVertices = !compact && roof?.chunkMesh(cx, cz, section, {
      maxVertices: roofNeedsIndex ? PACK3_RUNTIME_INDEX_INPUT_LIMIT : PACK3_MAX_ADDED_VERTICES_PER_CHUNK,
    });
    // Keep the stock opaque ordering, including the existing packed roof suffix.
    const parts = [original, roofVertices, fittings, indexedFittings, furniture, compact].filter(Boolean);
    return indexUpperTerrain(parts, packedSources);
  }
  if (roofNeedsIndex) {
    const parts = compact ? [original, fittings] :
      [original, roof.chunkMesh(cx, cz, section, { maxVertices: PACK3_RUNTIME_INDEX_INPUT_LIMIT }), fittings];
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
      if (!compact && !packedOpaque && paletteCompanionBytes !== undefined) {
        if (!Number.isSafeInteger(paletteCompanionBytes) || paletteCompanionBytes < 0 || paletteCompanionBytes >= UPPER_SECTION_BYTES)
          throw RangeError('Invalid upper terrain palette companion budget');
        const uploadLimit = UPPER_SECTION_BYTES - paletteCompanionBytes;
        if (!Number.isSafeInteger(palettePriorStagingBytes) || palettePriorStagingBytes < 0 || palettePriorStagingBytes > UPPER_STAGE_BYTES)
          throw RangeError('Invalid upper terrain palette prior staging');
        const stagingLimit = UPPER_STAGE_BYTES - paletteCompanionBytes - palettePriorStagingBytes;
        if (indexerBytes > uploadLimit || retainedBytes + indexerBytes > stagingLimit) {
          const issuedBytes = measureIndexedTerrainTriangles(parts);
          if (issuedBytes > uploadLimit || retainedBytes + issuedBytes > stagingLimit) {
            if (stagingLimit <= 0) throw new UpperTerrainBudgetExceeded('Upper terrain palette exceeds the staging budget');
            // Select the alternate layout before reserving the old index buffer.
            const sectionPalette = encodeUpperSectionPalette(parts, { uploadLimit, stagingLimit });
            return { vertices: new Float32Array(), sectionPalette };
          }
          // The conservative index allocation exceeded the real reservation.
          return indexTerrainTrianglesInFinalBuffers(parts, null, outputBytes => {
            if (retainedBytes + outputBytes > stagingLimit)
              throw new UpperTerrainBudgetExceeded('Indexed upper terrain exceeds the staging budget');
          });
        }
      }
      if (retainedBytes + allocationUpperBound > UPPER_STAGE_BYTES)
        return indexTerrainTrianglesInFinalBuffers(parts, compact, outputBytes => requireUpperStaging(retainedBytes + outputBytes));
    }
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
    requireUpperStaging(retainedBytes + outputBytes);
    if (!outputBytes) return { vertices: parts[0] ?? original };
    const vertices = new Float32Array(outputBytes / Float32Array.BYTES_PER_ELEMENT);
    let offset = 0;
    for (const part of parts) {
      vertices.set(part, offset);
      offset += part.length;
    }
    return { vertices };
  }
  if (section > 0 && fittings.length &&
      original.byteLength + fittings.byteLength + (furniture?.byteLength ?? 0) > UPPER_SECTION_BYTES) {
    const roofVertices = roof?.chunkMesh(cx, cz, section, { maxVertices: PACK3_MAX_ADDED_VERTICES_PER_CHUNK });
    const parts = [original, roofVertices, fittings, furniture].filter(Boolean);
    // Keep the original draw order and count the live sources while allocating
    // the final indexed buffers. The upload still checks the section and water.
    return { ...indexUpperTerrain(parts), indexedUpperFittings: true };
  }
  const roofAndTerrain = roof ? combinePack3ChunkMesh(original, roof, cx, cz, section) : original;
  const combined = combineTerrainVertices(roofAndTerrain, fittings);
  return { vertices: furniture ? combineTerrainVertices(combined, furniture) : combined };
}
