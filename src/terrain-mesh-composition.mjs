import { combinePack3ChunkMesh } from './builder-assets/pack3-live.mjs';
import { PACK3_RUNTIME_INDEX_INPUT_LIMIT } from './builder-assets/pack3-runtime.mjs';
import { indexTerrainTriangles, indexTerrainTrianglesWithSuffix } from './indexed-terrain-geometry.mjs';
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
    let retainedBytes = 0;
    if (section > 0) {
      const inputBytes = parts.reduce((total, part) => total + part.byteLength, 0);
      if (compact) {
        // A compact roof keeps its packed buffers throughout assembly. Its
        // indices never expand into a second source vertex stream.
        const sources = new Set([...parts, compact.vertices, compact.indices].map(part => part.buffer));
        for (const source of sources) retainedBytes += source.byteLength;
        const indexerBytes = inputBytes + inputBytes / vertexBytes * indexBytes;
        const suffixBytes = compact.vertices.byteLength + compact.indices.byteLength;
        if (retainedBytes + 2 * indexerBytes + suffixBytes > UPPER_STAGE_BYTES)
          return indexTerrainTrianglesWithSuffix(parts, compact, outputBytes => requireUpperStaging(retainedBytes + outputBytes));
      } else {
        retainedBytes = inputBytes;
      }
      requireUpperStaging(retainedBytes + inputBytes + inputBytes / vertexBytes * indexBytes);
    }
    const indexed = indexTerrainTriangles(parts);
    if (!compact) return indexed;
    const vertexOffset = indexed.vertices.length / 9;
    if (vertexOffset + compact.vertices.length / 9 > 65536) throw new RangeError('Indexed terrain section exceeds addressable vertices');
    const indexCount = indexed.indices.length + compact.indices.length;
    if (section > 0) {
      // The indexer returns a view of its full allocation. Keep that backing
      // in the estimate until the combined mesh has finished copying.
      const indexedBytes = indexed.vertices.buffer.byteLength + indexed.indices.buffer.byteLength;
      const outputBytes = indexed.vertices.byteLength + compact.vertices.byteLength + indexCount * indexBytes;
      requireUpperStaging(retainedBytes + indexedBytes + outputBytes);
    }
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
