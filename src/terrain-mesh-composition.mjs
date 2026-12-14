import { combinePack3ChunkMesh } from './builder-assets/pack3-live.mjs';
import { PACK3_RUNTIME_INDEX_INPUT_LIMIT } from './builder-assets/pack3-runtime.mjs';
import { indexTerrainTriangles, indexTerrainTrianglesInFinalBuffers } from './indexed-terrain-geometry.mjs';
import { UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded } from './world-height-budget.mjs';

const vertexBytes = 9 * Float32Array.BYTES_PER_ELEMENT;
const indexBytes = Uint16Array.BYTES_PER_ELEMENT;

function requireUpperStaging(bytes) {
  if (bytes > UPPER_STAGE_BYTES)
    throw new UpperTerrainBudgetExceeded('Indexed upper terrain exceeds the staging budget');
}

export function combineTerrainVertices(base, extra) {
  if (!extra.length) return base;
  const combined = new Float32Array(base.length + extra.length);
  combined.set(base);
  combined.set(extra, base.length);
  return combined;
}

/** Assemble the same physical mesh for a proposed settlement and the stock renderer. */
export function composeTerrainMesh(original, roof, fittings, furniture, cx, cz, section) {
  if (roof?.chunkNeedsIndex(cx, cz, section)) {
    const compact = roof.compactChunkMesh?.(cx, cz, section);
    const parts = compact ? [original, fittings] :
      [original, roof.chunkMesh(cx, cz, section, { maxVertices: PACK3_RUNTIME_INDEX_INPUT_LIMIT }), fittings];
    if (furniture) parts.push(furniture);
    if (section > 0) {
      const inputBytes = parts.reduce((total, part) => total + part.byteLength, 0);
      const sources = new Set(parts.map(part => part.buffer));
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
      if (retainedBytes + allocationUpperBound > UPPER_STAGE_BYTES)
        return indexTerrainTrianglesInFinalBuffers(parts, compact, outputBytes => requireUpperStaging(retainedBytes + outputBytes));
    }
    const indexed = indexTerrainTriangles(parts);
    if (!compact) return indexed;
    const vertexOffset = indexed.vertices.length / 9;
    if (vertexOffset + compact.vertices.length / 9 > 65536) throw new RangeError('Indexed terrain section exceeds addressable vertices');
    const indexCount = indexed.indices.length + compact.indices.length;
    const vertices = combineTerrainVertices(indexed.vertices, compact.vertices);
    const indices = new Uint16Array(indexCount);
    indices.set(indexed.indices);
    for (const [index, value] of compact.indices.entries()) indices[indexed.indices.length + index] = vertexOffset + value;
    return { vertices, indices };
  }
  const roofAndTerrain = roof ? combinePack3ChunkMesh(original, roof, cx, cz, section) : original;
  const combined = combineTerrainVertices(roofAndTerrain, fittings);
  return { vertices: furniture ? combineTerrainVertices(combined, furniture) : combined };
}
