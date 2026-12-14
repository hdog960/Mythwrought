import { combinePack3ChunkMesh } from './builder-assets/pack3-live.mjs';
import { PACK3_RUNTIME_INDEX_INPUT_LIMIT } from './builder-assets/pack3-runtime.mjs';
import { indexTerrainTriangles } from './indexed-terrain-geometry.mjs';
import { UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded } from './world-height-budget.mjs';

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
    const rawBytes = parts.reduce((total, part) => total + part.byteLength, (compact?.indices.length ?? 0) * 36);
    if (section > 0 && 2 * rawBytes + rawBytes / 18 > UPPER_STAGE_BYTES)
      throw new UpperTerrainBudgetExceeded('Indexed upper terrain exceeds the staging budget');
    const indexed = indexTerrainTriangles(parts);
    if (!compact) return indexed;
    const vertexOffset = indexed.vertices.length / 9;
    if (vertexOffset + compact.vertices.length / 9 > 65536) throw new RangeError('Indexed terrain section exceeds addressable vertices');
    const vertices = combineTerrainVertices(indexed.vertices, compact.vertices);
    const indices = new Uint16Array(indexed.indices.length + compact.indices.length);
    indices.set(indexed.indices);
    for (const [index, value] of compact.indices.entries()) indices[indexed.indices.length + index] = vertexOffset + value;
    return { vertices, indices };
  }
  const roofAndTerrain = roof ? combinePack3ChunkMesh(original, roof, cx, cz, section) : original;
  const combined = combineTerrainVertices(roofAndTerrain, fittings);
  return { vertices: furniture ? combineTerrainVertices(combined, furniture) : combined };
}
