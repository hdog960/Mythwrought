import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { settlementCellProtected, settlementRegionAt, settlementRegionContains } from './site-discovery.mjs';
import { inspectTerrainPreparationCell } from './terrain-preparation-protection.mjs';

export const maxSettlementTerrainCutDepth = 2;
export const maxSettlementEntranceCuts = 6;
export const inSettlementSiteRegion = (site, x, z) => {
  const region = settlementRegionAt(site.center[0], site.center[2]);
  return Boolean(region && settlementRegionContains(region.regionX, region.regionZ, x, z));
};

export function previewSettlementEntranceCuts(world, cutKeys) {
  return {
    get: (x, y, z) => cutKeys.has(worldKey(x, y, z)) ? BLOCK.AIR : world.get(x, y, z),
    getPack2State: world.getPack2State?.bind(world),
    rotationAt: world.rotationAt?.bind(world),
    pack3Runtime: world.pack3Runtime,
    manual14Collision: world.manual14Collision?.bind(world),
    pack5Collision: world.pack5Collision?.bind(world),
    stagedNonblockCollision: world.stagedNonblockCollision?.bind(world),
  };
}

export function planSettlementEntranceCut(world, prepared, cutKeys, site, x, z, feet, naturalFeet, remaining) {
  const depth = naturalFeet - feet;
  if (!inSettlementSiteRegion(site, x, z) || depth < 1 || depth > maxSettlementTerrainCutDepth || depth > remaining) return null;
  const rows = [];
  for (let y = feet; y < naturalFeet; y++) {
    const at = [x, y, z];
    const observed = inspectTerrainPreparationCell(world, at, 'cut');
    if (!observed.ok) return null;
    rows.push({ at, material: observed.material });
  }
  const keys = rows.map(({ at }) => worldKey(...at));
  for (const key of keys) cutKeys.add(key);
  let clear = true;
  for (let y = feet; y < feet + 2; y++) {
    if (prepared.get(x, y, z) !== BLOCK.AIR || settlementCellProtected(world, x, y, z)) clear = false;
  }
  if (clear && !collides(prepared, x + .5, feet, z + .5) && collides(prepared, x + .5, feet - .025, z + .5)) return rows;
  for (const key of keys) cutKeys.delete(key);
  return null;
}

export function entranceCutWithinPlan(plan, approaches, [x, y, z]) {
  const within = (axis, value) => value >= plan.bounds.min[axis] && value < plan.bounds.max[axis];
  return !(within(0, x) && within(2, z)) && approaches.some(lane => lane.slice(1, -1).some(([px, feet, pz]) =>
    x === px && z === pz && y >= feet && y < feet + maxSettlementTerrainCutDepth));
}
