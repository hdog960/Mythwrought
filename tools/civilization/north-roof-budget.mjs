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
  const roofHeights = [...new Set(roof.map(({ at }) => at[1]))];
  const sectionLayouts = new Map();
  const viable = [];
  let smallestPeak = Infinity;
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    const sections = roofHeights.map(height => runtimeSectionForY(y + height));
    const key = sections.join(',');
    if (!sectionLayouts.has(key)) {
      // Horizontal ownership and vertex counts repeat when the same roof layers share the same vertical sections.
      const byHeight = new Map(roofHeights.map((height, index) => [height, sections[index]]));
      const fits = [];
      for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
        const buckets = new Map();
        for (const { at: [dx, dy, dz], vertices } of roof) {
          const chunkX = Math.floor((x + dx) / CHUNK_SIZE), chunkZ = Math.floor((z + dz) / CHUNK_SIZE);
          const bucket = [chunkX, byHeight.get(dy), chunkZ].join(',');
          buckets.set(bucket, (buckets.get(bucket) ?? 0) + vertices);
        }
        const peak = Math.max(0, ...buckets.values());
        smallestPeak = Math.min(smallestPeak, peak);
        if (peak <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT) fits.push({ x, z, peak });
      }
      sectionLayouts.set(key, fits);
    }
    for (const { x, z, peak } of sectionLayouts.get(key)) viable.push({ x, y, z, peak });
  }
  return { roofCells: roof.length, vertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, smallestPeak, minFoundationY, maxFoundationY,
    poseCount: (maxFoundationY - minFoundationY + 1) * CHUNK_SIZE ** 2, viable };
}
