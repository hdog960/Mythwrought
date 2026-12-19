import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';

const counter = 'pack5:086', display = 'pack5:087';
// The public counter fascia and display openings face local +Z at turn zero.
const aisleDirections = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const cellKey = (x, y, z) => [x, y, z].join(',');

export function readTradeShopFixtures(blueprint, chooseVariant, accepts = () => true) {
  if (!Array.isArray(blueprint.voxels) || !Array.isArray(blueprint.routeTargets) || !blueprint.routeTargets.length) return null;
  const cells = new Map(blueprint.voxels.map(cell => [cellKey(cell.x, cell.y, cell.z), cell]));
  const targets = blueprint.routeTargets.filter(({ x, z }) => Number.isSafeInteger(x) && Number.isSafeInteger(z));
  if (!targets.length || cells.size !== blueprint.voxels.length) return null;
  const choices = [];
  for (const fixture of blueprint.voxels.filter(cell => (cell.material === counter || cell.material === display) && accepts(cell))) {
    const { x, y, z, material, role, purpose, orientation, physicalVariant } = fixture;
    if (!cells.has(cellKey(x, y - 1, z))) return null;
    const variant = physicalVariant ?? chooseVariant(fixture);
    if (!variant) return null;
    const options = aisleDirections.flatMap(([dx, dz], orientation) => {
      const a = x + dx, b = z + dz;
      if (!cells.has(cellKey(a, y - 1, b)) || cells.has(cellKey(a, y, b)) || cells.has(cellKey(a, y + 1, b))) return [];
      const closest = targets.reduce((best, target) => Math.hypot(target.x - a, target.z - b) <
        Math.hypot(best.x - a, best.z - b) ? target : best);
      return [{ orientation, aisle: [a, y, b], closest, distance: Math.hypot(closest.x - a, closest.z - b) }];
    });
    const chosen = orientation === undefined ? options.sort((a, b) => a.distance - b.distance)[0] :
      options.find(option => option.orientation === orientation);
    if (!chosen) return null;
    const shape = resolveManualFivePackAsset(material, { orientation: chosen.orientation, variant });
    if (shape.sourcePack !== 5) return null;
    choices.push({ at: [x, y, z], asset: material, variant, orientation: chosen.orientation,
      aisle: chosen.aisle, target: chosen.closest, authoredUse: role ?? purpose });
  }
  return choices.length ? choices : null;
}

export function readOriginalButcherFixtures(blueprint) {
  // Original butcher counters handle ordinary sales. Their stocked displays
  // use the same service desk and produce trays as the authenticated Redwash source.
  return readTradeShopFixtures(blueprint, ({ material }) => material === counter ? 'ledger-service' : 'stepped-market-tray',
    cell => cell.physicalVariant === undefined);
}

export function readOriginalMarketFixtures(blueprint, accepts) {
  return readTradeShopFixtures(blueprint, ({ material, role, purpose }) => material === counter ? 'ledger-service' :
    /(?:ore-display|mined-crystals)/.test(role ?? purpose) ? 'curio-arcade' : 'stepped-market-tray', accepts);
}
