import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';

const legacySchema = 'mythwrought.building-pool.roadmap-1.v1';
const stableBays = new Set(['west-front', 'east-front', 'west-rear', 'east-rear']);
const isLegacyStable = blueprint => blueprint.schema === legacySchema &&
  blueprint.category === 'stable' && blueprint.architecturalIdentity?.plan === 'stable';

export function isOriginalOpenStableBay(blueprint, portal, leaves, cells) {
  if (!isLegacyStable(blueprint) || portal.opening !== 'open-stall-bay') return false;
  const [x, y, z] = portal.at;
  if (portal.from !== 'aisle' || !stableBays.has(portal.to) || portal.passable !== true || y !== 1 ||
      leaves.length || cells.has(portal.at.join(',')) || cells.has([x, y + 1, z].join(',')))
    throw Error('Invalid original open stable bay ' + blueprint.id + ' ' + portal.at.join(','));
  return true;
}

export function readOriginalStableDoorJamb(blueprint, portal, leaf, cells) {
  const [x, y, z] = leaf.at;
  const high = cells.get([x, 3, z].join(','));
  if (high || !isLegacyStable(blueprint) || portal.opening !== 'hinged-leaf' ||
      portal.from !== 'aisle' || portal.to !== 'tack-room' || portal.passable !== true || y !== 1 ||
      leaf.asset !== 'pack2:020' || leaf.doorState !== 'open-stowed') return high;
  const short = cells.get([x, 2, z].join(','));
  if (short?.role === 'partition' && short.asset === 'live:wood' && short.orientation === 'none' &&
      short.occupancy?.kind === 'full-cell' && short.occupancy.bounds?.join(',') === '0,0,0,1,1,1') return short;
  return undefined;
}

function sameMaterial(first, second) {
  return first?.asset === second.asset && first.orientation === second.orientation &&
    first.numericId === second.numericId && first.variant === second.variant;
}

export function isOriginalContinuousDoorJamb(blueprint, portal, jamb, leaf, cells) {
  const structural = cell => ['wall', 'partition'].includes(cell?.role);
  if (!structural(jamb)) return false;
  const isPack1 = jamb.asset.startsWith('pack1:');
  if (!isPack1 && jamb.asset !== 'pack2:014') return false;
  const [x, y, z] = leaf.at;
  const [px, py, pz] = portal.at, dx = x - px, dz = z - pz;
  const above = cells.get([x, y + 1, z].join(','));
  const sameCourse = cell => cell?.role === jamb.role && sameMaterial(cell, jamb);
  const vertical = sameCourse(above);
  const originalHouseDoor = blueprint.schema === legacySchema && blueprint.category === 'house' &&
    portal.passable === true && portal.opening === 'hinged-leaf' &&
    leaf.asset === 'pack2:020' && leaf.doorState === 'open-stowed' && py === y && Math.abs(dx) + Math.abs(dz) === 1;
  const adjacent = () => cells.get([x + dx, y, z + dz].join(','));
  const opposite = () => cells.get([px - dx, y, pz - dz].join(','));
  if (!isPack1) {
    // Peeled ash keeps its original orientation and non-full collision shape.
    const sameTimber = cell => structural(cell) && sameMaterial(cell, jamb);
    const adjacentUpper = cells.get([x + dx, jamb.at[1], z + dz].join(','));
    return originalHouseDoor && vertical && (sameTimber(adjacent()) || sameTimber(adjacentUpper)) && sameTimber(opposite());
  }
  if (!vertical) {
    if (!originalHouseDoor || portal.from !== 'outside' || above?.asset !== 'pack4:030' || above.role !== 'window' ||
        above.orientation !== jamb.orientation || !sameCourse(adjacent()) || !sameCourse(opposite())) return false;
  }
  const { collisionBoxes, supportPolicy } = resolveManualFivePackAsset(jamb.asset, { numericId: jamb.numericId,
    orientation: jamb.orientation === 'none' ? 'north' : jamb.orientation, variant: jamb.variant });
  return supportPolicy === 'none' && collisionBoxes.length === 1 && collisionBoxes[0].join(',') === '0,0,0,1,1,1';
}
