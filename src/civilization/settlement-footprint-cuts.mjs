import { WORLD_MAX_Y } from '../depth.mjs';
import { BLOCK, worldKey } from '../voxel.mjs';
import { physicalCellY } from '../world-height.mjs';
import { inSettlementSiteRegion, maxSettlementTerrainCutDepth,
  previewSettlementEntranceCuts } from './settlement-entrance-cuts.mjs';
import { readSettlementPlotBearing, settlementBiomeAt } from './site-discovery.mjs';
import { inspectSettlementVegetation, inspectTerrainPreparationCell, settlementVegetationPair } from './terrain-preparation-protection.mjs';

export const maxSettlementFootprintCuts = 24;

/** Apply the authored rotated footprint, without the setback or approach. */
export function settlementFootprintBounds({ width, depth }, { origin: [x, , z], turns }) {
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  return { min: [x, z], max: [x + w, z + d] };
}

const inside = ({ min, max }, x, z) => x >= min[0] && x < max[0] && z >= min[1] && z < max[1];

/** Validate the recorded extent against the loaded original blueprint, not the survey alone. */
export function footprintCutsWithinPlan(plan, footprint, bounds, cuts, { vegetation = false } = {}) {
  const expected = settlementFootprintBounds(footprint, plan);
  if (JSON.stringify(bounds) !== JSON.stringify(expected) || !Array.isArray(cuts) ||
      !cuts.length || cuts.length > maxSettlementFootprintCuts) return false;
  const baseY = plan.origin[1], columns = new Map();
  const coordinates = row => Array.isArray(row?.at) && row.at.length === 3 && row.at.every(Number.isSafeInteger);
  if (vegetation) {
    if (cuts.length % 2) return false;
    for (let index = 0; index < cuts.length; index += 2) {
      const [stem, bloom] = [cuts[index], cuts[index + 1]];
      if (!coordinates(stem) || !coordinates(bloom) || !settlementVegetationPair(stem.material, bloom.material)) return false;
      const [x, y, z] = stem.at, column = x + ',' + z;
      if (!inside(expected, x, z) || columns.has(column) || !(y === baseY - 1 || y === baseY) ||
          bloom.at[0] !== x || bloom.at[1] !== y + 1 || bloom.at[2] !== z) return false;
      columns.set(column, true);
    }
    return true;
  }
  for (const row of cuts) {
    if (!coordinates(row)) return false;
    const [x, y, z] = row.at;
    if (!inside(expected, x, z) || y < baseY || y >= baseY + maxSettlementTerrainCutDepth) return false;
    const column = x + ',' + z;
    const next = columns.get(column) ?? baseY;
    if (y !== next) return false;
    columns.set(column, next + 1);
  }
  return true;
}
/** Read-only terrain projection for the original clearance and bearing readers. */
export function previewSettlementFootprintCuts(world, cuts) {
  const keys = new Set(cuts.map(({ at }) => worldKey(...at)));
  return { ...previewSettlementEntranceCuts(world, keys), seed: world.seed, base: world.base ?? world };
}

/** Recheck the complete shallow plant against the ordinary bearing owner. */
export function prepareSettlementVegetationColumn(world, site, x, z, protection) {
  if (site.biome !== 'mountain' || settlementBiomeAt(x, z, world.seed) !== site.biome ||
      !inSettlementSiteRegion(site, x, z)) return null;
  const base = world.base ?? world;
  const terrace = base.shatteredPeaksTerraceTopY?.(x, z);
  for (let y = Math.max(WORLD_MAX_Y, terrace ?? WORLD_MAX_Y); y >= 3; y--) {
    const bloom = world.get(x, y, z);
    if (bloom === BLOCK.AIR) continue;
    if (!settlementVegetationPair(world.get(x, y - 1, z), bloom)) return null;
    const observed = inspectSettlementVegetation(world, [x, y - 1, z], protection);
    if (!observed.ok) return null;
    const prepared = previewSettlementFootprintCuts(world, observed.cuts);
    const bearing = readSettlementPlotBearing(prepared, x, z, site.biome);
    return bearing?.topY === y - 2 ? { bearing, cuts: observed.cuts } : null;
  }
  return null;
}
/** Survey one bounded lower grade. The ordinary Builder still owns the fit. */
export function planSettlementFootprintCuts(world, site, contract, pose, {
  bearingAt = (x, z) => readSettlementPlotBearing(world, x, z, site.biome),
  reservedAt = null, knownEmptyOwners = [], maxCuts = maxSettlementFootprintCuts,
} = {}) {
  const fail = (reason, at) => ({ ok: false, reason, ...(at && { at }) });
  const { origin: [x, baseY, z], turns } = pose, { setbacks } = contract;
  if (![x, z].every(Number.isSafeInteger) || !physicalCellY(baseY) || !contract.orientations.includes(turns) ||
      !Number.isSafeInteger(maxCuts) || maxCuts < 1 || maxCuts > maxSettlementFootprintCuts) return fail('invalid-footprint-preparation');
  const [width, , depth] = contract.dimensions;
  const bounds = settlementFootprintBounds({ width, depth }, pose);
  const proposals = [];
  for (let pz = bounds.min[1] - setbacks; pz < bounds.max[1] + setbacks; pz++) {
    for (let px = bounds.min[0] - setbacks; px < bounds.max[0] + setbacks; px++) {
      const bearing = bearingAt(px, pz);
      if (!bearing || bearing.water || !Number.isSafeInteger(bearing.topY)) return fail('unverified-natural-bearing', [px, pz]);
      if (bearing.topY < baseY) continue;
      if (!inside(bounds, px, pz) || !inSettlementSiteRegion(site, px, pz)) return fail('footprint-cut-extent', [px, pz]);
      const depth = bearing.topY - baseY + 1;
      if (depth > maxSettlementTerrainCutDepth) return fail('footprint-cut-depth', [px, pz]);
      if (proposals.length + depth > maxCuts) return fail('footprint-cut-budget');
      for (let y = baseY; y <= bearing.topY; y++) proposals.push([px, y, pz]);
    }
  }
  if (!proposals.length) return fail('no-footprint-cut');
  const cuts = [];
  for (const at of proposals) {
    const checked = inspectTerrainPreparationCell(world, at, 'cut', { reservedAt, knownEmptyOwners });
    if (!checked.ok) return fail(checked.reason, checked.at);
    cuts.push({ at, material: checked.material });
  }
  const prepared = previewSettlementFootprintCuts(world, cuts);
  for (const { at: [px, py, pz] } of cuts) {
    if (py !== baseY) continue;
    if (readSettlementPlotBearing(prepared, px, pz, site.biome)?.topY !== baseY - 1)
      return fail('unverified-prepared-bearing', [px, py, pz]);
  }
  return { ok: true, cuts, bounds, prepared };
}
