import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { BLOCK } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { housePositions } from './hearth-materializer.mjs';
import { readVillageCohortPlacements, validVillagePlacementReceiptOutcome, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const canonicalId = 'r1:inn:desert:small:004';
const sourceVersion = '862051aa1c7d94e58916dc48caedacea4254907f02fcb3da9010d9e6c13d162d';
const turns = 3;
const appearance = 'aw:seed-trader';
const { body } = ELDERWOOD_WORKERS.find(worker => worker.id === appearance).species;
const onDuty = 'staff-brassfan-reception';
const title = 'Brassfan Caravan Court Reception';

// Original supper room, court gallery and reception. The door offsets
// follow the open leaves from the Builder door successor.
const course = [
  [7.5, 1, 15.5], [8.5, 1, 15.5], [9.5, 1, 15.5], [9.5, 1, 15.6],
  [10.5, 1, 15.6], [11.5, 1, 15.6], [11.5, 1, 15.5], [11.5, 1, 14.5],
  [12.5, 1, 14.5], [13.5, 1, 14.5], [14.5, 1, 14.5], [15.5, 1, 14.5],
  [15.5, 1, 13.5], [15.5, 1, 12.5], [15.5, 1, 11.5], [15.6, 1, 11.5],
  [15.6, 1, 10.5], [15.6, 1, 9.5], [15.5, 1, 9.5], [15.5, 1, 8.5],
  [15.5, 1, 7.5], [15.5, 1, 6.5],
];
const tableAt = [17, 1, 6];
const publicAt = [16, 1, 6];
const courseDoors = [{ at: [10, 1, 15], rotation: 0 }, { at: [15, 1, 10], rotation: 3 }];
const intents = { travel: ['walk-to-brassfan-reception', 'walk-to-brassfan-supper-room'],
  rest: [onDuty, 'rest-in-brassfan-supper-room'] };

export const brassfanWorkplace = Object.freeze({
  key: 'brassfan-reception', canonicalId, sourceVersion, appearance, turns, extents: { x: 36, z: 32 },
  building: title, displayName: 'Brassfan Innkeeper', occupation: 'innkeeper',
  routeOffset: course, publicCell: publicAt, publicShift: 0, intents,
  fixtures: [{ at: tableAt, numericId: 172, orientation: 0 }, ...courseDoors.flatMap(({ at: [x, y, z], rotation }) =>
    [y, y + 1].map(height => ({ at: [x, height, z], numericId: 67, orientation: (rotation - turns + 4) % 4,
      pack2: true, open: true })))],
});

export function readBrassfanReceptionPlan(review, receipts) {
  if (!review || !receipts?.scope) return null;
  const { scope, placementSha256, pavedStageSha256, selection } = review;
  if (review.scopeKind !== 'brassfan-inn' || selection.length !== 1 || scope.site !== receipts.scope.site ||
      scope.seed !== receipts.scope.seed || scope.generator !== receipts.scope.generator) return null;
  const reference = villagePlacementReceiptReference(scope, placementSha256);
  const roads = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  if (receipts.placement?.revision !== 1 || receipts.placement.request?.evidence !== reference ||
      receipts.paving?.revision !== 2 || receipts.paving.request?.evidence !== roads ||
      !validVillagePlacementReceiptOutcome(roads, receipts.paving.outcome)) return null;
  const plots = readVillageCohortPlacements(reference, receipts.placement.outcome);
  const [plot] = plots ?? [];
  const [expected] = selection;
  if (plots?.length !== 1 || plot.canonicalId !== canonicalId || plot.sourceVersion !== sourceVersion ||
      expected.canonicalId !== canonicalId || expected.sourceVersion !== sourceVersion ||
      plot.turns !== turns || plot.turns !== expected.turns ||
      !plot.origin.every((coordinate, axis) => coordinate === expected.origin[axis])) return null;
  const { playerAt, at } = housePositions({ original: { footprint: { width: 36 } } },
    { ...plot, entrances: [{ facing: 'west' }] });
  return {
    scope, plot, reference, digest: placementSha256, id: 'citizen:brassfan:' + scope.seed + ':innkeeper',
    route: course.map(playerAt), table: at(tableAt), publicStance: at(publicAt),
    doors: courseDoors.map(({ at: point, rotation }) => ({ at: at(point), rotation })),
  };
}

export async function openBrassfanReception({ indexedDB, storage, getWorld, readPlayer, readCitizen, isCurrent }, review, receipts) {
  const plan = readBrassfanReceptionPlan(review, receipts);
  if (!plan || !isCurrent()) return null;
  const { scope, route, table, doors, publicStance, id, reference, digest } = plan;
  const world = getWorld();
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator) return null;
  const current = () => isCurrent() && getWorld() === world;
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const revision = createMobSourceRevision(world);
  const station = route.at(-1);
  let checkedRevision, clear = false;
  function routeClear() {
    if (!current()) return false;
    const before = revision();
    if (before === checkedRevision) return clear;
    const serviceTable = world.manual14Layer?.get(table);
    clear = serviceTable?.numericId === 172 && serviceTable.orientation === 3 &&
      doors.every(({ at: [x, y, z], rotation }) => [y, y + 1].every(height => {
        const door = world.getPack2State(x, height, z);
        return door?.id === 67 && door.open === true && door.rotation === rotation;
      })) && route.every(point => query.grounded(point, body));
    if (revision() !== before) return false;
    checkedRevision = before;
    return clear;
  }
  const citizen = await openWorkplaceCitizen({
    indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
    placement: { scope, digest }, reference, placementReceipt: receipts.placement, isCurrent: current,
    workplace: 'brassfan-innkeeper', registryGeneration: 'civ-brassfan-innkeeper',
    displayName: 'Brassfan Innkeeper', appearance, biome: 'desert',
    shifts: [route.slice(1), route.slice(0, -1).reverse()], participates: routeClear,
    assignment: { id, occupation: 'innkeeper', home: route[0], reception: station, placement: digest },
    intents,
  });
  if (!citizen || !current()) return null;
  function observe() {
    const keeper = readCitizen(id), actor = keeper?.actor;
    if (!routeClear() || keeper?.registrationRevision !== citizen.registrationRevision ||
        keeper.placementRevision !== citizen.placementRevision || keeper.intent !== onDuty ||
        actor?.grounded !== true || !['active', 'idle'].includes(actor.state) ||
        Math.abs(actor.position[1] - station[1]) > .025 ||
        Math.hypot(actor.position[0] - station[0], actor.position[2] - station[2]) > .2) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point: publicStance,
      floor: BLOCK.STONE, source: { id: 'brassfan-reception-' + scope.seed, label: title } })?.read() ?? null;
  }
  return { citizens: [citizen], observe, plot: plan.plot };
}
