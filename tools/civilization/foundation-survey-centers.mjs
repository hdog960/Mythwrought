import { readSettlementBearingColumn, settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';

// Shortlist contact areas. The placement planner still reads every bearing and clearance cell.
export function rankFoundationCenters(world, site, contract, plotSamples = new Map()) {
  const [width, , depth] = contract.dimensions;
  const [cx, cy, cz] = site.center;
  const reach = site.radius * 5, stride = 16;
  const ranked = [];
  const sample = (x, z) => {
    const key = x + ',' + z;
    if (!plotSamples.has(key)) {
      plotSamples.set(key, settlementBiomeAt(x, z, world.seed) === site.biome ? readSettlementBearingColumn(world, x, z) : null);
    }
    return plotSamples.get(key);
  };
  const foundations = contract.foundations;
  const extrema = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) =>
    foundations.reduce((best, next) => a * next[0] + b * next[1] > a * best[0] + b * best[1] ? next : best));
  const shapes = contract.orientations.map(turns => {
    const [w, d] = turns % 2 ? [depth, width] : [width, depth];
    const contacts = extrema.map(([x, z]) => {
      const [a, b] = [[x, z], [depth - 1 - z, x], [width - 1 - x, depth - 1 - z], [z, width - 1 - x]][turns];
      return [a - Math.floor(w / 2), b - Math.floor(d / 2)];
    });
    return contacts;
  });
  for (let dz = -reach; dz <= reach; dz += stride) {
    for (let dx = -reach; dx <= reach; dx += stride) {
      const x = cx + dx, z = cz + dz;
      const center = sample(x, z);
      if (!center || center.water) continue;
      let relief = Infinity;
      for (const contacts of shapes) {
        const bearing = [center, ...contacts.map(([a, b]) => sample(x + a, z + b))];
        if (!bearing.every(point => point && !point.water)) continue;
        const heights = bearing.map(point => point.topY);
        relief = Math.min(relief, Math.max(...heights) - Math.min(...heights));
      }
      if (Number.isFinite(relief)) ranked.push({ center: [x, cy, z], relief, distance: Math.abs(dx) + Math.abs(dz) });
    }
  }
  return ranked.sort((a, b) => a.relief - b.relief || a.distance - b.distance).slice(0, 8).map(row => row.center);
}
