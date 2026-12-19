import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { physicalCellY } from '../world-height.mjs';
import { inSettlementSiteRegion } from './settlement-entrance-cuts.mjs';
import { readSettlementPlotBearing } from './site-discovery.mjs';
import { inspectTerrainPreparationCell } from './terrain-preparation-protection.mjs';
import { projectPrestigeApproachFill } from './prestige-approach-fill.mjs';

/** No caller fill is accepted here. Try only the missing first exterior
 * tread, using dry untouched support immediately underneath. The receiver
 * independently checks authored heading, protected projection and grounded road. */
export function derivePrestigeFirstExteriorFooting({ world, view, site, approach, road, inFootprint,
  reservedAt, knownEmptyOwners, cuts }) {
  if (!Array.isArray(approach) || approach.length < 3 || !Array.isArray(road?.route) ||
      !Array.isArray(road.cells) || typeof inFootprint !== 'function' || !(cuts instanceof Map)) return null;
  const [x, feet, z] = approach[0];
  const put = [x, feet - 1, z], support = [x, feet - 2, z];
  if (![x, feet, z].every(Number.isSafeInteger) || !physicalCellY(put[1]) || !physicalCellY(support[1]) ||
      inFootprint(x, z) || !inSettlementSiteRegion(site, x, z) ||
      road.route.some(([a, , b]) => a === x && b === z) ||
      road.cells.some(({ at: [a, , b] }) => a === x && b === z) ||
      cuts.has(worldKey(...put)) || cuts.has(worldKey(...support)) ||
      world.get(...put) !== BLOCK.AIR || view.get(...put) !== BLOCK.AIR) return null;
  const source = readSettlementPlotBearing(world, x, z, site.biome);
  if (!source || source.water || source.topY !== support[1] || source.id !== world.get(...support)) return null;
  // Read the support with the exact natural-cut eligibility predicate, never perform the cut. This
  // rejects edited, authored, reserved, cave-adjacent, unknown-owner and non-solid source before fill.
  const bearing = inspectTerrainPreparationCell(world, support, 'cut', { reservedAt, knownEmptyOwners });
  if (!bearing.ok || view.get(...support) !== bearing.material ||
      !collides(view, x + .5, feet - 1 - .002, z + .5) || collides(view, x + .5, feet, z + .5)) return null;
  const rows = [{ x, z, fromY: put[1], toYExclusive: feet }];
  const projection = projectPrestigeApproachFill({ world, view, site, approach, rows, reservedAt, knownEmptyOwners, cuts });
  return projection.ok ? { rows, view: projection.view } : null;
}
