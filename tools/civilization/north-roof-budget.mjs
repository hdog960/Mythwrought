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

// Each chunk is a rectangle in the original roof's local coordinates. A
// summed-area table can count its exact cost without visiting every roof cell.
function roofSectionWindows(roof, heights) {
  const minX = Math.min(...roof.map(({ at }) => at[0])), maxX = Math.max(...roof.map(({ at }) => at[0]));
  const minZ = Math.min(...roof.map(({ at }) => at[2])), maxZ = Math.max(...roof.map(({ at }) => at[2]));
  const width = maxX - minX + 1, depth = maxZ - minZ + 1, stride = width + 1;
  const sectionCount = new Set(heights.values()).size;
  if (!Number.isSafeInteger(width * depth) || stride * (depth + 1) * sectionCount > 256 * 1024) return null;

  const sections = new Map();
  for (const { at: [x, y, z], vertices } of roof) {
    const section = heights.get(y);
    if (!sections.has(section)) sections.set(section, new Float64Array(stride * (depth + 1)));
    sections.get(section)[(z - minZ + 1) * stride + x - minX + 1] += vertices;
  }
  for (const sums of sections.values()) {
    for (let z = 1; z <= depth; z++) {
      let row = 0;
      for (let x = 1; x <= width; x++) {
        const index = z * stride + x;
        row += sums[index];
        sums[index] = row + sums[index - stride];
      }
    }
  }
  return (x, z, stopAt) => {
    let peak = 0;
    const firstX = Math.floor((minX + x) / CHUNK_SIZE) * CHUNK_SIZE - minX - x;
    const firstZ = Math.floor((minZ + z) / CHUNK_SIZE) * CHUNK_SIZE - minZ - z;
    for (const sums of sections.values()) {
      for (let front = firstZ; front < depth; front += CHUNK_SIZE) {
        const top = Math.max(front, 0) * stride, bottom = Math.min(front + CHUNK_SIZE, depth) * stride;
        for (let left = firstX; left < width; left += CHUNK_SIZE) {
          const west = Math.max(left, 0), east = Math.min(left + CHUNK_SIZE, width);
          const cost = sums[bottom + east] - sums[bottom + west] - sums[top + east] + sums[top + west];
          if (cost > stopAt) return cost;
          if (cost > peak) peak = cost;
        }
      }
    }
    return peak;
  };
}

function roofPeakByHeight(roof, heights) {
  if (!roof.length) return () => 0;
  const signatures = new Map();
  const windows = heights.map(level => {
    const signature = [...level.values()].join(',');
    if (!signatures.has(signature)) signatures.set(signature, roofSectionWindows(roof, level));
    return signatures.get(signature);
  });
  return (x, y, z, stopAt) => {
    const level = y - minFoundationY, window = windows[level];
    return window ? window(x, z, stopAt) : sectionPeak(roof, [x, y, z], stopAt, heights[level]);
  };
}

