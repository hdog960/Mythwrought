import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { findRoute } from '../mobs/navigation.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { waterImmersion } from '../physics.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../world-height.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { settlementLandmarkId } from './settlement-identity.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const appearance = 'aw:seed-trader';
const original = ELDERWOOD_WORKERS.find(worker => worker.id === appearance).species;
const worker = { ...original, movement: { ...original.movement, stepHeight: 0 } };

// Exact Builder rooms and portals. These routes use the native mounted floor.
const workplaces = [
  {
    key: 'saltwind-threshing-store', canonicalId: 'r1:farm-barn:desert:medium:001',
    sourceVersion: '62f4d20c7d167e1000331b68c227dca707a8a03af9fc05af2cdc9cca864298be',
    extents: { x: 25, z: 29 }, turns: 0, building: 'Saltwind Courtyard Threshing Store',
    displayName: 'Saltwind Barn Worker', occupation: 'barn-worker',
    route: [[12, 1, 3], [12, 1, 8], [12, 1, 9], [12, 1, 13], [12, 1, 17]], publicCell: [14, 1, 4],
    publicShift: 1,
    intents: { travel: ['walk-to-threshing-pad', 'return-to-cart-receiving'],
      rest: ['thresh-at-pad', 'attend-cart-receiving'] },
  },
  {
    key: 'saffron-court-bathhouse', canonicalId: 'r1:bathhouse:desert:medium:001',
    sourceVersion: '819f017cbe1057b9b16bc9d2eabd2072f72cdbd9a126a8294f90ef02550319f0',
    extents: { x: 21, z: 23 }, turns: 0, building: 'Saffron Court Bathhouse',
    displayName: 'Saffron Court Bath Attendant', occupation: 'bath-attendant',
    route: [[5, 1, 5], [5, 1, 7], [5, 1, 10], [5, 1, 12]], publicCell: [7, 1, 10], publicShift: 0,
    intents: { travel: ['walk-to-warm-room', 'return-to-changing-room'],
      rest: ['attend-warm-room', 'attend-changing-room'] },
  },
  {
    key: 'siltarch-lantern-court', canonicalId: 'r1:inn:desert:small:003',
    sourceVersion: '11266ba0d7921545e0c7caf0a5ed0b17307784a3ae0ad364fb604d0ef85a8152',
    extents: { x: 39, z: 33 }, turns: 0, building: 'Siltarch Lantern Court Inn',
    displayName: 'Siltarch Innkeeper', occupation: 'innkeeper',
    route: [[12, 1, 3], [12, 1, 4], [13, 1, 4], [13, 1, 5]],
    publicCell: [12, 1, 5], publicShift: 0,
    fixture: { at: [14, 1, 5], numericId: 171, orientation: 0 },
    intents: { travel: ['walk-to-guest-reception', 'walk-to-arrival-hall'],
      rest: ['staff-guest-reception', 'attend-arrival-hall'] },
  },
];

function supportedFloor(world, [x, feet, z]) {
  return world.get(x, feet - 1, z) === BLOCK.STONE && !collides(world, x + .5, feet, z + .5) &&
    collides(world, x + .5, feet - .002, z + .5) && waterImmersion(world, { x: x + .5, feet, z: z + .5 }) === 0;
}

export function inspectDesertVillageWorkplaces(world, plots) {
  const query = createWorldQuery(createM7MobCollisionReader(world), {
    resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }),
  });
  return workplaces.flatMap(contract => {
    const plot = plots.find(candidate => candidate.canonicalId === contract.canonicalId);
    if (plot?.sourceVersion !== contract.sourceVersion || plot.turns !== contract.turns) return [];
    const at = tradePlacementTransform(contract, plot);
    if (contract.fixture) {
      const original = world.manual14Layer?.get(at(contract.fixture.at));
      if (original?.numericId !== contract.fixture.numericId || original.orientation !== contract.fixture.orientation) return [];
    }
    const floor = contract.route.map(atCell => at(atCell));
    const publicCell = contract.publicCell && at(contract.publicCell);
    if (!floor.every(point => supportedFloor(world, point)) || publicCell && !supportedFloor(world, publicCell)) return [];
    const route = floor.map(([x, feet, z]) => [x + .5, feet, z + .5]);
    const traversable = (from, to) => {
      const leg = findRoute(query, worker, from, to, { quota: 8, radius: 5 });
      return leg.status === 'complete' && leg.nodes.length === 1;
    };
    if (!route.slice(1).every((point, index) => traversable(route[index], point) && traversable(point, route[index]))) return [];
    return [{ contract, route, publicCell }];
  });
}

export async function openDesertVillageWorkplaces(ports, { scope, placement, placementSha256 }) {
  const { getWorld, isCurrent, readPlayer, readCitizen } = ports;
  const world = getWorld();
  const reference = placement.request.evidence;
  const plots = readVillageCohortPlacements(reference, placement.outcome);
  if (!plots || !isCurrent()) return [];
  const ownerScope = { worldId: 'world:' + scope.seed, profileId: scope.generator };
  const revision = createMobSourceRevision(world);
  const active = await Promise.all(inspectDesertVillageWorkplaces(world, plots).map(async ({ contract, route, publicCell }) => {
    const { key, displayName, occupation, intents, building, publicShift, canonicalId, sourceVersion } = contract;
    const id = scope.site + ':' + key + ':' + occupation;
    const station = route.at(-1);
    const publicStation = publicShift === 0 ? station : route[0];
    let checkedRevision = revision(), clear = true;
    function routeClear() {
      if (!isCurrent()) return false;
      const before = revision();
      if (checkedRevision !== before) {
        clear = inspectDesertVillageWorkplaces(world, plots).some(match => match.contract === contract);
        checkedRevision = before;
      }
      return clear && revision() === before;
    }
    const readPublic = () => publicCell && observeGroundedService({
      getWorld, readPlayer, isCurrent, point: publicCell, floor: BLOCK.STONE,
      source: { id: settlementLandmarkId(scope.site, key), label: building, canonicalId, sourceVersion },
    })?.read();
    const citizen = await openWorkplaceCitizen({ ...ports, indexedDB: mountainV8DatabaseFactory(ports.indexedDB),
      scope: ownerScope, placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference,
      scopeToSite: true, registryGeneration: 'civ-desert-village-' + occupation, workplace: scope.site + ':' + key,
      biome: 'desert', appearance, displayName, participates: routeClear, trackCycles: occupation === 'barn-worker',
      serviceShift: publicShift, servesAtStation: () => ports.canTrade?.() === true && Boolean(readPublic()) &&
        (occupation !== 'barn-worker' || (citizen.readCompletedCycles() ?? 0) > 0),
      assignment: { id, occupation, home: route[0], station, placement: placementSha256 },
      shifts: [route.slice(1), route.slice(0, -1).reverse()], intents,
    });
    if (!citizen) return null;
    const observe = publicCell ? () => {
      const status = readCitizen(id), actor = status?.actor;
      if (!routeClear() || status?.registrationRevision !== citizen.registrationRevision ||
          status.placementRevision !== citizen.placementRevision || status.intent !== intents.rest[publicShift] ||
          actor?.grounded !== true || Math.abs(actor.position[1] - publicStation[1]) > .025 ||
          Math.hypot(actor.position[0] - publicStation[0], actor.position[2] - publicStation[2]) > .18) return null;
      return readPublic() ?? null;
    } : null;
    return { citizen, observe, occupation, canonicalId, sourceVersion };
  }));
  return active.filter(Boolean);
}
