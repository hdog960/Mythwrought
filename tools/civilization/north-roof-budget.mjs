import { meshPack3PhysicalAsset, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';

// Every horizontal alignment repeats after one chunk. Keep the runtime's own
// section and vertex arithmetic while inspecting the authored north-facing pose.
export function measureNorthRoofBudget(placements) {
  const minFoundationY = 4, maxFoundationY = 22;
  const roof = placements.filter(cell => cell.asset.startsWith('pack3:')).map(cell => ({
    at: cell.at, vertices: meshPack3PhysicalAsset(cell.asset, cell.orientation === 'none' ? 'north' : cell.orientation).vertexCount,
  }));
  const viable = [];
  let smallestPeak = Infinity;
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      const buckets = new Map();
      for (const { at: [dx, dy, dz], vertices } of roof) {
        const chunkX = Math.floor((x + dx) / CHUNK_SIZE), chunkZ = Math.floor((z + dz) / CHUNK_SIZE);
        const key = [chunkX, runtimeSectionForY(y + dy), chunkZ].join(',');
        buckets.set(key, (buckets.get(key) ?? 0) + vertices);
      }
      const peak = Math.max(0, ...buckets.values());
      smallestPeak = Math.min(smallestPeak, peak);
      if (peak <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT) viable.push({ x, y, z, peak });
    }
  }
  return { roofCells: roof.length, vertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, smallestPeak, minFoundationY, maxFoundationY,
    poseCount: (maxFoundationY - minFoundationY + 1) * CHUNK_SIZE ** 2, viable };
}
