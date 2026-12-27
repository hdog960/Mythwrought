import { createPlayerTreatment } from '../age-of-integration/player-health-lifecycle.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator } from '../environment-ground.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { waterImmersion } from '../physics.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../world-height.mjs';
import { inspectVillageWorkplaces, openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { settlementRegionContains } from './site-discovery.mjs';
import { gardenCourtWard } from './temperate-town-clinic.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { fitAuthoredWorkerDoorway } from './worker-doorway-course.mjs';

const { canonicalId, sourceVersion, course, patient, fixtures } = gardenCourtWard;
const biome = 'temperate', turns = 0, healerAppearance = 'aw:canopy-healer';
// Hazelspan's signed ward keeps its own owner and health record.
const signedTown = 'civ:surface-v1:27193:-2:-4';
const doorway = Object.freeze({ at: Object.freeze([9, 2, 6]), facing: 'east', plannedClosure: 'pack2:020' });

/** The exact frozen original and the one placement contract an ordinary Temperate Town may hold. */
export const ordinaryGardenCourtSource = Object.freeze({ canonicalId, sourceVersion, turns, biome, role: 'healer', settlement: 'town',
  placementContractSha256: '89127a6285348c0d70551745c31ac2d6c6b0628059b5ac0b4e4af949a8b9c6ed' });
export const ordinaryGardenCourtWorkday = Object.freeze({
  canonicalId, sourceVersion, turns, key: 'garden-court-infirmary', extents: Object.freeze({ x: 22, z: 22 }),
  building: 'Garden-Court Infirmary', displayName: 'Garden-Court Healer', occupation: 'healer', appearance: healerAppearance,
  routeOffset: course, publicCell: patient, publicShift: 0, floor: BLOCK.WOOD,
  fixtures: Object.freeze([...fixtures.map(([x, y, z, numericId]) => ({ at: [x, y, z], numericId, orientation: 0 })),
    ...[2, 3].map(y => ({ at: [9, y, 6], numericId: 67, orientation: 1, pack2: true, open: true }))]),
  intents: Object.freeze({ travel: ['walk-to-treatment', 'return-to-waiting'], rest: ['staff-treatment', 'staff-waiting'] }),
});
const isExactPlot = plot => plot?.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === turns;
export const includesOrdinaryGardenCourt = plots => plots?.some(isExactPlot) === true;

const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)))),
  byte => byte.toString(16).padStart(2, '0')).join('');

function isCommittedStage(scope, sha256, receipt, kind) {
  if (!/^[a-f0-9]{64}$/.test(sha256 ?? '')) return false;
  const reference = villagePlacementReceiptReference(scope, sha256, kind), { source, claim } = villagePlacementReceiptRoute(reference);
  return receipt?.request?.evidence === reference && receipt.request.source === source && receipt.claim === claim &&
    Number.isSafeInteger(receipt.revision) && receipt.revision > 0 && (kind !== 'road' || receipt.outcome === reference);
}

/** Read one live ordinary Temperate Town that already holds this exact infirmary, its road and its Town approval. It plans and approves nothing. */
export async function readOrdinaryGardenCourtCustody({ world, receipts, roads, catalog, isCurrent } = {}) {
  const { scope, placement, paving, placementSha256, pavedStageSha256 } = receipts ?? {};
  if (isCurrent?.() !== true || scope?.generator !== generator || world?.seed !== scope.seed ||
      world.base?.generationProfile?.generator !== generator || scope.site === signedTown || settlementClassForSite(scope.site) !== 'town' ||
      !isCommittedStage(scope, placementSha256, placement, 'placement') || !isCommittedStage(scope, pavedStageSha256, paving, 'road') ||
      paving.revision !== placement.revision + 1) return null;
  const [seed, regionX, regionZ] = scope.site.split(':').slice(2).map(Number);
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome), plot = plots?.find(isExactPlot);
  if (seed !== scope.seed || !plot || !settlementRegionContains(regionX, regionZ, plot.origin[0], plot.origin[2]) ||
      plots.some(row => row.canonicalId.split(':')[2] !== biome)) return null;
  const entry = catalog?.get?.(canonicalId);
  if (entry?.canonicalId !== canonicalId || entry.sourceVersion !== sourceVersion || entry.category !== 'healers-house' || entry.biome !== biome ||
      entry.size !== 'medium' || !entry.settlements?.includes('town') ||
      await digest(entry.placement) !== ordinaryGardenCourtSource.placementContractSha256 || !isCurrent()) return null;
  const isPaved = cell => {
    const at = typeof cell === 'string' && /^-?\d+,-?\d+,-?\d+$/.test(cell) ? cell.split(',').map(Number) : null;
    return at?.every(Number.isSafeInteger) && settlementRegionContains(regionX, regionZ, at[0], at[2]) &&
      world.get(...at) === VILLAGE_ROAD_PAVING_ID && world.getPack2State?.(...at)?.id === VILLAGE_ROAD_PAVING_ID;
  };
  return Array.isArray(roads) && roads.some(isPaved) ? Object.freeze({ plot, placementSha256, pavedStageSha256 }) : null;
}

