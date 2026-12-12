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
