import { createPlayerTreatment } from '../age-of-integration/player-health-lifecycle.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { waterImmersion } from '../physics.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { housePositions } from './hearth-materializer.mjs';
import { fitAuthoredWorkerDoorway } from './worker-doorway-course.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference,
  villagePlacementReceiptRoute } from './placement-stage.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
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
  return projectHospital(plot, facing, { placement, reference, citizenId });
}

// One projection of the exact original's authored waiting-to-treatment course, shared by the signed preview rows
// above and by the ordinary Snow City opener below.
function projectHospital(plot, facing, { placement, reference, citizenId }) {
  const { playerAt } = housePositions({ original: { footprint } }, { ...plot, entrances: [{ facing }] });
  const course = Object.freeze(localCourse.map(point => Object.freeze(playerAt(point))));
  const point = Object.freeze(playerAt([12.5, 2, 2.5]).map(Math.floor));
  const landmark = Object.freeze({ id: landmarkId, label: 'Avalanche Field Hospital', point });
  return Object.freeze({ landmark, placement, reference, citizenId, course, treatmentPoint: Object.freeze(course.at(-2).map(Math.floor)) });
}

export const snowHospitalSource = Object.freeze({ canonicalId, sourceVersion });
export const snowHospitalAid = 'civ:avalanche-hospital-aid';
const facings = ['north', 'east', 'south', 'west'];

/** Check the exact authored treatment course and patient cell without registering a worker. */
export function inspectPlacedSnowHospital(world, blueprint, plot) {
  if (blueprint?.id !== canonicalId || blueprint.type !== 'healers-house' ||
      plot?.canonicalId !== canonicalId || plot.sourceVersion !== sourceVersion ||
      ![0, 1].includes(plot.turns) || blueprint.bounds?.join() !== '24,10,27') return null;
  const { treatmentPoint } = projectHospital(plot, facings[plot.turns], {});
  const body = ELDERWOOD_WORKERS.find(q => q.id === 'aw:canopy-healer')?.species.body;
  if (!body) return null;
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const dryGrounded = ([x, feet, z]) => query.grounded([x, feet, z], body) &&
    waterImmersion(world, { x, feet, z }) === 0;
  if (world.get(treatmentPoint[0], treatmentPoint[1] - 1, treatmentPoint[2]) !== BLOCK.WOOD) return null;
  const { at, playerAt } = housePositions({ original: { footprint } },
    { ...plot, entrances: [{ facing: facings[plot.turns] }] });
  const doorway = blueprint.openings.find(row => row.kind === 'door' && row.at.join() === '10,2,6');
  if (doorway?.plannedClosure !== 'pack2:020' || doorway.facing !== 'east') return null;
  const fitted = fitAuthoredWorkerDoorway(world, { local: localCourse, doorway, turns: plot.turns, at, playerAt,
    check: point => dryGrounded(point) && query.volume(point, body) === 'clear' });
  return fitted && { course: fitted, treatmentPoint };
}

/** Workday for an ordinary Snow City that holds exactly one exact original; the signed preview keeps its own owner. */
export function readSnowCityHospitalWorkday({ scope, placementSha256 }, plots) {
  if (settlementClassForSite(scope?.site) !== 'city' || !/^[a-f0-9]{64}$/.test(placementSha256 ?? '') ||
      signedHospitals.some(hospital => hospital.placement.digest === placementSha256)) return null;
  const matches = (plots ?? []).filter(plot => plot.canonicalId === canonicalId);
  if (matches.length !== 1 || matches[0].sourceVersion !== sourceVersion || !facings[matches[0].turns]) return null;
  const owned = Object.freeze({ site: scope.site, seed: scope.seed, generator: scope.generator });
  return projectHospital(matches[0], facings[matches[0].turns], { placement: Object.freeze({ scope: owned, digest: placementSha256 }),
    reference: villagePlacementReceiptReference(owned, placementSha256), citizenId: scope.site + ':avalanche-field-hospital:healer' });
}

