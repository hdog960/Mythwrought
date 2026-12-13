import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';
import { SettlementLayoutRefusal } from './settlement-fit.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';

// Exact receiving eligibility for the twelve published Builder market sources.
const versions = new Map([
  ['r2:market-square:mountain:large:01', 'fd4513bfbce80d2d160febc1b0c7296d7cb28ec2bb308a77f6aa829e9be6753c'],
  ['r2:market-square:mountain:large:02', 'f2f0ed821d77cca7493c87dda9cd898fc6fa4287072f8007e2a4b4380c7bb6c4'],
  ['r2:market-square:mountain:large:03', '357e2a661550d8bd6013fc6daaaee376756fca0f97cb3ea1443fd1af6d0ebbf9'],
  ['r2:market-square:mountain:large:04', 'b1aa6543d2de6a6cc77f97f51fb41e2f70a99e245031bd02772a9591ed8c602f'],
  ['r2:market-square:mountain:medium:01', 'e0cab7bbb2e597132777d6a1ff1d398503c0331f5156247aeab0d6c8a996b8e5'],
  ['r2:market-square:mountain:medium:02', '23d7546c5fd6ca891dcd9e74dcb60d97742098b8ba0924feac20839ebfb3f023'],
  ['r2:market-square:mountain:medium:03', 'cf2a8ab046b91b5bec96ab4e79cd0ce70c5fa868c5b5c9ac54e1998bcdc32984'],
  ['r2:market-square:mountain:medium:04', 'febcb197a27e9a54c8496b447e51bd09ae9d1cf631e0b16cec7b184f6e54c2e0'],
  ['r2:market-square:mountain:small:01', '596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a'],
  ['r2:market-square:mountain:small:02', '3fb5657f941f4237728f96d316316fcecd8dbc6b7e4e58d43c114cc2cbbed0b9'],
  ['r2:market-square:mountain:small:03', '8c8b325d66cc8b02089b3fbcd4b0b6120b86c7d7b7bbc50d6cda5914c1b676cb'],
  ['r2:market-square:mountain:small:04', '8c6dbfe4dfccb79c5905f8ca4203aa7c69ce92dd3ce039458764e20e6a1e548a'],
]);

const counter = 'pack5:086', display = 'pack5:087';
const facing = ['north', 'east', 'south', 'west'];
// The public counter fascia and display openings face local +Z at turn zero.
const aisleDirections = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const cellKey = (x, y, z) => [x, y, z].join(',');

export function isOriginalMountainMarket(canonicalId) {
  return versions.has(canonicalId);
}

export function readMountainMarketFixtures(blueprint, sourceVersion) {
  if (!sourceVersion || versions.get(blueprint?.id) !== sourceVersion || !Array.isArray(blueprint.voxels) ||
      !Array.isArray(blueprint.routeTargets) || !blueprint.routeTargets.length) return null;
  const cells = new Map(blueprint.voxels.map(cell => [cellKey(cell.x, cell.y, cell.z), cell]));
  const targets = blueprint.routeTargets.filter(({ x, z }) => Number.isSafeInteger(x) && Number.isSafeInteger(z));
  if (!targets.length || cells.size !== blueprint.voxels.length) return null;
  const choices = [];
  for (const fixture of blueprint.voxels.filter(({ material }) => material === counter || material === display)) {
    const { x, y, z, material, role, purpose, orientation, physicalVariant } = fixture;
    if (!cells.has(cellKey(x, y - 1, z))) return null;
    const variant = physicalVariant ?? (material === counter ? 'ledger-service' :
      /(?:ore-display|mined-crystals)/.test(role ?? purpose) ? 'curio-arcade' : 'stepped-market-tray');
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

export function prepareOriginalMountainMarket(blueprint, plan) {
  const choices = readMountainMarketFixtures(blueprint, plan.sourceVersion);
  if (!choices || blueprint.id !== plan.canonicalId) throw new SettlementLayoutRefusal('Original Mountain market fixture contract changed');
  const at = tradePlacementTransform(blueprint, plan);
  const fixtures = new Map(choices.map(({ at, ...choice }) => [cellKey(...at), choice]));
  const native = new Map((blueprint.nativeMaterialOverrides ?? []).map(({ at, asset }) => [cellKey(...at), asset]));
  const staticPlacements = blueprint.voxels.map(({ x, y, z, material, orientation, physicalVariant }) => {
    const key = cellKey(x, y, z), choice = fixtures.get(key);
    return { at: [x, y, z], asset: native.get(key) ?? material,
      orientation: choice?.orientation ?? orientation ?? 0, variant: choice?.variant ?? physicalVariant };
  });
  const doors = blueprint.openings.filter(opening => opening.type === 'entrance').map(({ x, y, z }) => {
    const entry = plan.entrances.find(entrance => entrance.road === true &&
      at([x, y, z]).every((value, axis) => value === entrance.at[axis]));
    const bearing = facing.indexOf(entry?.facing);
    if (bearing < 0) throw Error('Original Mountain market entrance differs from its plan');
    return { asset: 'pack2:020', yaw: (bearing - plan.turns + 4) % 4, cells: [[x, y, z], [x, y + 1, z]] };
  });
  if (!doors.length) throw Error('Original Mountain market entrance is missing');
  return { overlay: { staticPlacements, doors }, at };
}
