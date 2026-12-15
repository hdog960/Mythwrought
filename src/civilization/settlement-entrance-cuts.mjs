import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { settlementCellProtected, settlementRegionAt, settlementRegionContains } from './site-discovery.mjs';
import { inspectTerrainPreparationCell } from './terrain-preparation-protection.mjs';
import { SettlementLayoutRefusal } from './settlement-fit.mjs';

const maxDepth = 2;
export const maxSettlementEntranceCuts = 6;
const inSiteRegion = (site, x, z) => {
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
  if (!inSiteRegion(site, x, z) || depth < 1 || depth > maxDepth || depth > remaining) return null;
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

/** Apply exact expected source cells only to the existing detached placement draft. */
export function applySettlementEntranceCuts(world, site, candidates, protection) {
  const pending = new Map();
  for (const { plan, approaches, entranceCuts = [] } of candidates) {
    if (entranceCuts.length > maxSettlementEntranceCuts)
      throw new SettlementLayoutRefusal('Settlement entrance cut budget exceeded');
    for (const { at: [x, y, z], material } of entranceCuts) {
      const within = (axis, value) => value >= plan.bounds.min[axis] && value < plan.bounds.max[axis];
      const exit = approaches.some(lane => lane.slice(1, -1).some(([px, feet, pz]) =>
        x === px && z === pz && y >= feet && y < feet + maxDepth));
      const key = worldKey(x, y, z);
      const current = inspectTerrainPreparationCell(world, [x, y, z], 'cut', protection);
      if (!exit || !inSiteRegion(site, x, z) || (within(0, x) && within(2, z)) || pending.has(key) ||
          !current.ok || current.material !== material)
        throw new SettlementLayoutRefusal('Settlement entrance cut source or extent changed');
      pending.set(key, [x, y, z]);
    }
  }
  for (const [x, y, z] of pending.values()) {
    if (!world.set(x, y, z, BLOCK.AIR)) throw new SettlementLayoutRefusal('Settlement entrance cut was refused');
  }
}