/**
 * The staffed-station treatment, in the shape the existing Garden-Court health owner takes. The registered healer,
 * at its saved revisions and on the treatment station, and a grounded patient on the treatment cell are both required.
 */
export function createSnowHospitalClinic({ getWorld, readPlayer, readCitizen, isCurrent }, citizen, workday) {
  const readHealer = () => {
    const status = readCitizen(citizen.id);
    const actor = status?.actor;
    return status?.registrationRevision === citizen.registrationRevision && status.placementRevision === citizen.placementRevision &&
      ['active', 'idle'].includes(actor?.state) &&
      Math.hypot(...actor.position.map((value, axis) => value - workday.course.at(-1)[axis])) <= .18 ? status : null;
  };
  const readTreatment = () => readAvalancheTreatment({ getWorld, readPlayer, readHealer, isCurrent }, workday);
  function createTreatment({ scope: healthScope, actorId, isPresent }) {
    if (typeof isPresent !== 'function') throw new TypeError('A current patient in the world health owner is required');
    return createPlayerTreatment({ scope: healthScope, actorId, source: snowHospitalAid, observe: readTreatment, isPresent });
  }
  return Object.freeze({ citizen, readTreatment, createTreatment, healthSite: workday.placement.scope.site,
    label: 'Avalanche Field Healer' });
}

/** Open the Avalanche Field Hospital healer at a verified ordinary Snow City placement. */
export async function openPlacedSnowHospital(ports, receipts, plots, catalog) {
  const authored = readSnowCityHospitalWorkday(receipts ?? {}, plots);
  const { placement } = receipts ?? {};
  if (!authored || !ports.isCurrent() || placement?.revision !== 1 || placement.claim !== receipts.scope.site ||
      placement.request?.source !== 'civ:placement' || placement.request.evidence !== authored.reference) return null;
  const { scope } = receipts, plot = plots.find(row => row.canonicalId === canonicalId);
  const world = ports.getWorld?.();
  if (!world) return null;
  const current = () => ports.isCurrent() && ports.getWorld() === world;
  const blueprint = await catalog?.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion });
  if (!blueprint || !current()) return null;
  const fitted = inspectPlacedSnowHospital(world, blueprint, plot);
  if (!fitted) return null;
  const workday = Object.freeze({ ...authored, course: fitted.course });
  const courseSignature = JSON.stringify(fitted.course);
  const revision = createMobSourceRevision(world);
  let lastRevision = revision(), clear = true;
  function participates() {
    if (!current()) return false;
    const observed = revision();
    if (observed !== lastRevision) {
      clear = JSON.stringify(inspectPlacedSnowHospital(world, blueprint, plot)?.course) === courseSignature;
      lastRevision = observed;
    }
    return clear && lastRevision === revision();
  }
  const citizen = await openWorkplaceCitizen({ ...ports, indexedDB: mountainV8DatabaseFactory(ports.indexedDB),
    isCurrent: current, participates,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator }, placement: workday.placement, placementReceipt: placement,
    reference: workday.reference, scopeToSite: true, workplace: scope.site + ':avalanche-field-hospital',
    registryGeneration: 'civ-snow-city-healer', displayName: 'Avalanche Field Healer', appearance: 'aw:canopy-healer', biome: 'snow',
    assignment: { id: workday.citizenId, occupation: 'healer', home: workday.course[0], treatment: workday.course.at(-1),
      placement: workday.placement.digest },
    shifts: [workday.course.slice(1), workday.course.slice(0, -1).reverse()],
    intents: { travel: ['walk-to-treatment', 'walk-to-waiting-area'], rest: ['staff-treatment', 'staff-waiting-area'] },
  });
  if (!citizen || !current()) return null;
  return createSnowHospitalClinic({ ...ports, isCurrent: participates }, citizen, workday);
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
