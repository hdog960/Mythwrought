import { createPlayerTreatment } from '../age-of-integration/player-health-lifecycle.mjs';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const scope = { site: 'civ:surface-v1:27193:-2:-4', seed: 27193, generator: WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR };
const digest = '990c7049c2b2edd5526eccd4334af02846e254e6f19ad1c6ad37ba8563e3dfe9';
const placementReference = villagePlacementReceiptReference(scope, digest);
const pavingReference = villagePlacementReceiptReference(scope, '9617b12d022b4e16e1d84fdf3618b51dd9a98c30dcd683b3de1c0d59aade2dfb', 'road');
const pavingRoute = villagePlacementReceiptRoute(pavingReference);
const canonicalId = 'r4:healers-house:temperate:medium:01';
const sourceVersion = '95a5f967619ca2426bafbf546e3797b785eb384672bc62efd0841353a2457e9e';
const origin = [-1094, 9, -2697];
const healerId = 'citizen:temperate-town:27193:-2:-4:garden-court-healer';

// The original waiting area and examination suite connect through this route in the reviewed pose.
const course = [
  [-1083.5, 11, -2680.5], [-1083.5, 11, -2681.5], [-1082.5, 11, -2681.5], [-1081.5, 11, -2681.6],
  [-1080.5, 11, -2681.5], [-1079.5, 11, -2681.5], [-1078.5, 11, -2681.5], [-1077.5, 11, -2681.5],
];
const patientPoint = [-1079, 11, -2682];
const fixtures = [
  [-1076, 12, -2677, 159], [-1078, 12, -2677, 159], [-1089, 12, -2677, 159], [-1091, 12, -2677, 159],
  [-1074, 12, -2682, 159], [-1093, 12, -2682, 159], [-1083, 11, -2678, 171], [-1085, 11, -2678, 172],
];

export async function openReviewedTemperateTownClinic({ indexedDB, storage, getWorld, readPlayer, readCitizen, isCurrent }, receipts) {
  const world = getWorld();
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator || !isCurrent()) return null;
  const { placement, paving } = receipts ?? {};
  if (placement?.revision !== 1 || placement.claim !== scope.site ||
      placement.request?.source !== 'civ:placement' || placement.request.evidence !== placementReference ||
      paving?.revision !== 2 || paving.claim !== pavingRoute.claim || paving.request?.source !== pavingRoute.source ||
      paving.request.evidence !== pavingReference || paving.outcome !== pavingReference) return null;
  const plots = readVillageCohortPlacements(placementReference, placement.outcome);
  const plot = plots?.find(candidate => candidate.canonicalId === canonicalId);
  if (plot?.sourceVersion !== sourceVersion || plot.turns !== 2 ||
      !plot.origin.every((coordinate, axis) => coordinate === origin[axis])) return null;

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

  return Object.freeze({ citizen, readTreatment, createTreatment });
}
