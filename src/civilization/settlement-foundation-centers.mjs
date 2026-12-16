import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { readSettlementBearingColumn, settlementBiomeAt } from './site-discovery.mjs';

const bearingFootprintOrigins = new WeakMap();
const bearingCenterOrders = new WeakMap();
const maxRememberedBearingFootprints = 16;
const maxRememberedCenterOrderBytes = 2 * 1024 * 1024;
const foundationPageWidth = 16;
const maxRememberedFoundationPages = 1024;
const foundationDecisions = [undefined, 'plot-surface', 'foundation-depth', 'surface-rise', 'foundation-budget'];

// Screen every origin in the bounded window using the same complete clearance
// rectangle that the plot owner reads. The owner still decides every placement.
export function scanFoundationBearingWindow(world, site, contract, [minX, minZ, maxX, maxZ], {
  turns = 0, isReserved = () => false,
} = {}) {
  const [width, , depth] = contract.dimensions;
  const margin = contract.setbacks;
  const reachX = (turns % 2 ? depth : width) + 2 * margin;
  const reachZ = (turns % 2 ? width : depth) + 2 * margin;
  const columns = maxX - minX + reachX, rows = maxZ - minZ + reachZ;
  const stride = columns + 1;
  const failures = ['reserved', 'differentBiome', 'water', 'noNaturalBearing'];
  if (![minX, minZ, maxX, maxZ].every(Number.isSafeInteger) || minX > maxX || minZ > maxZ ||
      !Number.isSafeInteger(columns * rows) || !contract.orientations.includes(turns))
    throw Error('Invalid original bearing survey window');
  const sums = failures.map(() => new Uint32Array(stride * (rows + 1)));
  for (let z = 0; z < rows; z++) for (let x = 0; x < columns; x++) {
    const wx = minX - margin + x, wz = minZ - margin + z;
    let refusal;
    if (isReserved(wx, wz)) refusal = 'reserved';
    else if (settlementBiomeAt(wx, wz, world.seed) !== site.biome) refusal = 'differentBiome';
    else {
      const bearing = readSettlementBearingColumn(world, wx, wz);
      if (!bearing || bearing.water) refusal = bearing?.water ? 'water' : 'noNaturalBearing';
    }
    const at = (z + 1) * stride + x + 1;
    sums.forEach((sum, index) => {
      sum[at] = sum[at - 1] + sum[at - stride] - sum[at - stride - 1] + Number(failures[index] === refusal);
    });
  }
  const eligible = [];
  const refused = Object.fromEntries(failures.map(reason => [reason, 0]));
  for (let z = minZ; z <= maxZ; z++) for (let x = minX; x <= maxX; x++) {
    const at = (z - minZ) * stride + x - minX;
    const right = at + reachX, bottom = at + reachZ * stride;
    let clear = true;
    sums.forEach((sum, index) => {
      if (sum[bottom + reachX] - sum[bottom] - sum[right] + sum[at] > 0) {
        refused[failures[index]]++;
        clear = false;
      }
    });
    if (clear) eligible.push([x, z]);
  }
  return { attempted: (maxX - minX + 1) * (maxZ - minZ + 1), examinedColumns: columns * rows, eligible, refused };
}

/** Index natural bearing for repeated original footprints on one unchanged site. */
export function* scanVillageBearingTerrain(world, site, readBearing, isCurrent, reach = 192) {
  const [cx, , cz] = site.center;
  const size = reach * 2 + 1, stride = size + 1;
  const top = new Int16Array(size * size);
  const missing = new Uint32Array(stride * stride);
  const startX = cx - reach, startZ = cz - reach;
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const px = startX + x, pz = startZ + z;
      const bearing = settlementBiomeAt(px, pz, world.seed) === site.biome ? readBearing(px, pz) : null;
      const accepted = bearing && !bearing.water;
      const at = (z + 1) * stride + x + 1;
      missing[at] = missing[at - 1] + missing[at - stride] - missing[at - stride - 1] + Number(!accepted);
      if (accepted) top[z * size + x] = bearing.topY;
    }
    yield 'village-bearing-row';
    if (!isCurrent()) return null;
  }
  return { top, missing, size, stride, startX, startZ };
}

/** Reuse the last complete natural-bearing index across same-site draft retries. */
export function createSettlementBearingTerrainReader(world, openBearing) {
  const revision = createMobSourceRevision(world);
  let previous;
  return function* readTerrain(site, isCurrent, reach) {
    if (!isCurrent()) return null;
    const stamp = revision();
    const key = [site.id, site.biome, ...site.center, reach].join(':');
    if (previous?.stamp === stamp && previous.key === key) return previous.terrain;
    previous = undefined;
    const readBearing = openBearing();
    const terrain = yield* scanVillageBearingTerrain(world, site,
      (x, z) => readBearing(world, x, z, site.biome), isCurrent, reach);
    if (!terrain || revision() !== stamp || !isCurrent()) return null;
    previous = { stamp, key, terrain };
    return terrain;
  };
}

