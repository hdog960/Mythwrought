import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { housePositions } from './hearth-materializer.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference,
  villagePlacementReceiptRoute } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const signedHospitals = [
  { seed: -743, region: [3, 4], origin: [2794, 11, 3425], turns: 2, facing: 'south', count: 4,
    digest: 'a0e7d5eb9f9ced8cfe2e2d32636d4cb2ff12b3e0e050d7972456a45fe36d3173', extension: 'snow-district-infirmary' },
  { seed: 19777, region: [7, 5], origin: [5750, 7, 4342], turns: 0, facing: 'north', count: 2,
    digest: '5d028939a1f62cdf1b93741b7c310870fce7ec83a0321484d1d63ef9505a2981' },
].map(({ seed, region, origin, turns, facing, count, digest, extension }) => {
  const scope = Object.freeze({ site: 'civ:surface-v1:' + [seed, ...region].join(':'), seed,
    generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR });
  const reference = villagePlacementReceiptReference(scope, digest, extension ? 'extension' : undefined, extension);
  return Object.freeze({ placement: Object.freeze({ scope, digest }), reference, origin: Object.freeze(origin), turns, facing, count,
    readPlots: extension ? readVillageExtensionPlacements : readVillageCohortPlacements,
    citizenId: 'citizen:avalanche-field-hospital:' + seed + ':healer' });
});
export const { reference: avalancheHospitalReference, citizenId: avalancheHospitalCitizenId } = signedHospitals[0];
const landmarkId = 'avalanche-field-hospital';
const canonicalId = 'r4:healers-house:snow:medium:01';
const sourceVersion = 'f5654e160395cad937d5ff7e5d638368097dbe771819088442c9ad5a8ec43495';
const footprint = Object.freeze({ width: 24, depth: 27 });
// The authored waiting area connects to treatment through its open east door.
const localCourse = [
  [12.5, 2, 5.5], [12.5, 2, 6.5], [11.5, 2, 6.5], [10.5, 2, 6.6], [9.5, 2, 6.5],
  [8.5, 2, 6.5], [7.5, 2, 6.5], [6.5, 2, 6.5], [5.5, 2, 6.5],
];

export function readAvalancheHospitalWorkday(receipt) {
  const hospital = signedHospitals.find(({ reference }) => reference === receipt?.request?.evidence);
  if (!hospital) return null;
  const { placement, reference, origin, turns, facing, count, readPlots, citizenId } = hospital;
  const { source, claim } = villagePlacementReceiptRoute(reference);
  if (receipt.request.source !== source || receipt.claim !== claim) return null;
  const plots = readPlots(reference, receipt.outcome);
  const plot = plots?.at(-1);
  if (plots?.length !== count || plot?.canonicalId !== canonicalId || plot.sourceVersion !== sourceVersion || plot.turns !== turns ||
      !plot.origin.every((coordinate, axis) => coordinate === origin[axis])) return null;
  const { playerAt } = housePositions({ original: { footprint } }, { ...plot, entrances: [{ facing }] });
  const course = Object.freeze(localCourse.map(point => Object.freeze(playerAt(point))));
  const point = Object.freeze(playerAt([12.5, 2, 2.5]).map(Math.floor));
  const landmark = Object.freeze({ id: landmarkId, label: 'Avalanche Field Hospital', point });
  return Object.freeze({ landmark, placement, reference, citizenId, course, treatmentPoint: Object.freeze(course.at(-2).map(Math.floor)) });
}

export function openAvalancheHospitalHealer(ports, { course, placement, reference, citizenId }) {
  return openWorkplaceCitizen({ ...ports, placement, reference,
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    displayName: 'Avalanche Field Healer', appearance: 'aw:canopy-healer', biome: 'snow', workplace: 'avalanche-field-hospital',
    registryGeneration: 'civ-host-fixture-avalanche-healer',
    assignment: { id: citizenId, occupation: 'healer', home: course[0], treatment: course.at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-treatment', 'walk-to-waiting-area'], rest: ['staff-treatment', 'staff-waiting-area'] },
  });
}

export function readAvalancheTreatment({ getWorld, readPlayer, readHealer, isCurrent }, { treatmentPoint: point, citizenId, placement }) {
  const pose = readPlayer();
  if (!pose?.onGround || Math.floor(pose.x) !== point[0] || Math.floor(pose.z) !== point[2] || !isCurrent()) return null;
  const healer = readHealer();
  if (healer?.id !== citizenId || healer.intent !== 'staff-treatment' || !healer.actor?.grounded) return null;
  return observeGroundedService({ getWorld, readPlayer, isCurrent, point, floor: BLOCK.WOOD,
    source: { healerId: healer.id, registrationRevision: healer.registrationRevision, placement: placement.digest } })?.read() ?? null;
}
