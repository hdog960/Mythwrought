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

export function isOriginalSolidPack1Jamb(jamb, leaf, cells) {
  if (!jamb?.asset.startsWith('pack1:') || !['wall', 'partition'].includes(jamb.role)) return false;
  const [x, y, z] = leaf.at;
  const continuity = cells.get([x, y + 1, z].join(','));
  if (continuity?.asset !== jamb.asset || continuity.role !== jamb.role || continuity.orientation !== jamb.orientation ||
      continuity.numericId !== jamb.numericId || continuity.variant !== jamb.variant) return false;
  const { collisionBoxes, supportPolicy } = resolveManualFivePackAsset(jamb.asset, { numericId: jamb.numericId,
    orientation: jamb.orientation === 'none' ? 'north' : jamb.orientation, variant: jamb.variant });
  return supportPolicy === 'none' && collisionBoxes.length === 1 && collisionBoxes[0].join(',') === '0,0,0,1,1,1';
}
