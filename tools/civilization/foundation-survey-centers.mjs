import { readSettlementBearingColumn, settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';

function orientedContacts(contract, turns, foundations) {
  const [width, , depth] = contract.dimensions;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  return foundations.map(([x, z]) => {
    const [a, b] = [[x, z], [depth - 1 - z, x], [width - 1 - x, depth - 1 - z], [z, width - 1 - x]][turns];
    return [a - Math.floor(w / 2), b - Math.floor(d / 2)];
  });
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
export function rankFoundationCenters(world, site, contract, plotSamples = new Map(), {
  reach = site.radius * 5, isReserved = () => false, separation = 0, limit = 8, rankClearanceSurfaces = false,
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
  }
  const centers = [];
  for (const { center } of ranked.sort((a, b) => a.missing - b.missing || a.relief - b.relief || a.distance - b.distance)) {
    if (centers.every(([x, , z]) => Math.abs(x - center[0]) + Math.abs(z - center[2]) >= separation)) centers.push(center);
    if (centers.length === limit) break;
  }
  return centers;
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
