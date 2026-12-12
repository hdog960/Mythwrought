import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { review as generatedVillage } from '../../assets/civilization/seed27051-desert-village/review.mjs';
import { review as extendedVillage } from '../../assets/civilization/seed27070-desert-village/review.mjs';
import { review as sporeWorldVillage } from '../../assets/civilization/seed27193-desert-village/review.mjs';
import { review as rootMazeWorldVillage } from '../../assets/civilization/seed27193-v52-desert-village/review.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const placement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:19:3:4', seed: 19, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  digest: 'cef09b3fcc22670e475cf648eeec9e9d0b0e23d0261d9a6b1f02484eda842df4',
});
const extension = 'desert-town-fourth-service';
export const sunshaleAttendantReference = villagePlacementReceiptReference(placement.scope, placement.digest, 'extension', extension);
const generatedVillageReferences = new Set([generatedVillage, extendedVillage, sporeWorldVillage, rootMazeWorldVillage].map(review =>
  villagePlacementReceiptReference(review.scope, review.placementSha256)));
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
const matchesTemple = plot => plot.canonicalId === temple.canonicalId && plot.sourceVersion === temple.sourceVersion;

/** Return the original chamber-to-court route for an exact Sunshale plot. */
export function planSunshaleWorkdayCourse(plot) {
  if (!plot || !matchesTemple(plot) || !Array.isArray(plot.origin) ||
      plot.origin.length !== 3 || !plot.origin.every(Number.isSafeInteger) || ![0, 1, 2, 3].includes(plot.turns)) return null;
  const orient = tradePlacementTransform({ extents: { x: 36, z: 36 } }, plot);
  return Object.freeze(localCourse.map(([x, z]) => Object.freeze(orient([x + .5, 2, z + .5], 0))));
}

export const sunshaleAttendantCourse = planSunshaleWorkdayCourse(temple);
const label = 'Sunshale Court of the Five Lamps';

function readLegacyWorkday(receipt) {
  const buildings = readVillageExtensionPlacements(sunshaleAttendantReference, receipt?.outcome);
  if (!buildings?.some(building => matchesTemple(building) && building.turns === temple.turns &&
      building.origin.every((coordinate, axis) => coordinate === temple.origin[axis]))) return null;
  return { placement, reference: sunshaleAttendantReference, course: sunshaleAttendantCourse,
    markerId: 'sunshale-court', citizenId: 'citizen:sunshale:19:attendant', workplace: 'sunshale' };
}

export function readSunshaleWorkday(receipt) {
  const reference = receipt?.request?.evidence;
  if (reference === undefined || reference === sunshaleAttendantReference) return readLegacyWorkday(receipt);
  const plot = readVillageCohortPlacements(reference, receipt.outcome)?.find(matchesTemple);
  if (!plot) return null;
  const { site, seed, generator, digest } = JSON.parse(reference);
  if (generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR && !generatedVillageReferences.has(reference)) return null;
  const location = site.slice('civ:surface-v1:'.length);
  return { placement: { scope: { site, seed, generator }, digest }, reference, course: planSunshaleWorkdayCourse(plot),
    markerId: 'sunshale-court-' + location.replaceAll(':', '-'), citizenId: 'citizen:sunshale:' + location + ':attendant',
    workplace: 'sunshale:' + location };
}

export function readSunshaleCourt(receipt) {
  const workday = readSunshaleWorkday(receipt);
  return workday ? Object.freeze({ id: workday.markerId, label,
    point: Object.freeze(workday.course.at(-1).map(Math.floor)) }) : null;
}

export function openSunshaleAttendant(ports) {
  const workday = readSunshaleWorkday(ports.placementReceipt);
  if (!workday) return null;
  const { placement, reference, course, citizenId, workplace } = workday;
  const shifts = Object.freeze([Object.freeze(course.slice(1)), Object.freeze(course.slice(0, -1).reverse())]);
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts,
    displayName: 'Sunshale Attendant', appearance: 'aw:root-archivist', biome: 'desert', workplace,
    registryGeneration: ports.registryGeneration ?? 'civ-host-fixture-sunshale-attendant',
    assignment: { id: citizenId, occupation: 'temple-attendant', home: course[0], court: course.at(-1),
      placement: placement.digest },
    intents: { travel: ['walk-to-lamp-court', 'walk-to-attendant-chamber'], rest: ['attend-lamp-court', 'rest-in-chamber'] },
  });
}
