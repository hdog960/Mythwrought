import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const placement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:19:3:4', seed: 19, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  digest: 'cef09b3fcc22670e475cf648eeec9e9d0b0e23d0261d9a6b1f02484eda842df4',
});
const extension = 'desert-town-fourth-service';
export const sunshaleAttendantReference = villagePlacementReceiptReference(placement.scope, placement.digest, 'extension', extension);
const temple = Object.freeze({
  canonicalId: 'r2:temple:desert:small:03',
  sourceVersion: 'd5e3680e2e4f388ac9e639deddfb076de5eea070258547847331330bea515ff0',
  origin: Object.freeze([2737, 11, 3610]),
  turns: 1,
});
// The original attendant chamber and five-lamp court connect through the
// authored east opening at local [23, 2, 21].
const localCourse = [
  [28, 24], [27, 24], [26, 24], [25, 24], [25, 23], [25, 22], [24, 22], [24, 21], [23, 21], [22, 21],
  [21, 21], [20, 21], [20, 20], [19, 20], [18, 20], [17, 20], [16, 20], [16, 19], [16, 18], [16, 17],
];
const orient = tradePlacementTransform({ extents: { x: 36, z: 36 } }, temple);
export const sunshaleAttendantCourse = Object.freeze(localCourse.map(([x, z]) =>
  Object.freeze(orient([x + .5, 2, z + .5], 0))));
const shifts = Object.freeze([Object.freeze(sunshaleAttendantCourse.slice(1)),
  Object.freeze(sunshaleAttendantCourse.slice(0, -1).reverse())]);
const court = sunshaleAttendantCourse.at(-1);
const landmark = Object.freeze({ id: 'sunshale-court', label: 'Sunshale Court of the Five Lamps',
  point: Object.freeze(court.map(Math.floor)) });

export function readSunshaleCourt(receipt) {
  const buildings = readVillageExtensionPlacements(sunshaleAttendantReference, receipt?.outcome);
  return buildings?.some(building => building.canonicalId === temple.canonicalId &&
      building.sourceVersion === temple.sourceVersion && building.turns === temple.turns &&
      building.origin.every((coordinate, axis) => coordinate === temple.origin[axis])) ? landmark : null;
}

export function openSunshaleAttendant(ports) {
  if (!readSunshaleCourt(ports.placementReceipt)) return null;
  const home = sunshaleAttendantCourse[0];
  return openWorkplaceCitizen({ ...ports, placement, reference: sunshaleAttendantReference, shifts,
    displayName: 'Sunshale Attendant', appearance: 'aw:root-archivist', biome: 'desert', workplace: 'sunshale',
    registryGeneration: 'civ-host-fixture-sunshale-attendant',
    assignment: { id: 'citizen:sunshale:19:attendant', occupation: 'temple-attendant', home, court,
      placement: placement.digest },
    intents: { travel: ['walk-to-lamp-court', 'walk-to-attendant-chamber'], rest: ['attend-lamp-court', 'rest-in-chamber'] },
  });
}