/** Reject only poses the unchanged bearing index can prove impossible. */
export function screenIndexedFoundation(terrain, contract, x, z, turns, maxFootingFills = 0) {
  const { top, missing, size, stride, startX, startZ } = terrain;
  const [width, , depth] = contract.dimensions;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  const margin = contract.setbacks;
  const left = x - margin - startX, front = z - margin - startZ;
  const right = left + w + 2 * margin, back = front + d + 2 * margin;
  if (left < 0 || front < 0 || right > size || back > size) return;
  if (missing[back * stride + right] - missing[back * stride + left] -
      missing[front * stride + right] + missing[front * stride + left] !== 0) return 'plot-surface';

  // Each sampled height is a lower bound for the no-cut base elevation.
  // Check the actual rotated Builder contacts against that bound.
  const rear = (back - 1) * size, near = front * size;
  const lowerBound = Math.max(top[near + left], top[near + right - 1], top[rear + left], top[rear + right - 1],
    top[(z - startZ + Math.floor(d / 2)) * size + x - startX + Math.floor(w / 2)]);
  const allowableFillDepth = Number(maxFootingFills > 0);
  let total = 0, minimum = Infinity, maximum = -Infinity, lowestContacts = 0;
  for (const [localX, localZ] of contract.foundations) {
    const [dx, dz] = orientFoundationContact(localX, localZ, width, depth, turns);
    const height = top[(z - startZ + dz) * size + x - startX + dx];
    const gap = Math.max(0, lowerBound - height);
    if (gap > contract.maxFoundationDepth + allowableFillDepth) return 'foundation-depth';
    if (height < minimum) {
      minimum = height;
      lowestContacts = 1;
    } else if (height === minimum) lowestContacts++;
    maximum = Math.max(maximum, height);
    if (maximum - minimum > contract.maxSurfaceRise + allowableFillDepth) return 'surface-rise';
    total += gap;
    if (total > contract.maxFoundationCells) return 'foundation-budget';
  }
  // The sampled peak only bounds the actual base from below. Refuse solely
  // when even that lower bound requires more one-cell fills than remain.
  if (maxFootingFills > 0 && lowestContacts > maxFootingFills &&
      minimum < Math.max(lowerBound - contract.maxFoundationDepth, maximum - contract.maxSurfaceRise))
    return 'footing-grade-budget';
}

/** Reuse static bearing decisions while reservations and roads change during a survey. */
export function createIndexedFoundationScreen(terrain) {
  const contractIndices = new WeakMap(), pages = new Map();
  let contracts = 0;
  const { startX, startZ, size } = terrain;
  const pagesAcross = Math.ceil(size / foundationPageWidth);
  const pagesPerContract = pagesAcross * pagesAcross;
  return (contract, x, z, turns) => {
    const dx = x - startX, dz = z - startZ;
    if (dx < 0 || dx >= size || dz < 0 || dz >= size) return;
    let index = contractIndices.get(contract);
    if (index === undefined) contractIndices.set(contract, index = contracts++);
    const key = index * pagesPerContract + Math.floor(dz / foundationPageWidth) * pagesAcross + Math.floor(dx / foundationPageWidth);
    const local = ((dz % foundationPageWidth) * foundationPageWidth + dx % foundationPageWidth) * 4 + turns;
    let page = pages.get(key);
    const decision = page?.[local];
    if (decision) return foundationDecisions[decision - 1];
    const refusal = screenIndexedFoundation(terrain, contract, x, z, turns);
    if (!page) {
      if (pages.size === maxRememberedFoundationPages) pages.delete(pages.keys().next().value);
      pages.set(key, page = new Uint8Array(foundationPageWidth * foundationPageWidth * 4));
    }
    page[local] = foundationDecisions.indexOf(refusal) + 1;
    return refusal;
  };
}

