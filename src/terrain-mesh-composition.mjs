import { combinePack3ChunkMesh } from './builder-assets/pack3-live.mjs';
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
    const roofMesh = roof.chunkMesh(cx, cz, section, { maxVertices: 24000 });
    const parts = [original, roofMesh, fittings];
    if (furniture) parts.push(furniture);
    const rawBytes = parts.reduce((total, part) => total + part.byteLength, 0);
    if (section > 0 && 2 * rawBytes + rawBytes / 18 > UPPER_STAGE_BYTES)
      throw new UpperTerrainBudgetExceeded('Indexed upper terrain exceeds the staging budget');
    return indexTerrainTriangles(parts);
  }
  const roofAndTerrain = roof ? combinePack3ChunkMesh(original, roof, cx, cz, section) : original;
  const combined = combineTerrainVertices(roofAndTerrain, fittings);
  return { vertices: furniture ? combineTerrainVertices(combined, furniture) : combined };
}
