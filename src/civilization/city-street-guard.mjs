import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { collides } from '../voxel.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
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

export function readSaffroncupPatrol(world) {
  if (world.seed !== saffroncupStreet.scope.seed || world.base?.generationProfile?.generator !== saffroncupStreet.scope.generator) return null;
  const route = [];
  for (let x = -6773; x <= -6760; x++) {
    const z = -7456;
    if (world.get(x, 8, z) !== VILLAGE_ROAD_PAVING_ID) return null;
    const { feet } = pavedRoadPosition(world, x, 9, z);
    const point = [x + .5, feet, z + .5];
    if (collides(world, ...point) || !collides(world, point[0], feet - .025, point[2])) return null;
    route.push(Object.freeze(point));
  }
  return Object.freeze(route);
}

export function openSaffroncupStreetGuard(ports, world) {
  const route = readSaffroncupPatrol(world);
  if (!route) return null;
  return openWorkplaceCitizen({ ...ports, placement: saffroncupStreet, reference: saffroncupStreetReceipt,
    shifts: [route.slice(1), route.toReversed().slice(1)],
    displayName: 'Saffroncup Street Guard', appearance: 'aw:leaf-weaver', biome: 'desert', workplace: 'saffroncup-street-guard',
    registryGeneration: 'civ-host-fixture-saffroncup-street-guard', stepHeight: .6, watchHostiles: true,
    assignment: { id: 'citizen:saffroncup-street:42:guard', occupation: 'street-guard', home: route[0],
      eastStation: route.at(-1), placement: saffroncupStreet.digest },
    intents: { travel: ['patrol-east', 'patrol-west'], rest: ['watch-east', 'watch-west'] },
  });
}
