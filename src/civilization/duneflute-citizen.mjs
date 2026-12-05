import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const placement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:180:3:3', seed: 180, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  digest: '81a9678f99ade55a5b9a7f296e1203b7068f2843794e12a441e9591a33901f59',
});
export const dunefluteInnkeeperReference = villagePlacementReceiptReference(
  placement.scope, placement.digest, 'extension', 'duneflute-residence');
const tavern = Object.freeze({
  canonicalId: 'r1:tavern:desert:large:002',
  sourceVersion: 'bc09cf4463eb94efe17346a5394f074f1a596462af9dcf7a8cdbe5944ca40b04',
  origin: Object.freeze([2532, 12, 2703]),
  turns: 0,
});
// Walk the clear side of the original taproom door before turning toward
// the ledger counter in the arrival room.
const route = [
  [12.6, 1, 14.5], [12.6, 1, 13.5], [12.6, 1, 12.5], [12.6, 1, 11.5], [12.6, 1, 10.5], [12.6, 1, 9.5],
  [12.6, 1, 8.5], [12.6, 1, 7.5], [12.6, 1, 6.5], [12.6, 1, 5.5], [11.5, 1, 5.5], [10.5, 1, 5.5],
];
export const dunefluteWorkdayCourse = Object.freeze(route.map(point =>
  Object.freeze(point.map((coordinate, axis) => coordinate + tavern.origin[axis]))));
const shifts = Object.freeze([Object.freeze(dunefluteWorkdayCourse.slice(1)),
  Object.freeze(dunefluteWorkdayCourse.slice(0, -1).reverse())]);

export function openDunefluteInnkeeper(ports) {
  const buildings = readVillageExtensionPlacements(dunefluteInnkeeperReference, ports.placementReceipt?.outcome);
  if (!buildings?.some(building => building.canonicalId === tavern.canonicalId &&
      building.sourceVersion === tavern.sourceVersion && building.turns === tavern.turns &&
      building.origin.every((coordinate, axis) => coordinate === tavern.origin[axis]))) return null;
  return openWorkplaceCitizen({ ...ports, placement, reference: dunefluteInnkeeperReference, shifts,
    displayName: 'Duneflute Innkeeper', appearance: 'aw:seed-trader', biome: 'desert', workplace: 'duneflute',
    registryGeneration: 'civ-host-fixture-duneflute-innkeeper',
    assignment: { id: 'citizen:duneflute:180:innkeeper', occupation: 'innkeeper',
      home: dunefluteWorkdayCourse[0], counter: dunefluteWorkdayCourse.at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-ledger', 'walk-to-taproom'], rest: ['staff-ledger', 'rest-in-taproom'] },
  });
}