/** Index original footprints against static bearing before layout reservations are applied. */
function bearingOrigins(site, terrain, width, depth, setback, maxDistance) {
  const [cx, , cz] = site.center;
  const { missing, size, stride, startX, startZ } = terrain;
  const key = [cx, cz, width, depth, setback, maxDistance].join(',');
  let footprints = bearingFootprintOrigins.get(terrain);
  if (!footprints) bearingFootprintOrigins.set(terrain, footprints = new Map());
  const remembered = footprints.get(key);
  if (remembered) return remembered;

  const origins = new Uint32Array(Math.ceil(size * size / 32));
  const spanX = width + 2 * setback, spanZ = depth + 2 * setback;
  const middleX = Math.floor(width / 2) + setback, middleZ = Math.floor(depth / 2) + setback;
  for (let z = 0; z <= size - spanZ; z++) {
    const remaining = maxDistance - Math.abs(startZ + z + middleZ - cz);
    if (remaining < 0) continue;
    const first = Math.max(0, Math.ceil(cx - remaining - startX - middleX));
    const last = Math.min(size - spanX, Math.floor(cx + remaining - startX - middleX));
    for (let x = first; x <= last; x++) {
      const at = z * stride + x, right = at + spanX, bottom = at + spanZ * stride;
      if (missing[bottom + spanX] - missing[bottom] - missing[right] + missing[at] !== 0) continue;
      const offset = z * size + x;
      origins[offset >>> 5] |= 1 << (offset & 31);
    }
  }
  if (footprints.size === maxRememberedBearingFootprints) footprints.delete(footprints.keys().next().value);
  footprints.set(key, origins);
  return origins;
}

function orderBearingCenters(site, contract, terrain, competingFootprints, maxDistance) {
  const [width, , depth] = contract.dimensions;
  const [cx, , cz] = site.center, setback = contract.setbacks;
  const { top, size, startX, startZ } = terrain;
  const parities = new Set(contract.orientations.map(turns => turns % 2));
  const orderKey = [cx, cz, width, depth, setback, maxDistance, ...parities].join(',') + ':' + competingFootprints.join(';');
  let cache = bearingCenterOrders.get(terrain);
  if (!cache) bearingCenterOrders.set(terrain, cache = { orders: new Map(), bytes: 0 });
  const remembered = cache.orders.get(orderKey);
  if (remembered) return remembered;
  const collect = new Map();
  for (const parity of parities) {
    const [w, d] = parity ? [depth, width] : [width, depth];
    const spanX = w + 2 * setback, spanZ = d + 2 * setback;
    const middleX = Math.floor(w / 2) + setback, middleZ = Math.floor(d / 2) + setback;
    const possible = bearingOrigins(site, terrain, w, d, setback, maxDistance);
    for (let word = 0; word < possible.length; word++) {
      for (let remaining = possible[word]; remaining; remaining &= remaining - 1) {
        const offset = word * 32 + 31 - Math.clz32(remaining & -remaining);
        const x = offset % size, z = Math.floor(offset / size);
        const wx = startX + x + middleX, wz = startZ + z + middleZ;
        const distant = Math.abs(wx - cx) + Math.abs(wz - cz);
        const center = offset + middleZ * size + middleX;
        const h = [top[offset], top[offset + spanX - 1], top[offset + (spanZ - 1) * size],
          top[offset + (spanZ - 1) * size + spanX - 1], top[center]];
        const relief = Math.max(...h) - Math.min(...h);
        const minX = startX + x, minZ = startZ + z;
        const conflicts = competingFootprints.reduce((cost, [left, front, right, back, beds]) =>
          cost + (minX < right && minX + spanX > left && minZ < back && minZ + spanZ > front ? beds : 0), 0);
        const prior = collect.get(center);
        if (!prior || conflicts < prior.conflicts || conflicts === prior.conflicts && relief < prior.relief)
          collect.set(center, { center, distant, relief, conflicts });
      }
    }
  }
  const ranked = [...collect.values()].sort((a, b) => a.conflicts - b.conflicts || a.relief - b.relief || a.distant - b.distant);
  const offsets = Uint32Array.from(ranked, ({ center }) => center);
  if (offsets.byteLength <= maxRememberedCenterOrderBytes) {
    while (cache.orders.size && (cache.orders.size === 16 || cache.bytes + offsets.byteLength > maxRememberedCenterOrderBytes)) {
      const [oldKey, oldOffsets] = cache.orders.entries().next().value;
      cache.bytes -= oldOffsets.byteLength;
      cache.orders.delete(oldKey);
    }
    cache.orders.set(orderKey, offsets);
    cache.bytes += offsets.byteLength;
  }
  return offsets;
}

