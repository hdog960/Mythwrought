import { matchesServiceFloor } from './grounded-service-visit.mjs';
import { northThresholdStreet } from './ordinary-reviewed-general-store.mjs';
import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { waterImmersion } from '../physics.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { bankLanternSupport } from './bank-lantern-support.mjs';
import { auditedBankFixtures, bankFixtureVariant, bankDoorLeaves, bankSource, bankVault } from './bank-source.mjs';
import { inspectVillageWorkplaces } from './desert-village-workplaces.mjs';
import { pairedReviewedStoreStreet } from './paired-reviewed-store-street.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { fitAuthoredWorkerDoorways } from './worker-doorway-course.mjs';
export { bankClerkSources } from './bank-source.mjs';

const plankFloor = resolveManualFivePackAsset('pack2:013', { orientation: 0 }).numericId;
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
      settlementClassForSite(scope?.site) !== (row.size === 'large' ? 'town' : 'village')) return null;
  const floor = row.canonicalId === 'r2:bank:mountain:large:01' ?
    { asset: 'pack1:001', variant: 'lower' } : plankFloor;
  const [width,, depth] = row.contractDimensions;
  const corridors = row.entrances.map(({ at: entry, facing: side }) => {
    const [x,, z] = entry;
    const [dx, dz, length] = {
      north: [0, -1, z], east: [1, 0, width - 1 - x],
      south: [0, 1, depth - 1 - z], west: [-1, 0, x],
    }[side];
    return { entry, facing: side, clearSourceColumns: Array.from({ length },
      (_, i) => [x + (i + 1) * dx, z + (i + 1) * dz]) };
  });
  const paired = lanes => pairedReviewedStoreStreet(world, scope, plot, roads, { ...row, paired: { corridors: lanes } });
  if (row.canonicalId === 'r2:bank:enchanted-forest:small:02') {
    // The two three-wide arcades each supply two adjacent pairs. Every
    // threshold, including the middle of both triples, must reach real paving.
    const checked = new Set();
    for (let i = 1; i < corridors.length; i++) {
      const a = corridors[i - 1], b = corridors[i];
      if (a.facing !== b.facing || Math.abs(a.entry[0] - b.entry[0]) + Math.abs(a.entry[2] - b.entry[2]) !== 1) continue;
      if (!paired([a, b])) return null;
      checked.add(a).add(b);
    }
    if (checked.size !== 18) return null;
  } else if (row.paths && corridors.length === 1) {
    if (!northThresholdStreet(world, scope, plot, roads, row.entrances[0].at)) return null;
  } else if (!paired(corridors)) return null;
  const at = tradePlacementTransform(blueprint, plot);
  const leaves = bankDoorLeaves(blueprint, row);
  if (!leaves) return null;
  const doors = leaves.map(({ at, facing }) => ({ at, facing, plannedClosure: 'pack2:020' }));
  const fittings = row.audit ? auditedBankFixtures(blueprint, row) :
    blueprint.voxels.filter(v => v.kind === 'fixture' || v.kind === 'decor');
  if (!fittings) return null;
  const roomFixture = (room, role) => {
    const bounds = blueprint.rooms.find(r => r.uses.includes(room))?.bounds;
    return bounds && fittings.find(v => v.role === role && v.x >= bounds.x0 && v.x <= bounds.x1 &&
      v.z >= bounds.z0 && v.z <= bounds.z1);
  };
  const paths = row.paths;
  function atDesk(position, symbol, variant, use) {
    const [x, z] = position;
    // The landmark producer's room bounds describe the area around the
    // access point. Its service fixtures have distinct authored positions.
    const access = use === 'public-hall' ? paths.tellerAccess : paths.deskAccess;
    const room = blueprint.rooms.find(r => r.uses.includes(use) && (access ?
      r.access.join() === access.route[0].join() :
      x >= r.bounds.x0 && x <= r.bounds.x1 && z >= r.bounds.z0 && z <= r.bounds.z1));
    if (access) {
      if (access.route.at(-1).join() !== [x,z+1].join()) return null;
      for (const pt of cells(access.route.map(([u,w]) => [u,2,w]))) {
        const [px,py,pz] = at(pt);
        if (world.get(px,py-1,pz) !== floor || collides(world,px+.5,py,pz+.5) ||
            !collides(world,px+.5,py-.002,pz+.5) || waterImmersion(world,{x:px+.5,feet:py,z:pz+.5})) return null;
      }
    }
    return room && fittings.find(v => v.x === x && v.y === 2 && v.z === z && v.material === symbol &&
      v.physicalVariant === variant && v.role !== 'inactive-counter' && (!access || access.role === v.role));
  }
  const teller = paths ? atDesk(paths.teller, 'pack5:086', 'ledger-service', 'public-hall') : row.audit ? roomFixture('public-hall',
    ({ C40: 'public-counter', C39: 'ledger-counter', 'C39-Ironquill': 'public-ledger-counter' })[row.audit] ?? 'service-counter') :
    fittings.find(v => v.role === 'public-hall');
  const desk = paths ? atDesk(paths.desk, 'pack5:091', 'cartographers-oak-desk', 'administrative-office') : row.audit ? roomFixture('administrative-office', {
    EN29: 'administrative-workspace', EN31: 'administrative-workspace', EN25: 'ledger-table',
    C40: 'administrative-desk', C39: 'administrative-table', A29: 'service-counter', 'C39-Ironquill': 'administrative-desk',
  }[row.audit]) : fittings.find(v => v.role === 'administrative-office');
  const office = doors.filter(d => d.facing === 'east');
  if (!desk || teller?.physicalVariant !== 'ledger-service') return null;
  if (paths) {
    const support = bankLanternSupport(blueprint, plot), gate = bankVault(blueprint, row);
    if (!support || !gate || world.get(...at(support.at)) !== BLOCK.WOOD ||
        doors.length < 1 || doors.some(d => d.facing !== 'north')) return null;
    const anchor = at(gate.footprint[0]);
    for (const cell of gate.footprint) {
      const placed = world.pack5Layer?.cell(at(cell));
      if (placed?.symbolicId !== gate.material || placed.variant !== gate.physicalVariant ||
          placed.rotation !== gate.orientation || placed.anchor?.join() !== anchor.join()) return null;
    }
    fittings.push(gate);
  } else if (row.audit ? doors.length !== 2 || doors.some((d, i) => d.facing !== (row.audit === 'C40' && i === 1 ? 'south' : 'north')) :
      doors.length !== 8 || office.length !== 2) return null;
  const fixtures = fittings.map(v => {
    const orientation = paths ? v.orientation ?? 0 : row.audit ? v.orientation : facing.indexOf(v.orientation);
    const asset = resolveManualFivePackAsset(v.material, { orientation, variant: bankFixtureVariant(row, v) });
    return { at: [v.x, v.y, v.z], numericId: asset.numericId, orientation,
      ...(asset.sourcePack === 5 && { asset: v.material, variant: asset.variant }) };
  });
  for (const d of doors) {
    const orientation = facing.indexOf(d.facing);
    const asset = resolveManualFivePackAsset('pack2:020', { orientation, state: { rotation: orientation, open: true } });
    for (const dy of [0, 1]) fixtures.push({ at: [d.at[0], d.at[1] + dy, d.at[2]], numericId: asset.numericId,
      orientation, pack2: true, open: true });
  }
  function fit(points, crossings = 1) {
    const course = cells(points);
    const crossing = doors.filter(d => course.some(p => p.join() === d.at.join()));
    if (crossing.length !== crossings) return null;
    return fitAuthoredWorkerDoorways(world, { local: course.map(([x,y,z]) => [x + .5, y, z + .5]),
      doorways: crossing, turns: 0, at, playerAt: p => at(p, 0), certifiedEndpoints: true,
      check: ([x, feet, z]) => matchesServiceFloor(world, [x, feet, z], floor) &&
        !collides(world, x, feet, z) && collides(world, x, feet - .002, z) && waterImmersion(world, { x, feet, z }) === 0 });
  }
  function bothWays(points) {
    if (!points) return false;
    const path = points.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
    return traverseRetainedDescent(world, path).ok && traverseRetainedDescent(world, path.toReversed()).ok;
  }
  const records = [teller.x, 2, teller.z + 1], council = [desk.x, 2, desk.z + 1];
  let route, customerRoute, publicCourses;
  if (paths) {
    const fitLane = (points, n = 0) => fit(points.map(([x,z]) => [x,2,z]), n);
    route = fitLane(paths.worker);
    customerRoute = fitLane(paths.customer);
    publicCourses = paths.approaches.map((path, i) => fitLane(path,
      doors.some(d => d.at.join() === row.entrances[i].at.join()) ? 1 : 0));
    if (!route || !customerRoute || !route.length || !customerRoute.length ||
        paths.approaches.length !== row.entrances.length ||
        !paths.approaches.every((path, i) => path[0].join() === row.entrances[i].at.filter((_, j) => j !== 1).join() &&
          path.at(-1).join() === [teller.x, teller.z + 1].join()) ||
        ![teller, desk].every(({ x,z }, i) => {
          const index = i ? -1 : 0;
          return paths.worker.at(index).join() === [x,z-1].join() && paths.customer.at(index).join() === [x,z+1].join();
        })) return null;
  } else if (row.audit === 'C40') {
    // Separate bridge lanes between the receiving gallery and east accounts.
    // Enter west of the original lantern at [24,2,61].
    route = fit([[teller.x, 2, teller.z - 1], [teller.x, 2, 52], [54, 2, 52],
      [54, 2, desk.z - 1], [desk.x, 2, desk.z - 1]], 0);
    customerRoute = fit([records, [17, 2, records[2]], [17, 2, 53], [desk.x, 2, 53], council], 0);
    publicCourses = row.entrances.map(({ at: entry }) => fit([entry, [entry[0], 2, 62],
      [23, 2, 62], [23, 2, records[2]], records]));
  } else if (row.audit === 'C39-Ironquill') {
    // Follow the east office neck through x=65. The adjacent passage at
    // x=64 has an original pier at z=22, and the central neck leads to the vault.
    route = fit([[teller.x, 2, teller.z - 1], [65, 2, teller.z - 1],
      [65, 2, desk.z - 1], [desk.x, 2, desk.z - 1]], 0);
    customerRoute = fit([records, [65, 2, records[2]], [65, 2, council[2]], council], 0);
    publicCourses = row.entrances.map(({ at: entry }) => fit([entry, [entry[0], 2, 8],
      [teller.x + 1, 2, 8], [teller.x + 1, 2, records[2]], records]));
  } else if (row.audit === 'C39' || row.audit === 'A29') {
    // The east records gallery is reached through two open passages at
    // z=16. The public and worker paths avoid the reserve and private rooms.
    const pivots = row.audit === 'C39' ? [16, 33] : [18, 40];
    const [west, east] = pivots;
    route = fit([[teller.x, 2, teller.z - 1], [west, 2, teller.z - 1], [west, 2, 16],
      [east, 2, 16], [east, 2, desk.z - 1], [desk.x, 2, desk.z - 1]], 0);
    customerRoute = fit([records, [west, 2, records[2]], [west, 2, 16], [east, 2, 16],
      [east, 2, council[2]], council], 0);
    publicCourses = row.entrances.map(({ at: entry }) => fit([entry, [entry[0], 2, 11],
      [teller.x - 1, 2, 11], [teller.x - 1, 2, records[2]], records]));
  } else if (row.audit) {
    // The internal passages have no authored closures. EN29 and EN31 lead
    // through the west pair. EN25 leads to the east accounting wing.
    const lane = { EN29: 11, EN31: 15, EN25: 36 }[row.audit];
    const z = row.audit === 'EN25' ? 19 : 15;
    if (!blueprint.openings.some(o => o.type === 'internal-doorway' && !o.doorSymbol &&
        o.x === lane && o.y === 2 && o.z === z)) return null;
    route = fit([[teller.x, 2, teller.z - 1], [lane, 2, teller.z - 1],
      [lane, 2, desk.z - 1], [desk.x, 2, desk.z - 1]], 0);
    customerRoute = fit([records, [lane, 2, records[2]], [lane, 2, council[2]], council], 0);
    publicCourses = row.entrances.map(({ at: entry }) => fit([entry, [entry[0], 2, records[2]], records]));
  } else {
    const slot = office[0].at[2];
    // Stoneledger's office is across the south wall. Use the interior leaf at
    // x=20, clear of the post at (19,24). Neither course enters the vault.
    const south = row.size === 'medium';
    route = south ? fit([[teller.x, 2, teller.z - 1], [20, 2, teller.z - 1],
      [20, 2, desk.z - 1], [desk.x, 2, desk.z - 1]]) : fit([[teller.x, 2, teller.z - 1], [20, 2, teller.z - 1], [20, 2, slot],
      [desk.x, 2, slot], [desk.x, 2, desk.z - 1]]);
    customerRoute = south ? fit([records, [20, 2, records[2]],
      [20, 2, council[2]], council]) : fit([records, [20, 2, records[2]], [20, 2, slot + 1],
      [desk.x - 1, 2, slot + 1], [desk.x - 1, 2, council[2]], council]);
    publicCourses = row.entrances.map(({ at: entry }) => fit([entry, [entry[0], 2, 9],
      [teller.x - 1, 2, 9], [teller.x - 1, 2, records[2]], records]));
  }
  if (!route || !bothWays(customerRoute) || !publicCourses.every(bothWays)) return null;
  const routeOffset = route.map(p => p.map((v, i) => v - plot.origin[i]));
  const contract = { ...row, extents: blueprint.extents, turns: 0, fixtures, routeOffset, publicCell: records,
    floor, appearance: 'aw:root-archivist' };
  if (inspectVillageWorkplaces(world, [plot], [contract]).length !== 1) return null;
  return { route, customerRoute, publicCourses, records: at(records), council: at(council), floor,
    fixtures: fixtures.map(({ at: local, asset, ...rest }) => ({ at: at(local), ...rest, ...(asset && { pack5: asset }) })) };
}
