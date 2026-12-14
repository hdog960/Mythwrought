import { meshPack3PhysicalAsset, pack3AssetBudget, pack3CompactAssetBudget, pack3HasFullRoofUnderlay, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
  PACK3_RUNTIME_INDEX_INPUT_LIMIT, PACK3_RUNTIME_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { touchingRoofUnderlays } from '../../src/builder-assets/pack3-roof-contact.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';

const minFoundationY = 4, maxFoundationY = 22;
const roofCosts = placements => placements.filter(cell => cell.asset.startsWith('pack3:')).map(cell => ({
    at: cell.at, vertices: meshPack3PhysicalAsset(cell.asset, cell.orientation === 'none' ? 'north' : cell.orientation).vertexCount,
}));

function northSectionHeights(roof) {
  const localHeights = [...new Set(roof.map(({ at }) => at[1]))];
  return Array.from({ length: maxFoundationY - minFoundationY + 1 }, (_, index) =>
    new Map(localHeights.map(height => [height, runtimeSectionForY(height + minFoundationY + index)])));
}

export function measureNorthRoofSections(placements, [x, y, z], { compact = false, contacts = false } = {}) {
  const sections = new Map();
  const groups = new Map();
  const costs = new Map();
  for (const { at: [dx, dy, dz], asset, orientation } of placements) {
    const key = [Math.floor((x + dx) / CHUNK_SIZE), runtimeSectionForY(y + dy), Math.floor((z + dz) / CHUNK_SIZE)].join(',');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ at: [dx, dy, dz], asset, yaw: orientation === 'none' ? 'north' : orientation });
  }
  for (const [key, group] of groups) {
    const section = { counts: new Map(), raw: 0, vertices: 0, bytes: 0 };
    const masks = contacts ? touchingRoofUnderlays(group, pack3HasFullRoofUnderlay) : null;
    for (const entry of group) {
      const { asset, yaw } = entry, mask = masks?.get(entry) ?? 0;
      const costKey = [asset, yaw, mask].join(',');
      if (!costs.has(costKey)) costs.set(costKey, (compact ? pack3CompactAssetBudget : pack3AssetBudget)(asset, yaw, false, mask));
      const cost = costs.get(costKey);
      section.counts.set(asset, (section.counts.get(asset) ?? 0) + 1);
      section.raw += cost.raw;
      section.vertices += cost.vertices;
      section.bytes += cost.bytes;
    }
    sections.set(key, section);
  }
  return sections;
}

function sectionPeak(roof, [x, y, z], stopAt = Infinity, heights) {
  const buckets = new Map();
  let peak = 0;
  for (const { at: [dx, dy, dz], vertices } of roof) {
    const chunkX = Math.floor((x + dx) / CHUNK_SIZE), chunkZ = Math.floor((z + dz) / CHUNK_SIZE);
    const section = heights ? heights.get(dy) : runtimeSectionForY(y + dy);
    const key = `${chunkX},${section},${chunkZ}`;
    const total = (buckets.get(key) ?? 0) + vertices;
    if (total > stopAt) return total;
    buckets.set(key, total);
    peak = Math.max(peak, total);
  }
  return peak;
}