function contactRoofBudget(surfaces) {
  const tiles = surfaces.map(({ at, asset, orientation }) => ({ at, asset, yaw: orientation === 'none' ? 'north' : orientation }));
  const contacts = touchingRoofUnderlays(tiles, pack3HasFullRoofUnderlay);
  const surfaceCosts = new Map();
  const rows = tiles.map(tile => {
    const mask = contacts.get(tile) ?? 0;
    const material = tile.asset + ':' + tile.yaw;
    if (!surfaceCosts.has(material)) surfaceCosts.set(material, []);
    const costs = surfaceCosts.get(material);
    for (let subset = mask; ; subset = (subset - 1) & mask) {
      costs[subset] ??= pack3CompactAssetBudget(tile.asset, tile.yaw, false, subset);
      if (subset === 0) break;
    }
    return { at: tile.at, mask, costs };
  });
  const minX = Math.min(...rows.map(({ at }) => at[0]));
  const minZ = Math.min(...rows.map(({ at }) => at[2]));
  const maxX = Math.max(...rows.map(({ at }) => at[0]));
  const maxZ = Math.max(...rows.map(({ at }) => at[2]));
  const width = Math.ceil((maxX - minX + 1) / CHUNK_SIZE) + 1;
  const depth = Math.ceil((maxZ - minZ + 1) / CHUNK_SIZE) + 1;
  const floors = new Set(rows.map(({ at }) => at[1])).size;
  if (width * depth * floors > 8192) return null;
  const totals = Array.from({ length: 3 }, () => new Uint32Array(width * depth * floors));
  return (x, z, heights, vertexLimit, byteLimit) => {
    for (const totalsBySection of totals) totalsBySection.fill(0);
    const vertical = new Map();
    const firstX = Math.floor((x + minX) / CHUNK_SIZE), firstZ = Math.floor((z + minZ) / CHUNK_SIZE);
    let peak = 0, indexedBytes = 0, raw = 0;
    for (const { at: [dx, dy, dz], mask, costs } of rows) {
      const wx = x + dx, wz = z + dz;
      const cx = Math.floor(wx / CHUNK_SIZE), cz = Math.floor(wz / CHUNK_SIZE);
      const localX = wx - cx * CHUNK_SIZE, localZ = wz - cz * CHUNK_SIZE;
      const section = heights.get(dy);
      if (!vertical.has(section)) vertical.set(section, vertical.size);
      const index = (vertical.get(section) * depth + cz - firstZ) * width + cx - firstX;
      // A contact across the chunk boundary is not part of these exact section meshes.
      const crossing = Number(localX === 0) + 2 * Number(localX === CHUNK_SIZE - 1) +
        4 * Number(localZ === 0) + 8 * Number(localZ === CHUNK_SIZE - 1);
      const cost = costs[mask & ~crossing];
      if ((totals[0][index] += cost.raw) > PACK3_RUNTIME_INDEX_INPUT_LIMIT ||
          (totals[1][index] += cost.vertices) > vertexLimit || (totals[2][index] += cost.bytes) > byteLimit) return null;
      raw = Math.max(raw, totals[0][index]);
      peak = Math.max(peak, totals[1][index]);
      indexedBytes = Math.max(indexedBytes, totals[2][index]);
    }
    return { peak, indexedBytes, raw };
  };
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
  const rawPeak = roofPeakByHeight(roof, heights);
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      if (x === preferred[0] && y === preferred[1] && z === preferred[2]) continue;
      count++;
      const origin = [x, y, z], peak = rawPeak(x, y, z, limit);
      if (peak <= limit && accepted(origin)) return { roofCells: roof.length, count, origin, peak };
    }
  }
  const indexed = placements.filter(cell => cell.asset.startsWith('pack3:')).map(({ at, asset, orientation }) => ({
    at, ...pack3AssetBudget(asset, orientation === 'none' ? 'north' : orientation),
  }));
  const byteLimit = limit * 9 * Float32Array.BYTES_PER_ELEMENT;
  const indexedPeak = roofPeakByHeight(indexed, heights);
  const indexedBytesAt = roofPeakByHeight(indexed.map(({ at, bytes }) => ({ at, vertices: bytes })), heights);
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      const origin = [x, y, z];
      const peak = indexedPeak(x, y, z, limit);
      if (peak > limit) continue;
      const indexedBytes = indexedBytesAt(x, y, z, byteLimit);
      if (indexedBytes <= byteLimit && accepted(origin)) return { roofCells: roof.length, count, origin, peak, indexedBytes };
    }
  }
  const compact = placements.filter(cell => cell.asset.startsWith('pack3:')).map(({ at, asset, orientation }) => ({
    at, ...pack3CompactAssetBudget(asset, orientation === 'none' ? 'north' : orientation),
  }));
  const compactPeak = roofPeakByHeight(compact, heights);
  const compactBytesAt = roofPeakByHeight(compact.map(({ at, bytes }) => ({ at, vertices: bytes })), heights);
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      const origin = [x, y, z];
      const raw = rawPeak(x, y, z, PACK3_RUNTIME_INDEX_INPUT_LIMIT);
      if (raw > PACK3_RUNTIME_INDEX_INPUT_LIMIT) continue;
      const peak = compactPeak(x, y, z, limit);
      if (peak > limit) continue;
      const indexedBytes = compactBytesAt(x, y, z, byteLimit);
      if (indexedBytes <= byteLimit && accepted(origin)) return { roofCells: roof.length, count, origin, peak, indexedBytes, raw, compact: true };
    }
  }
  // A section can omit the invisible sides between full underlays in that same section.
  const surfaces = placements.filter(cell => cell.asset.startsWith('pack3:'));
  const contactBudget = surfaces.length ? contactRoofBudget(surfaces) : null;
  const candidates = new Map();
  const localHeights = [...new Set(surfaces.map(({ at }) => at[1]))];
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    const signature = localHeights.map(height => heights[y - minFoundationY].get(height)).join(',');
    if (!candidates.has(signature)) candidates.set(signature, []);
    candidates.get(signature).push(y);
  }
  for (const levels of candidates.values()) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      let measured;
      if (contactBudget) measured = contactBudget(x, z, heights[levels[0] - minFoundationY], limit, byteLimit);
      else {
        const sections = [...measureNorthRoofSections(surfaces, [x, levels[0], z], { compact: true, contacts: true }).values()];
        if (sections.some(({ raw, vertices, bytes }) => raw > PACK3_RUNTIME_INDEX_INPUT_LIMIT || vertices > limit || bytes > byteLimit)) continue;
        measured = { peak: Math.max(...sections.map(row => row.vertices)), indexedBytes: Math.max(...sections.map(row => row.bytes)),
          raw: Math.max(...sections.map(row => row.raw)) };
      }
      if (!measured) continue;
      const y = levels.find(level => accepted([x, level, z]));
      if (y !== undefined) return { roofCells: roof.length, count, origin: [x, y, z], ...measured, compact: true, contacts: true };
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
  const peakAt = roofPeakByHeight(roof, heights);
  for (let y = minFoundationY; y <= maxFoundationY; y++) {
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      const peak = peakAt(x, y, z, Infinity);
      smallestPeak = Math.min(smallestPeak, peak);
      if (peak <= limit) viable.push({ x, y, z, peak });
    }
  }
  return { roofCells: roof.length, vertexLimit: limit, smallestPeak, minFoundationY, maxFoundationY,
    poseCount: (maxFoundationY - minFoundationY + 1) * CHUNK_SIZE ** 2, viable };
}
