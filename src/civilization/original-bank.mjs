import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { waterImmersion } from '../physics.mjs';
import { collides } from '../voxel.mjs';
import { bankSource } from './bank-source.mjs';
import { inspectVillageWorkplaces } from './desert-village-workplaces.mjs';
import { pairedReviewedStoreStreet } from './paired-reviewed-store-street.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { fitAuthoredWorkerDoorways } from './worker-doorway-course.mjs';
export { bankClerkSources } from './bank-source.mjs';

const floor = resolveManualFivePackAsset('pack2:013', { orientation: 0 }).numericId;
const facing = ['north', 'east', 'south', 'west'];

// Consecutive, horizontal cells only. The account desk, public side of the
// counter, two leaves and office aisle are all derived from the exact source.
function cells([first, ...corners]) {
  const points = [first];
  for (const next of corners) {
    const [x,, z] = points.at(-1), dx = next[0] - x, dz = next[2] - z;
    if (dx && dz) throw Error('Non-axial bank course');
    for (let i = 1; i <= Math.abs(dx || dz); i++)
      points.push([x + i * Math.sign(dx), 2, z + i * Math.sign(dz)]);
  }
  return points;
}

export function inspectBankClerk(world, blueprint, plot, scope, roads) {
  const row = bankSource(plot);
  if (!row || plot.turns !== 0 || blueprint?.id !== row.canonicalId || blueprint.biome !== row.biome ||
      blueprint.category !== 'bank' || world?.seed !== scope?.seed || scope?.generator !== world?.base?.generationProfile?.generator ||
      settlementClassForSite(scope?.site) !== 'village') return null;
  const corridors = row.entrances.map(({ at: entry, facing }) => ({
    entry, facing, clearSourceColumns: Array.from({ length: entry[2] }, (_, i) => [entry[0], entry[2] - i - 1]),
  }));
  if (!pairedReviewedStoreStreet(world, scope, plot, roads, { ...row, paired: { corridors } })) return null;
  const at = tradePlacementTransform(blueprint, plot);
  const doors = blueprint.openings.filter(o => o.doorSymbol === 'pack2:020')
    .map(o => ({ at: [o.x, o.y, o.z], facing: o.intendedFacing, plannedClosure: o.doorSymbol }));
  const fittings = blueprint.voxels.filter(v => v.kind === 'fixture' || v.kind === 'decor');
  const teller = fittings.find(v => v.role === 'public-hall'), desk = fittings.find(v => v.role === 'administrative-office');
  const office = doors.filter(d => d.facing === 'east');
  if (doors.length !== 8 || office.length !== 2 || !desk || teller?.physicalVariant !== 'ledger-service') return null;
  const fixtures = fittings.map(v => {
    const orientation = facing.indexOf(v.orientation);
    const asset = resolveManualFivePackAsset(v.material, { orientation, variant: v.physicalVariant });
    return { at: [v.x, v.y, v.z], numericId: asset.numericId, orientation,
      ...(asset.sourcePack === 5 && { asset: v.material, variant: asset.variant }) };
  });
  for (const d of doors) {
    const orientation = facing.indexOf(d.facing);
    const asset = resolveManualFivePackAsset('pack2:020', { orientation, state: { rotation: orientation, open: true } });
    for (const dy of [0, 1]) fixtures.push({ at: [d.at[0], d.at[1] + dy, d.at[2]], numericId: asset.numericId,
      orientation, pack2: true, open: true });
  }
  function fit(points) {
    const course = cells(points);
    const crossing = doors.filter(d => course.some(p => p.join() === d.at.join()));
    if (crossing.length !== 1) return null;
    return fitAuthoredWorkerDoorways(world, { local: course.map(([x,y,z]) => [x + .5, y, z + .5]),
      doorways: crossing, turns: 0, at, playerAt: p => at(p, 0), certifiedEndpoints: true,
      check: ([x, feet, z]) => world.get(Math.floor(x), feet - 1, Math.floor(z)) === floor &&
        !collides(world, x, feet, z) && collides(world, x, feet - .002, z) && waterImmersion(world, { x, feet, z }) === 0 });
  }
  function bothWays(points) {
    if (!points) return false;
    const path = points.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
    return traverseRetainedDescent(world, path).ok && traverseRetainedDescent(world, path.toReversed()).ok;
  }
  const records = [teller.x, 2, teller.z + 1], council = [desk.x, 2, desk.z + 1];
  const slot = office[0].at[2];
  const route = fit([[teller.x, 2, teller.z - 1], [20, 2, teller.z - 1], [20, 2, slot],
    [desk.x, 2, slot], [desk.x, 2, desk.z - 1]]);
  const customerRoute = fit([records, [20, 2, records[2]], [20, 2, slot + 1],
    [desk.x - 1, 2, slot + 1], [desk.x - 1, 2, council[2]], council]);
  const publicCourses = row.entrances.map(({ at: entry }) => fit([entry, [entry[0], 2, 9],
    [teller.x - 1, 2, 9], [teller.x - 1, 2, records[2]], records]));
  if (!route || !bothWays(customerRoute) || !publicCourses.every(bothWays)) return null;
  const routeOffset = route.map(p => p.map((v, i) => v - plot.origin[i]));
  const contract = { ...row, extents: blueprint.extents, turns: 0, fixtures, routeOffset, publicCell: records,
    floor, appearance: 'aw:root-archivist' };
  if (inspectVillageWorkplaces(world, [plot], [contract]).length !== 1) return null;
  return { route, customerRoute, publicCourses, records: at(records), council: at(council), floor,
    fixtures: fixtures.map(({ at: local, asset, ...rest }) => ({ at: at(local), ...rest, ...(asset && { pack5: asset }) })) };
}
