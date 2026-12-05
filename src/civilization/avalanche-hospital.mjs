import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { housePositions } from './hearth-materializer.mjs';
import { readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const placement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:-743:3:4', seed: -743, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  digest: 'a0e7d5eb9f9ced8cfe2e2d32636d4cb2ff12b3e0e050d7972456a45fe36d3173',
});
const extension = 'snow-district-infirmary';
export const avalancheHospitalReference = villagePlacementReceiptReference(placement.scope, placement.digest, 'extension', extension);
export const avalancheHospitalCitizenId = 'citizen:avalanche-field-hospital:-743:healer';
const landmark = Object.freeze({ id: 'avalanche-field-hospital', label: 'Avalanche Field Hospital', point: Object.freeze([2805, 13, 3449]) });
const canonicalId = 'r4:healers-house:snow:medium:01';
const sourceVersion = 'f5654e160395cad937d5ff7e5d638368097dbe771819088442c9ad5a8ec43495';
const origin = Object.freeze([2794, 11, 3425]);
const footprint = Object.freeze({ width: 24, depth: 27 });
// The authored waiting area connects to treatment through its open east door.
const localCourse = [
  [12.5, 2, 5.5], [12.5, 2, 6.5], [11.5, 2, 6.5], [10.5, 2, 6.6], [9.5, 2, 6.5],
  [8.5, 2, 6.5], [7.5, 2, 6.5], [6.5, 2, 6.5], [5.5, 2, 6.5],
];

export function readAvalancheHospitalWorkday(receipt) {
  if (receipt?.request?.source !== 'civ:extension' || receipt.claim !== placement.scope.site + ':extension:' + extension ||
      receipt.request.evidence !== avalancheHospitalReference) return null;
  const plots = readVillageExtensionPlacements(avalancheHospitalReference, receipt.outcome);
  const plot = plots?.at(-1);
  if (plots?.length !== 4 || plot.canonicalId !== canonicalId || plot.sourceVersion !== sourceVersion || plot.turns !== 2 ||
      !plot.origin.every((coordinate, axis) => coordinate === origin[axis])) return null;
  const { playerAt } = housePositions({ original: { footprint } }, { ...plot, entrances: [{ facing: 'south' }] });
  const course = Object.freeze(localCourse.map(point => Object.freeze(playerAt(point))));
  return Object.freeze({ landmark, course, treatmentPoint: Object.freeze(course.at(-2).map(Math.floor)) });
}

export function openAvalancheHospitalHealer(ports, { course }) {
  return openWorkplaceCitizen({ ...ports, placement, reference: avalancheHospitalReference,
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    displayName: 'Avalanche Field Healer', appearance: 'aw:canopy-healer', biome: 'snow', workplace: 'avalanche-field-hospital',
    registryGeneration: 'civ-host-fixture-avalanche-healer',
    assignment: { id: avalancheHospitalCitizenId, occupation: 'healer', home: course[0], treatment: course.at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-treatment', 'walk-to-waiting-area'], rest: ['staff-treatment', 'staff-waiting-area'] },
  });
}

export function readAvalancheTreatment({ getWorld, readPlayer, readHealer, isCurrent, point }) {
  const pose = readPlayer();
  if (!pose?.onGround || Math.floor(pose.x) !== point[0] || Math.floor(pose.z) !== point[2] || !isCurrent()) return null;
  const healer = readHealer();
  if (healer?.id !== avalancheHospitalCitizenId || healer.intent !== 'staff-treatment' || !healer.actor?.grounded) return null;
  return observeGroundedService({ getWorld, readPlayer, isCurrent, point, floor: BLOCK.WOOD,
    source: { healerId: healer.id, registrationRevision: healer.registrationRevision, placement: placement.digest } })?.read() ?? null;
}
