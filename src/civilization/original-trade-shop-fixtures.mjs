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

const inactiveTheaterRecords = Object.freeze({
  // Reviewed decorative ticket desk and puppet display, scope limited to the frozen original,
  // with their original purpose/anchors unchanged (no merchant capability).
  'r2:theater:desert:small:02': Object.freeze({
    version: '7836273aa46e977b6ffefd186c4d3457c74f05bfa3096e9fddb896a3296b260e',
    props: Object.freeze({
      '7,2,5': Object.freeze({ material: counter, role: 'tickets', variant: 'ledger-service' }),
      '23,2,5': Object.freeze({ material: display, role: 'puppet-billboard', variant: 'curio-arcade' })
    })
  }),
  'r2:theater:desert:medium:03': Object.freeze({
    version: 'b428634210d4cc9e9d094528f438f18323db08ddffd5c8763c04be6dbbd3e9c7',
    at: '5,2,6;11,2,6;38,2,6;6,2,15;32,2,15;5,2,35;42,2,35'
  }),
  'r2:theater:temperate:small:03': Object.freeze({
    version: '438125568319e889022acecac3751fa8a86ebd38cde81f571311b5a7bd30572e',
    at: '25,2,6;40,2,15;12,2,16;18,2,30;43,2,40;9,2,41;26,2,48'
  })
});
const inactiveTheaterReceipts = new WeakMap();
export async function prepareReviewedInactiveTheaterFixtures(blueprint, version) {
  const record = inactiveTheaterRecords[blueprint?.id];
  if (!record || version !== record.version || blueprint.category !== 'theater') return null;
  const serialized = JSON.stringify(blueprint);
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(serialized))),
    byte => byte.toString(16).padStart(2, '0')).join('');
  if (digest !== version || JSON.stringify(blueprint) !== serialized) return null;
  let choices;
  if (record.props) {
    const unresolved = blueprint.voxels.filter(cell => cell.material.startsWith('pack5:') && cell.physicalVariant === undefined);
    if (unresolved.length !== Object.keys(record.props).length) return null;
    for (const { x,y,z,material,role } of unresolved) {
      const declared = record.props[cellKey(x,y,z)];
      if (!declared || declared.material !== material || declared.role !== role) return null;
    }
    choices = readTradeShopFixtures(blueprint, cell => record.props[cellKey(cell.x,cell.y,cell.z)].variant,
      cell => Object.hasOwn(record.props,cellKey(cell.x,cell.y,cell.z)));
    if (!choices || choices.length !== unresolved.length) return null;
  } else {
    const at = new Set(record.at.split(';'));
    const props = blueprint.voxels.filter(cell => cell.material === counter);
    if (props.length !== at.size || props.some(cell => !at.delete(cellKey(cell.x,cell.y,cell.z)) ||
        cell.noGameplayPower !== true || cell.physicalVariant !== undefined) || at.size ||
        blueprint.voxels.some(cell => cell.material.startsWith('pack5:') && cell.material !== counter && !cell.physicalVariant)) return null;
    choices = readTradeShopFixtures(blueprint, () => 'ledger-service',
      cell => cell.material === counter && cell.noGameplayPower === true);
    if (!choices || choices.length !== props.length) return null;
  }
  inactiveTheaterReceipts.set(blueprint, { version, serialized, choices: structuredClone(choices) });
  return structuredClone(choices);
}
export function readPreparedInactiveTheaterFixtures(blueprint, version) {
  const receipt = inactiveTheaterReceipts.get(blueprint);
  return receipt && receipt.version === version && JSON.stringify(blueprint) === receipt.serialized ?
    structuredClone(receipt.choices) : null;
}