export function rankExactVillageFoundationCenters(site, contract, terrain, isReserved, competingFootprints = [], maxDistance = 240,
  preferVerifiedContacts = false, screenFoundation = (contract, x, z, turns) => screenIndexedFoundation(terrain, contract, x, z, turns),
  centerLimit = 16) {
  if (centerLimit <= 0) return [];
  const [width, , depth] = contract.dimensions;
  const { top, size, startX, startZ } = terrain;
  const ranked = orderBearingCenters(site, contract, terrain, competingFootprints, maxDistance);
  const centers = [];
  const append = (wx, wz, offset) => {
    if (centers.every(([x, , z]) => Math.abs(x - wx) + Math.abs(z - wz) >= 12)) centers.push([wx, top[offset] + 1, wz]);
  };
  if (preferVerifiedContacts) {
    // Coarse corner relief can hide a gully inside a City-sized foundation.
    // Give exact bearings a bounded first pass while preserving ordinary nearby alternatives.
    let examined = 0;
    const verifiedLimit = Math.min(12, centerLimit);
    for (const offset of ranked) {
      const wx = startX + offset % size, wz = startZ + Math.floor(offset / size);
      if (isReserved(wx, wz)) continue;
      if (contract.orientations.some(turn => {
        const [w, d] = turn % 2 ? [depth, width] : [width, depth];
        const left = wx - Math.floor(w / 2), front = wz - Math.floor(d / 2);
        return ![[left, front], [left + w - 1, front], [left, front + d - 1],
          [left + w - 1, front + d - 1]].some(([x, z]) => isReserved(x, z)) &&
          !screenFoundation(contract, left, front, turn);
      })) append(wx, wz, offset);
      if (centers.length === verifiedLimit || ++examined === 768) break;
    }
    if (centers.length >= centerLimit) return centers;
  }
  for (const offset of ranked) {
    const wx = startX + offset % size, wz = startZ + Math.floor(offset / size);
    if (isReserved(wx, wz)) continue;
    append(wx, wz, offset);
    if (centers.length === centerLimit) break;
  }
  return centers;
}

export function scarceVillageResidentialFootprints(site, terrain, entries, residentCapacity, maxDistance = 240) {
  const footprints = new Map();
  for (const entry of entries) {
    const contract = entry.placement;
    if (entry.category !== 'house' || !contract || contract.orientations.length !== 1) continue;
    const beds = residentCapacity(entry);
    if (beds < 2) continue;
    const centers = rankExactVillageFoundationCenters(site, contract, terrain, () => false, [], maxDistance);
    if (centers.length > 4) continue;
    const [width, , depth] = contract.dimensions;
    const [w, d] = contract.orientations[0] % 2 ? [depth, width] : [width, depth];
    const margin = contract.setbacks;
    for (const [x, , z] of centers) {
      const left = x - Math.floor(w / 2) - margin, front = z - Math.floor(d / 2) - margin;
      const bounds = [left, front, left + w + 2 * margin, front + d + 2 * margin];
      const key = bounds.join(',');
      const previous = footprints.get(key);
      if (!previous || beds > previous[4]) footprints.set(key, [...bounds, beds]);
    }
  }
  return [...footprints.values()];
}

function orientedContacts(contract, turns, foundations) {
  const [width, , depth] = contract.dimensions;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  return foundations.map(([x, z]) => {
    const [a, b] = orientFoundationContact(x, z, width, depth, turns);
    return [a - Math.floor(w / 2), b - Math.floor(d / 2)];
  });
}

export function orientFoundationContact(x, z, width, depth, turns) {
  if (turns === 0) return [x, z];
  if (turns === 1) return [depth - 1 - z, x];
  if (turns === 2) return [width - 1 - x, depth - 1 - z];
  return [z, width - 1 - x];
}

function extremalContacts(foundations) {
  return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) =>
    foundations.reduce((best, next) => a * next[0] + b * next[1] > a * best[0] + b * best[1] ? next : best));
}

function clearanceSamples(contract, turns) {
  const [width, , depth] = contract.dimensions;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  const samples = size => {
    const half = Math.floor(size / 2), setback = contract.setbacks;
    return [-half - setback, 0, size - half - 1 + setback];
  };
  return samples(w).flatMap(x => samples(d).map(z => [x, z]));
}

// Shortlist contact areas. The placement planner still reads every bearing and clearance cell.
export function rankFoundationCenters(...args) {
  const scan = scanRankedFoundationCenters(...args);
  let step = scan.next();
  while (!step.done) step = scan.next();
  return step.value;
}