/** The authored waiting-to-examination walk through its real open door, or null when a wall, floor, fixture or leaf differs. */
export function inspectOrdinaryGardenCourtRoute(world, plot) {
  const healer = ELDERWOOD_WORKERS.find(({ id }) => id === healerAppearance)?.species;
  if (!healer || !isExactPlot(plot) || !Array.isArray(plot.origin)) return null;
  const at = tradePlacementTransform(ordinaryGardenCourtWorkday, plot);
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
  const fitted = fitAuthoredWorkerDoorway(world, { local: course, doorway, turns: plot.turns, at, playerAt: point => at(point, 0),
    check: ([x, feet, z]) => query.grounded([x, feet, z], healer.body) && !collides(world, x, feet, z) &&
      collides(world, x, feet - .002, z) && waterImmersion(world, { x, feet, z }) === 0 });
  if (!fitted) return null;
  const contract = Object.freeze({ ...ordinaryGardenCourtWorkday,
    routeOffset: fitted.map(point => point.map((value, axis) => value - plot.origin[axis])) });
  return inspectVillageWorkplaces(world, [plot], [contract]).length === 1 ? contract : null;
}

/** Open the stock healer, their saved workday and the staffed treatment at one ordinary Temperate Town. */
export async function openOrdinaryGardenCourt(ports, receipts, { roads, catalog } = {}) {
  const world = ports?.getWorld?.(), isCurrent = () => ports?.isCurrent?.() === true && ports.getWorld() === world;
  const custody = await readOrdinaryGardenCourtCustody({ world, receipts, roads, catalog, isCurrent });
  const contract = custody && inspectOrdinaryGardenCourtRoute(world, custody.plot);
  if (!contract) return null;
  const [owner] = await openVillageWorkplaces({ ...ports, isCurrent }, receipts, { biome, contracts: [contract] });
  if (!owner || !isCurrent()) return null;
  const { citizen } = owner;
  const observe = () => isCurrent() && ports.canTrade?.() === true &&
    ['active', 'idle'].includes(ports.readCitizen(citizen.id)?.actor?.state) ? owner.observe() : null;
  // The same evidence the signed ward records: this healer, at this site, beside this patient.
  function readTreatment() {
    const visit = observe();
    return visit && { clinic: canonicalId, sourceVersion, healerId: citizen.id, registrationRevision: citizen.registrationRevision,
      placement: custody.placementSha256, sourceRevision: visit.sourceRevision, point: visit.point };
  }
  function createTreatment({ scope, actorId, isPresent }) {
    if (typeof isPresent !== 'function') throw new TypeError('A current patient in the world health owner is required');
    return createPlayerTreatment({ scope, actorId, source: 'civ:garden-court-aid', observe: readTreatment, isPresent });
  }
  return Object.freeze({ citizen, observe, readTreatment, createTreatment, healthSite: receipts.scope.site, label: contract.displayName,
    ward: Object.freeze({ namespace: 'ordinary-temperate-town', name: 'Garden-Court' }) });
}
