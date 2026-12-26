// The two original paired treasuries have the same five empty approach columns
// at each north door. Preserve both leaves and every interior closure.
const source = (biome, variant, sourceVersion, placementSha256, dimensions, firstX) => Object.freeze({
  canonicalId: 'r2:bank:' + biome + ':small:' + variant, sourceVersion, placementSha256, biome,
  contractDimensions: Object.freeze(dimensions),
  entrances: Object.freeze([firstX, firstX + 1].map(x => Object.freeze({
    at: Object.freeze([x, 2, 5]), facing: 'north', road: true,
  }))),
});
export const bankClerkSources = Object.freeze([
  source('desert', '01', 'ddc86b978739be49dcf5afc191ef807f571944aea49b7136734ecb61cdb1dd5a',
    'c78c04457d6e29cf77674ab4799b5c298919d383635f34f95cfac3ef99880dda', [49, 8, 43], 15),
  source('mountain', '02', 'eeac1c2f57b4542d734142ced9d5116c06302a3ba0fb7d43ace0ccb50ed77158',
    '90c9c29e6e9d8eabfd360227259e0576350cae1bed7e39c7c397c87b77ea41dc', [44, 8, 42], 14),
]);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const bankSource = plot => bankClerkSources.find(s =>
  s.canonicalId === plot?.canonicalId && s.sourceVersion === plot.sourceVersion);
export function bankApproachLength(contract, normal) {
  const row = bankSource(contract);
  if (!row || contract.setbacks !== 1 || !same(contract.dimensions, row.contractDimensions) ||
      !same(contract.entrances, row.entrances) || !same(contract.orientations, [0])) return normal;
  return Math.max(normal, row.entrances[0].at[2] + contract.setbacks + 3);
}
const prepared = new WeakMap();
export async function prepareBankDoors(blueprint, plan) {
  const row = bankSource(plan);
  if (!row || plan.turns !== 0 || blueprint?.id !== row.canonicalId || blueprint.category !== 'bank') return false;
  const raw = JSON.stringify(blueprint);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  if (Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('') !== row.sourceVersion ||
      JSON.stringify(blueprint) !== raw) return false;
  const doors = blueprint.openings.filter(o => o.doorSymbol === 'pack2:020')
    .map(o => ({ at: [o.x, o.y, o.z], facing: o.intendedFacing, external: o.type === 'entrance' }));
  const front = doors.filter(d => d.external).map(({ at, facing }) => ({ at, facing, road: true }));
  if (doors.length !== 8 || !same(front, row.entrances) ||
      front.some(({ at: [x,, z] }) => blueprint.voxels.some(v => v.x === x && v.z < z))) return false;
  prepared.set(blueprint, { row, raw, doors });
  return true;
}
export function readBankDoors(blueprint, plan) {
  const p = prepared.get(blueprint);
  if (!p || p.row !== bankSource(plan) || plan.turns !== 0 || p.raw !== JSON.stringify(blueprint))
    throw Error('Unverified bank door source');
  return structuredClone(p.doors);
}