export function* scanRankedFoundationCenters(world, site, contract, plotSamples = new Map(), {
  reach = site.radius * 5, isReserved = () => false, separation = 0, limit = 8, rankClearanceSurfaces = false,
  isCurrent = () => true,
} = {}) {
  const [cx, cy, cz] = site.center;
  const stride = 16;
  const ranked = [];
  const sample = (x, z) => {
    const key = x + ',' + z;
    if (!plotSamples.has(key)) {
      plotSamples.set(key, settlementBiomeAt(x, z, world.seed) === site.biome ? readSettlementBearingColumn(world, x, z) : null);
    }
    return plotSamples.get(key);
  };
  const extrema = extremalContacts(contract.foundations);
  const shapes = contract.orientations.map(turns => ({
    contacts: orientedContacts(contract, turns, extrema),
    clearance: rankClearanceSurfaces ? clearanceSamples(contract, turns) : [],
  }));
  for (let dz = -reach; dz <= reach; dz += stride) {
    for (let dx = -reach; dx <= reach; dx += stride) {
      const x = cx + dx, z = cz + dz;
      if (isReserved(x, z)) continue;
      const center = sample(x, z);
      if (!center || center.water) continue;
      let best;
      for (const { contacts, clearance } of shapes) {
        if (contacts.some(([a, b]) => isReserved(x + a, z + b))) continue;
        const bearing = [center, ...contacts.map(([a, b]) => sample(x + a, z + b))];
        if (!bearing.every(point => point && !point.water)) continue;
        const heights = bearing.map(point => point.topY);
        const relief = Math.max(...heights) - Math.min(...heights);
        const missing = clearance.filter(([a, b]) => {
          if (isReserved(x + a, z + b)) return true;
          const column = sample(x + a, z + b);
          return !column || column.water;
        }).length;
        if (!best || missing < best.missing || missing === best.missing && relief < best.relief) best = { missing, relief };
      }
      if (best && Number.isFinite(best.relief)) ranked.push({ center: [x, cy, z], ...best, distance: Math.abs(dx) + Math.abs(dz) });
    }
    yield 'village-foundation-row';
    if (!isCurrent()) return [];
  }
  const centers = [];
  for (const { center } of ranked.sort((a, b) => a.missing - b.missing || a.relief - b.relief || a.distance - b.distance)) {
    if (centers.every(([x, , z]) => Math.abs(x - center[0]) + Math.abs(z - center[2]) >= separation)) centers.push(center);
    if (centers.length === limit) break;
  }
  return centers;
}

export function* scanVillageFoundationPlot(world, site, entry, samples, isReserved, isCurrent, fallback = false) {
  const ranked = yield* scanRankedFoundationCenters(world, site, entry.placement, samples, {
    reach: 160, limit: 16, separation: 24, isReserved, isCurrent, rankClearanceSurfaces: true,
  });
  const hearth = entry.canonicalId.startsWith('r1:');
  return { centers: ranked.slice(fallback ? 8 : 0, fallback ? 16 : 8), radius: 16, stride: fallback ? 1 : 2,
    supportApproach: hearth, tradeApproach: !hearth, detourApproach: true };
}

// A level footing needs the same natural bearing height at every authored contact.
export function rankLevelFoundationCenters(site, contract, readBearing, {
  reach = 256, stride = 4, isReserved = () => false, separation = 24, limit = 8,
} = {}) {
  const [cx, , cz] = site.center;
  const ordered = [...new Set([...extremalContacts(contract.foundations), ...contract.foundations])];
  const shapes = contract.orientations.map(turns => orientedContacts(contract, turns, ordered));
  const columns = new Map(), found = [];
  const columnAt = (x, z) => {
    const key = x + ',' + z;
    if (!columns.has(key)) columns.set(key, isReserved(x, z) ? null : readBearing(x, z));
    return columns.get(key);
  };
  let tested = 0, eligible = 0;
  for (let dz = -reach; dz <= reach; dz += stride) for (let dx = -reach; dx <= reach; dx += stride) {
    const x = cx + dx, z = cz + dz;
    let height;
    for (const shape of shapes) {
      tested++;
      const [firstX, firstZ] = shape[0];
      const bearing = columnAt(x + firstX, z + firstZ);
      if (!bearing || bearing.water) continue;
      if (!shape.every(([offsetX, offsetZ]) => {
        const column = columnAt(x + offsetX, z + offsetZ);
        return column && !column.water && column.topY === bearing.topY;
      })) continue;
      eligible++;
      height ??= bearing.topY + 1;
    }
    if (height !== undefined) found.push({ center: [x, height, z], distance: Math.abs(dx) + Math.abs(dz) });
  }
  const centers = [];
  for (const { center } of found.sort((a, b) => a.distance - b.distance)) {
    if (centers.every(([x, , z]) => Math.abs(x - center[0]) + Math.abs(z - center[2]) >= separation)) centers.push(center);
    if (centers.length === limit) break;
  }
  return { centers, tested, eligible, columns: columns.size };
}
