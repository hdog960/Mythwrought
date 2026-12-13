import { meshPack3PhysicalAsset, pack3AssetBudget, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
  PACK3_RUNTIME_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';

const minFoundationY = 4, maxFoundationY = 22;
const roofCosts = placements => placements.filter(cell => cell.asset.startsWith('pack3:')).map(cell => ({
    at: cell.at, vertices: meshPack3PhysicalAsset(cell.asset, cell.orientation === 'none' ? 'north' : cell.orientation).vertexCount,
}));

export function measureNorthRoofSections(placements, [x, y, z]) {
  const sections = new Map();
  const costs = new Map();
  for (const { at: [dx, dy, dz], asset } of placements) {
    const key = [Math.floor((x + dx) / CHUNK_SIZE), runtimeSectionForY(y + dy), Math.floor((z + dz) / CHUNK_SIZE)].join(',');
    if (!sections.has(key)) sections.set(key, { counts: new Map(), raw: 0, vertices: 0, bytes: 0 });
    if (!costs.has(asset)) costs.set(asset, pack3AssetBudget(asset, 0));
    const section = sections.get(key), cost = costs.get(asset);
    section.counts.set(asset, (section.counts.get(asset) ?? 0) + 1);
    section.raw += cost.raw;
    section.vertices += cost.vertices;
    section.bytes += cost.bytes;
  }
  return sections;
}

function sectionPeak(roof, [x, y, z], stopAt = Infinity) {
  const buckets = new Map();
  let peak = 0;
  for (const { at: [dx, dy, dz], vertices } of roof) {
    const chunkX = Math.floor((x + dx) / CHUNK_SIZE), chunkZ = Math.floor((z + dz) / CHUNK_SIZE);
    const key = [chunkX, runtimeSectionForY(y + dy), chunkZ].join(',');
    const total = (buckets.get(key) ?? 0) + vertices;
    if (total > stopAt) return total;
    buckets.set(key, total);
    peak = Math.max(peak, total);
  }
  return peak;
}

export function chooseNorthRoofOrigin(placements, preferred) {
  const roof = roofCosts(placements);
  if (roof.length > PACK3_RUNTIME_LIMIT) return { roofCells: roof.length, count: 0, failure: 'Pack 3 overlay placement limit' };
  const limit = PACK3_RUNTIME_CHUNK_VERTEX_LIMIT;
  let count = 1;
  const preferredPeak = sectionPeak(roof, preferred, limit);
  if (preferredPeak <= limit) return { roofCells: roof.length, count, origin: preferred, peak: preferredPeak };
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      if (x === preferred[0] && y === preferred[1] && z === preferred[2]) continue;
      count++;
      const origin = [x, y, z], peak = sectionPeak(roof, origin, limit);
      if (peak <= limit) return { roofCells: roof.length, count, origin, peak };
    }
  }
  const indexed = placements.filter(cell => cell.asset.startsWith('pack3:')).map(({ at, asset, orientation }) => ({
    at, ...pack3AssetBudget(asset, orientation === 'none' ? 'north' : orientation),
  }));
  const vertexFits = measureNorthRoofCost(indexed.map(({ at, vertices }) => ({ at, vertices })), limit);
  const byteLimit = limit * 9 * Float32Array.BYTES_PER_ELEMENT;
  const byteFits = measureNorthRoofCost(indexed.map(({ at, bytes }) => ({ at, vertices: bytes })), byteLimit);
  const bytesAt = new Map(byteFits.viable.map(({ x, y, z, peak }) => [`${x},${y},${z}`, peak]));
  const first = vertexFits.viable.find(({ x, y, z }) => bytesAt.has(`${x},${y},${z}`));
  if (first) {
    const origin = [first.x, first.y, first.z];
    return { roofCells: roof.length, count, origin, peak: first.peak, indexedBytes: bytesAt.get(origin.join(',')) };
  }
  return { roofCells: roof.length, count, failure: 'Pack 3 section limit across bounded roof alignments' };
}

// Every horizontal alignment repeats after one chunk. Keep the runtime's own
// section and vertex arithmetic while inspecting the authored north-facing pose.
export function measureNorthRoofBudget(placements) {
  return measureNorthRoofCost(roofCosts(placements), PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
}

export function measureNorthRoofCost(roof, limit) {
  const viable = [];
  let smallestPeak = Infinity;
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      const peak = sectionPeak(roof, [x, y, z]);
      smallestPeak = Math.min(smallestPeak, peak);
      if (peak <= limit) viable.push({ x, y, z, peak });
    }
  }
  return { roofCells: roof.length, vertexLimit: limit, smallestPeak, minFoundationY, maxFoundationY,
    poseCount: (maxFoundationY - minFoundationY + 1) * CHUNK_SIZE ** 2, viable };
}
