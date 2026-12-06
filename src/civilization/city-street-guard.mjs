import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { collides } from '../voxel.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { saffroncupCommute } from './saffroncup-city-commute.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

export const cityStreetReceipt = ({ scope, digest }) => villagePlacementReceiptReference(scope, digest, 'road');
const pavedRun = Array.from({ length: 14 }, (_, index) => Object.freeze([-1956.5 - index, 8.93, -1093.5]));
const shifts = [pavedRun.slice(1), pavedRun.toReversed().slice(1)];

export function openCityStreetGuard(ports, placement) {
  return openWorkplaceCitizen({ ...ports, placement, reference: cityStreetReceipt(placement), shifts,
    displayName: 'City Street Guard', appearance: 'aw:leaf-weaver', biome: 'meadow', workplace: 'city-street-guard',
    registryGeneration: 'civ-host-fixture-city-street-guard', stepHeight: .6, watchHostiles: true,
    assignment: { id: 'citizen:city-street:2026:guard', occupation: 'street-guard', home: pavedRun[0],
      westStation: pavedRun.at(-1), placement: placement.digest },
    intents: { travel: ['patrol-west', 'patrol-east'], rest: ['watch-west', 'watch-east'] },
  });
}

const saffroncupStreet = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:42:-9:-10', seed: 42, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  digest: '968d827d272e21f4fd870ddbdd3f0a1333318d95e43fb0556fad32e8b9b2e82c',
});
export const saffroncupStreetReceipt = cityStreetReceipt(saffroncupStreet);

const signedCityStreet = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:-88:-3:-1', seed: -88, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  digest: saffroncupCommute.pavedStageSha256,
});
const saffroncupPatrols = [
  { placement: saffroncupStreet, start: -6773, end: -6760, z: -7456, y: 9 },
  { placement: signedCityStreet, start: -2007, end: -1994, z: -287, y: 10 },
];
const patrolFor = world => saffroncupPatrols.find(({ placement: { scope } }) =>
  world.seed === scope.seed && world.base?.generationProfile?.generator === scope.generator);

export function readSaffroncupPatrol(world) {
  const patrol = patrolFor(world);
  if (!patrol) return null;
  const { start, end, z, y } = patrol;
  const route = [];
  for (let x = start; x <= end; x++) {
    if (world.get(x, y - 1, z) !== VILLAGE_ROAD_PAVING_ID) return null;
    const { feet } = pavedRoadPosition(world, x, y, z);
    const point = [x + .5, feet, z + .5];
    if (collides(world, ...point) || !collides(world, point[0], feet - .025, point[2])) return null;
    route.push(Object.freeze(point));
  }
  return Object.freeze(route);
}

export function openSaffroncupStreetGuard(ports, world) {
  const route = readSaffroncupPatrol(world);
  if (!route) return null;
  const { placement } = patrolFor(world);
  const readRevision = createMobSourceRevision(world);
  let lastRevision = readRevision(), supported = true;
  function isCurrent() {
    if (!ports.isCurrent()) return false;
    const revision = readRevision();
    if (revision !== lastRevision) {
      lastRevision = revision;
      const current = readSaffroncupPatrol(world);
      supported = current?.every((point, index) => point.every((value, axis) => value === route[index][axis])) === true;
    }
    return supported;
  }
  return openWorkplaceCitizen({ ...ports, placement, isCurrent, reference: cityStreetReceipt(placement),
    shifts: [route.slice(1), route.toReversed().slice(1)],
    displayName: 'Saffroncup Street Guard', appearance: 'aw:leaf-weaver', biome: 'desert', workplace: 'saffroncup-street-guard',
    registryGeneration: 'civ-host-fixture-saffroncup-street-guard', stepHeight: .6, watchHostiles: true,
    assignment: { id: 'citizen:saffroncup-street:' + placement.scope.seed + ':guard', occupation: 'street-guard', home: route[0],
      eastStation: route.at(-1), placement: placement.digest },
    intents: { travel: ['patrol-east', 'patrol-west'], rest: ['watch-east', 'watch-west'] },
  });
}
