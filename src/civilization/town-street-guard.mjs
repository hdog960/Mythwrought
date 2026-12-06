import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR } from '../environment-ground.mjs';
import { collides } from '../voxel.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

export const townStreet = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:180:4:0', seed: 180, generator: WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR }),
  digest: '247f754912c17b95765201b709e4a8654cec9c39a19af07b61685a13d5cb08fb',
});
export const townStreetReceipt = villagePlacementReceiptReference(townStreet.scope, townStreet.digest, 'road');
const route = Object.freeze(Array.from({ length: 14 }, (_, index) => Object.freeze([3556.5 + index, 6.93017578125, 413.5])));
const shifts = [route.slice(1), route.toReversed().slice(1)];

export function openTownStreetGuard(ports, world) {
  // Authenticated placement can survive later player edits. Check the actual
  // patrol strip again before registering an actor on it.
  const pavement = ([x, y, z]) => world.get(Math.floor(x), Math.floor(y), Math.floor(z)) === VILLAGE_ROAD_PAVING_ID &&
    !collides(world, x, y, z) && collides(world, x, y - .025, z);
  if (!route.every(pavement)) return null;
  return openWorkplaceCitizen({ ...ports, placement: townStreet, reference: townStreetReceipt, shifts,
    displayName: 'Town Street Guard', appearance: 'aw:leaf-weaver', biome: 'meadow', workplace: 'town-street-guard',
    registryGeneration: 'civ-host-fixture-town-street-guard', stepHeight: .6, watchHostiles: true,
    assignment: { id: 'citizen:town-street:180:guard', occupation: 'street-guard', home: route[0],
      eastStation: route.at(-1), placement: townStreet.digest },
    intents: { travel: ['patrol-east', 'patrol-west'], rest: ['watch-east', 'watch-west'] },
  });
}
