import { review as cityReview } from '../../assets/civilization/negative88-temperate/review.mjs';
import { review as townReview } from '../../assets/civilization/seed27193-v55-temperate-town/review.mjs';
import { createPlayerTreatment } from '../age-of-integration/player-health-lifecycle.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { housePositions } from './hearth-materializer.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const canonicalId = 'r4:healers-house:temperate:medium:01';
const sourceVersion = '95a5f967619ca2426bafbf546e3797b785eb384672bc62efd0841353a2457e9e';
const currentTownReview = {
  ...townReview,
  scope: { ...townReview.scope, generator: 'mythwrought-world-ascension-v120' },
  placementSha256: 'b6b7c16eefa8971e6a97068a6b06b61865775d0922fae48be470ca2053232946',
  pavedStageSha256: '83f096a07342b5b7d737628944ea52b43e7f330b74c5f669f7eaa6318043c338',
};
const reviewedClinics = [
  { review: currentTownReview, healerId: 'citizen:temperate-town:27193:-2:-4:garden-court-healer' },
  { review: townReview, healerId: 'citizen:temperate-town:27193:-2:-4:garden-court-healer' },
  { review: cityReview, healerId: 'citizen:temperate-city:-88:3:1:garden-court-healer' },
];

// Original waiting-area-to-examination route and fixtures in building coordinates.
const originalCourse = [
  [11.5, 2, 5.5], [11.5, 2, 6.5], [10.5, 2, 6.5], [9.5, 2, 6.6],
  [8.5, 2, 6.5], [7.5, 2, 6.5], [6.5, 2, 6.5], [5.5, 2, 6.5],
];
const originalPatient = [6, 2, 6];
const originalFixtures = [
  [3, 3, 1, 159], [5, 3, 1, 159], [16, 3, 1, 159], [18, 3, 1, 159],
  [1, 3, 6, 159], [20, 3, 6, 159], [10, 2, 2, 171], [12, 2, 2, 172],
];

/** The authored ward in building coordinates, shared with ordinary Towns. */
export const gardenCourtWard = Object.freeze({ canonicalId, sourceVersion, course: originalCourse, patient: originalPatient, fixtures: originalFixtures });

export function readReviewedTemperateClinicPlan(seed, generator) {
  const approved = reviewedClinics.find(({ review: { scope } }) => seed === scope.seed && generator === scope.generator);
  if (!approved) return null;
  const { review: { scope, selection, placementSha256: digest, pavedStageSha256 }, healerId } = approved;
  const plot = selection.find(candidate => candidate.canonicalId === canonicalId && candidate.sourceVersion === sourceVersion);
  if (!plot) return null;
  const { at, playerAt } = housePositions({ original: { footprint: { width: 22, depth: 22 } } }, {
    ...plot, entrances: [{ facing: ['north', 'east', 'south', 'west'][plot.turns] }],
  });
  return { scope, digest, healerId, plot, course: originalCourse.map(playerAt), patientPoint: at(originalPatient),
    fixtures: originalFixtures.map(([x, y, z, id]) => [...at([x, y, z]), id]),
    placementReference: villagePlacementReceiptReference(scope, digest),
    pavingReference: villagePlacementReceiptReference(scope, pavedStageSha256, 'road') };
}

export async function openReviewedTemperateClinic({ indexedDB, storage, getWorld, readPlayer, readCitizen, isCurrent }, receipts) {
  const world = getWorld();
  if (!world || !isCurrent()) return null;
  const plan = readReviewedTemperateClinicPlan(world.seed, world.base?.generationProfile?.generator);
  if (!plan) return null;
  const { scope, digest, healerId, plot: expected, course, patientPoint, fixtures, placementReference, pavingReference } = plan;
  const pavingRoute = villagePlacementReceiptRoute(pavingReference);
  const { placement, paving } = receipts ?? {};
  if (placement?.revision !== 1 || placement.claim !== scope.site ||
      placement.request?.source !== 'civ:placement' || placement.request.evidence !== placementReference ||
      paving?.revision !== 2 || paving.claim !== pavingRoute.claim || paving.request?.source !== pavingRoute.source ||
      paving.request.evidence !== pavingReference || paving.outcome !== pavingReference) return null;
  const plots = readVillageCohortPlacements(placementReference, placement.outcome);
  const plot = plots?.find(candidate => candidate.canonicalId === canonicalId);
  if (plot?.sourceVersion !== sourceVersion || plot.turns !== expected.turns ||
      !plot.origin.every((coordinate, axis) => coordinate === expected.origin[axis])) return null;

  const current = () => getWorld() === world && isCurrent() &&
    fixtures.every(([x, y, z, id]) => world.manual14Layer?.get([x, y, z])?.numericId === id);
  const [home] = course, treatment = course.at(-1);
  const citizen = await openWorkplaceCitizen({
    indexedDB, storage, scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
    placement: { scope, digest }, placementReceipt: placement, reference: placementReference, isCurrent: current,
    registryGeneration: healerId, workplace: healerId, displayName: 'Garden-Court Healer',
    appearance: 'aw:canopy-healer', biome: 'temperate',
    assignment: { id: healerId, occupation: 'healer', home, treatment, placement: digest },
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    intents: { travel: ['walk-to-treatment', 'return-to-waiting'], rest: ['staff-treatment', 'staff-waiting'] },
  });
  if (!citizen || !current()) return null;

  function readTreatment() {
    const healer = readCitizen(healerId);
    const actor = healer?.actor;
    if (healer?.registrationRevision !== citizen.registrationRevision || healer.intent !== 'staff-treatment' ||
        actor?.grounded !== true || !['active', 'idle'].includes(actor.state) ||
        Math.hypot(...actor.position.map((coordinate, axis) => coordinate - treatment[axis])) > .18) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point: patientPoint, floor: BLOCK.WOOD,
      source: { clinic: canonicalId, sourceVersion, healerId, registrationRevision: healer.registrationRevision, placement: digest } })?.read() ?? null;
  }
  function createTreatment({ scope: healthScope, actorId, isPresent }) {
    if (typeof isPresent !== 'function') throw new TypeError('A current patient in the world health owner is required');
    return createPlayerTreatment({ scope: healthScope, actorId, source: 'civ:garden-court-aid',
      observe: readTreatment, isPresent });
  }

  return Object.freeze({ citizen, readTreatment, createTreatment, healthSite: scope.site });
}
