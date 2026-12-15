import { BLOCK, worldKey } from '../voxel.mjs';
import { physicalCellY } from '../world-height.mjs';
import { orientFoundationContact } from './settlement-foundation-centers.mjs';
import { readSettlementPlotBearing, settlementRegionAt, settlementRegionContains } from './site-discovery.mjs';
import { inspectTerrainPreparationCell } from './terrain-preparation-protection.mjs';

export const maxSettlementFootingFills = 6;

export function settlementFootingContacts(contract, { origin: [x, , z], turns }) {
  const [width, , depth] = contract.dimensions;
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z) || !contract.orientations.includes(turns))
    throw new TypeError('Invalid original footing pose');
  return contract.foundations.map(([localX, localZ]) => {
    const [dx, dz] = orientFoundationContact(localX, localZ, width, depth, turns);
    return [x + dx, z + dz];
  });
}

/** Read-only projected terrain. Each certified AIR cell becomes owner-fixed Stone. */
export function previewSettlementFootingFills(world, fills) {
  const cells = new Set(fills.map(({ at }) => worldKey(...at)));
  return Object.freeze({
    seed: world.seed,
    base: world.base ?? world,
    get: (x, y, z) => cells.has(worldKey(x, y, z)) ? BLOCK.STONE : world.get(x, y, z),
    getPack2State: world.getPack2State?.bind(world),
    rotationAt: world.rotationAt?.bind(world),
    pack3Runtime: world.pack3Runtime,
    manual14Layer: world.manual14Layer,
    pack5Layer: world.pack5Layer,
    manual14Collision: world.manual14Collision?.bind(world),
    pack5Collision: world.pack5Collision?.bind(world),
    stagedNonblockCollision: world.stagedNonblockCollision?.bind(world),
  });
}

/** Certify at most one original AIR cell beneath each exact authored contact. */
export function planBoundedFootingFill(world, site, contract, contacts, baseY, {
  maxGradeCells = maxSettlementFootingFills, reservedAt = null, knownEmptyOwners = [],
  bearingWorld = world, preparationCells = 0,
} = {}) {
  const fail = (reason, details = {}) => ({ ok: false, reason, ...details });
  if (!physicalCellY(baseY) || !Number.isSafeInteger(maxGradeCells) || maxGradeCells < 0 ||
      maxGradeCells > maxSettlementFootingFills || !Number.isSafeInteger(preparationCells) || preparationCells < 0 || !Array.isArray(contacts) ||
      ![contract?.maxFoundationDepth, contract?.maxFoundationCells, contract?.maxSurfaceRise].every(n => Number.isSafeInteger(n) && n >= 0) ||
      typeof site?.biome !== 'string' || reservedAt !== null && typeof reservedAt !== 'function' || !Array.isArray(knownEmptyOwners) ||
      contacts.length !== contract?.foundations?.length || !contacts.length ||
      !contacts.every(at => Array.isArray(at) && at.length === 2 && at.every(Number.isSafeInteger)) ||
      new Set(contacts.map(at => at.join(','))).size !== contacts.length)
    return fail('invalid-footing-preparation');
  const region = Array.isArray(site?.center) && settlementRegionAt(site.center[0], site.center[2]);
  if (!region || contacts.some(([x, z]) => !settlementRegionContains(region.regionX, region.regionZ, x, z)))
    return fail('footing-region');

  const columns = contacts.map(([x, z]) => ({ x, z, bearing: readSettlementPlotBearing(bearingWorld, x, z, site.biome) }));
  const missing = columns.find(({ bearing }) => !bearing || bearing.water || !Number.isSafeInteger(bearing.topY));
  if (missing) return fail('unverified-natural-bearing', { at: [missing.x, missing.z] });
  const naturalMax = Math.max(...columns.map(({ bearing }) => bearing.topY));
  if (naturalMax >= baseY) return fail('cut-required');
  const totalFoundationCells = columns.reduce((sum, { bearing }) => sum + baseY - bearing.topY - 1, 0);
  if (totalFoundationCells + preparationCells > contract.maxFoundationCells)
    return fail('foundation-budget', { totalFoundationCells });

  const target = Math.max(baseY - 1 - contract.maxFoundationDepth, naturalMax - contract.maxSurfaceRise);
  const fills = [];
  for (const { x, z, bearing: { topY } } of columns) {
    if (topY >= target) continue;
    const at = [x, topY + 1, z];
    if (target - topY > 1) return fail('grade-depth', { at });
    if (target >= baseY - 1) return fail('no-remaining-footing', { at });
    if (fills.length === maxGradeCells) return fail('grade-budget');
    const observed = inspectTerrainPreparationCell(world, at, 'fill', { reservedAt, knownEmptyOwners });
    if (!observed.ok) return fail(observed.reason, { at: observed.at });
    fills.push({ at, material: observed.material });
  }

  if (fills.length) {
    const prepared = previewSettlementFootingFills(bearingWorld, fills);
    for (const { at: [x, y, z] } of fills) {
      if (readSettlementPlotBearing(prepared, x, z, site.biome)?.topY !== y)
        return fail('unverified-prepared-bearing', { at: [x, y, z] });
    }
  }
  return { ok: true, fills, totalFoundationCells, remainingFoundationCells: totalFoundationCells - fills.length,
    naturalMin: Math.min(...columns.map(({ bearing }) => bearing.topY)), naturalMax };
}
