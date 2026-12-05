import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const placement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:180:-3:0', seed: 180, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  digest: '6ff450dd830043414fba2f851cad0e8b202ed1d52a2819d069f946d0eed357ef',
});
export const frostmugInnkeeperReference = villagePlacementReceiptReference(placement.scope, placement.digest, 'extension', 'frostmug-hearth');
const tavern = Object.freeze({
  canonicalId: 'r1:tavern:snow:small:001',
  sourceVersion: 'b8c5ce3276c99413493356438de6e5253a12f94e4fec4a924802919c099f4224',
  origin: Object.freeze([-1830, 8, 425]),
  turns: 0,
});
const landmark = Object.freeze({
  id: 'frostmug-hearth', label: 'Frostmug Hearth', point: Object.freeze([-1825, 9, 427]), floor: BLOCK.WOOD,
});

// The serving station and back table share the original taproom floor.
const route = [
  [8.5, 1, 5.5], [7.5, 1, 5.5], [6.5, 1, 5.5], [5.5, 1, 5.5],
  [4.5, 1, 5.5], [3.5, 1, 5.5], [3.5, 1, 4.5], [3.5, 1, 3.5],
];
export const frostmugWorkdayCourse = Object.freeze(route.map(point =>
  Object.freeze(point.map((coordinate, axis) => coordinate + tavern.origin[axis]))));
const shifts = Object.freeze([Object.freeze(frostmugWorkdayCourse.slice(1)),
  Object.freeze(frostmugWorkdayCourse.slice(0, -1).reverse())]);

export function readFrostmugVisit(receipt) {
  if (receipt?.claim !== placement.scope.site + ':extension:frostmug-hearth' ||
      receipt.request?.source !== 'civ:extension' || receipt.request.evidence !== frostmugInnkeeperReference) return null;
  const buildings = readVillageExtensionPlacements(frostmugInnkeeperReference, receipt.outcome);
  return buildings?.some(building => building.canonicalId === tavern.canonicalId &&
    building.sourceVersion === tavern.sourceVersion && building.turns === tavern.turns &&
    building.origin.every((coordinate, axis) => coordinate === tavern.origin[axis])) ? landmark : null;
}

export function openFrostmugInnkeeper(ports) {
  if (!readFrostmugVisit(ports.placementReceipt)) return null;
  return openWorkplaceCitizen({ ...ports, placement, reference: frostmugInnkeeperReference, shifts,
    displayName: 'Frostmug Innkeeper', appearance: 'aw:seed-trader', biome: 'snow', workplace: 'frostmug',
    registryGeneration: 'civ-host-fixture-frostmug-innkeeper',
    assignment: { id: 'citizen:frostmug:180:innkeeper', occupation: 'innkeeper',
      home: frostmugWorkdayCourse[0], counter: frostmugWorkdayCourse.at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-counter', 'walk-to-back-table'], rest: ['serve-at-counter', 'rest-at-back-table'] },
  });
}
