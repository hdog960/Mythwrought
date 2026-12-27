import { physicalCellY } from '../world-height.mjs';
import { BLOCK, worldKey } from '../voxel.mjs';
import { inSettlementSiteRegion } from './settlement-entrance-cuts.mjs';
import { readSettlementPlotBearing, settlementBiomeAt } from './site-discovery.mjs';
import { inspectTerrainPreparationCell } from './terrain-preparation-protection.mjs';

const maxSupportDepth = 4; // Existing stock graded Hearth approach depth.

export function validPrestigeApproachFill(rows, approach) {
  if (!Array.isArray(rows) || !rows.length || rows.length >= approach.length) return false;
  const columns = new Set();
  return Array.from(rows).every(row => {
    const { x, z, fromY, toYExclusive } = row ?? {};
    if (Object.keys(row ?? {}).length !== 4 ||
        ![x, z, fromY, toYExclusive].every(Number.isSafeInteger) ||
        !physicalCellY(fromY) || !physicalCellY(toYExclusive - 1) ||
        toYExclusive <= fromY || toYExclusive - fromY > maxSupportDepth ||
        !approach.slice(0, -1).some(([px, feet, pz]) => x === px && z === pz && toYExclusive === feet))
      return false;
    const column = x + ',' + z;
    if (columns.has(column)) return false;
    columns.add(column);
    return true;
  });
}

/** Read-only projection over the same stock cut view. Only exact, bearing-backed
 * stone columns on the authenticated approach can reach the materializer. */
export function projectPrestigeApproachFill({ world, view, site, approach, rows,
  reservedAt, knownEmptyOwners, cuts }) {
  const fail = (reason, at, protection) => ({ ok: false, reason, ...(at && { at }), ...(protection && { protection }) });
  if (!validPrestigeApproachFill(rows, approach)) return fail('invalid-approach-fill');
  const cells = new Set();
  for (const { x, z, fromY, toYExclusive } of rows) {
    const base = [x, fromY - 1, z];
    if (!inSettlementSiteRegion(site, x, z) || settlementBiomeAt(x, z, world.seed) !== site.biome)
      return fail('approach-fill-outside-site', base);
    const bearing = readSettlementPlotBearing(world, x, z, site.biome);
    if (!bearing || bearing.water || bearing.topY !== fromY - 1 || cuts.has(worldKey(...base)))
      return fail('unsupported-approach-fill', base);
    for (let y = fromY; y < toYExclusive; y++) {
      const at = [x, y, z], key = worldKey(...at);
      const observed = inspectTerrainPreparationCell(world, at, 'fill', { reservedAt, knownEmptyOwners });
      if (!observed.ok || cuts.has(key)) return fail('protected-approach-fill', at, observed.reason);
      cells.add(key);
    }
  }
  return { ok: true, view: { ...view,
    get: (x, y, z) => cells.has(worldKey(x, y, z)) ? BLOCK.STONE : view.get(x, y, z) } };
}

export function hasExactPrestigeApproachFill(world, rows) {
  return rows.every(({ x, z, fromY, toYExclusive }) => {
    for (let y = fromY; y < toYExclusive; y++)
      if (world.get(x, y, z) !== BLOCK.STONE || world.edits.get(worldKey(x, y, z)) !== BLOCK.STONE) return false;
    return true;
  });
}