export function chooseNorthRoofOrigin(placements, preferred, acceptOrigin = () => true) {
  const roof = roofCosts(placements);
  if (roof.length > PACK3_RUNTIME_LIMIT) return { roofCells: roof.length, count: 0, failure: 'Pack 3 overlay placement limit' };
  const limit = PACK3_RUNTIME_CHUNK_VERTEX_LIMIT;
  let rejectedByReceiver = false;
  const accepted = origin => {
    const fits = acceptOrigin(origin);
    if (!fits) rejectedByReceiver = true;
    return fits;
  };
  let count = 1;
  const preferredPeak = sectionPeak(roof, preferred, limit);
  if (preferredPeak <= limit && accepted(preferred)) return { roofCells: roof.length, count, origin: preferred, peak: preferredPeak };
  const heights = northSectionHeights(roof);
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      if (x === preferred[0] && y === preferred[1] && z === preferred[2]) continue;
      count++;
      const origin = [x, y, z], peak = sectionPeak(roof, origin, limit, heights[y - minFoundationY]);
      if (peak <= limit && accepted(origin)) return { roofCells: roof.length, count, origin, peak };
    }
  }
  const indexed = placements.filter(cell => cell.asset.startsWith('pack3:')).map(({ at, asset, orientation }) => ({
    at, ...pack3AssetBudget(asset, orientation === 'none' ? 'north' : orientation),
  }));
  const byteLimit = limit * 9 * Float32Array.BYTES_PER_ELEMENT;
  const byteCosts = indexed.map(({ at, bytes }) => ({ at, vertices: bytes }));
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    const sections = heights[y - minFoundationY];
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      const origin = [x, y, z];
      const peak = sectionPeak(indexed, origin, limit, sections);
      if (peak > limit) continue;
      const indexedBytes = sectionPeak(byteCosts, origin, byteLimit, sections);
      if (indexedBytes <= byteLimit && accepted(origin)) return { roofCells: roof.length, count, origin, peak, indexedBytes };
    }
  }
  const compact = placements.filter(cell => cell.asset.startsWith('pack3:')).map(({ at, asset, orientation }) => ({
    at, ...pack3CompactAssetBudget(asset, orientation === 'none' ? 'north' : orientation),
  }));
  const compactBytes = compact.map(({ at, bytes }) => ({ at, vertices: bytes }));
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    const sections = heights[y - minFoundationY];
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      const origin = [x, y, z];
      const raw = sectionPeak(roof, origin, PACK3_RUNTIME_INDEX_INPUT_LIMIT, sections);
      if (raw > PACK3_RUNTIME_INDEX_INPUT_LIMIT) continue;
      const peak = sectionPeak(compact, origin, limit, sections);
      if (peak > limit) continue;
      const indexedBytes = sectionPeak(compactBytes, origin, byteLimit, sections);
      if (indexedBytes <= byteLimit && accepted(origin)) return { roofCells: roof.length, count, origin, peak, indexedBytes, raw, compact: true };
    }
  }
  // A section can omit the invisible sides between full underlays in that same section.
  const surfaces = placements.filter(cell => cell.asset.startsWith('pack3:'));
  const candidates = new Map();
  const localHeights = [...new Set(surfaces.map(({ at }) => at[1]))];
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    const signature = localHeights.map(height => heights[y - minFoundationY].get(height)).join(',');
    if (!candidates.has(signature)) candidates.set(signature, []);
    candidates.get(signature).push(y);
  }
  for (const levels of candidates.values()) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      const origin = [x, levels[0], z];
      const sections = [...measureNorthRoofSections(surfaces, origin, { compact: true, contacts: true }).values()];
      if (sections.some(({ raw, vertices, bytes }) => raw > PACK3_RUNTIME_INDEX_INPUT_LIMIT || vertices > limit || bytes > byteLimit)) continue;
      const y = levels.find(level => accepted([x, level, z]));
      if (y !== undefined) return { roofCells: roof.length, count, origin: [x, y, z],
        peak: Math.max(...sections.map(row => row.vertices)), indexedBytes: Math.max(...sections.map(row => row.bytes)),
        raw: Math.max(...sections.map(row => row.raw)), compact: true, contacts: true };
    }
  }
  return { roofCells: roof.length, count, failure: rejectedByReceiver ? 'No joint Pack 3 and receiving section alignment' :
    'Pack 3 section limit across bounded roof alignments' };
}

// Every horizontal alignment repeats after one chunk. Keep the runtime's own
// section and vertex arithmetic while inspecting the authored north-facing pose.
export function measureNorthRoofBudget(placements) {
  return measureNorthRoofCost(roofCosts(placements), PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
}

export function measureNorthRoofCost(roof, limit) {
  const viable = [];
  let smallestPeak = Infinity;
  const heights = northSectionHeights(roof);
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      const peak = sectionPeak(roof, [x, y, z], Infinity, heights[y - minFoundationY]);
      smallestPeak = Math.min(smallestPeak, peak);
      if (peak <= limit) viable.push({ x, y, z, peak });
    }
  }
  return { roofCells: roof.length, vertexLimit: limit, smallestPeak, minFoundationY, maxFoundationY,
    poseCount: (maxFoundationY - minFoundationY + 1) * CHUNK_SIZE ** 2, viable };
}
