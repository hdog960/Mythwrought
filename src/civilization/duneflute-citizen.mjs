import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openReviewedTownServices } from './town-citizens.mjs';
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

function isOriginalTavern(building) {
  return building.canonicalId === tavern.canonicalId && building.sourceVersion === tavern.sourceVersion &&
    building.turns === tavern.turns && building.origin.every((coordinate, axis) => coordinate === tavern.origin[axis]);
}

function openInnkeeper(ports, authority, reference, workplace, registryGeneration) {
  return openWorkplaceCitizen({ ...ports, placement: authority, reference, shifts,
    displayName: 'Duneflute Innkeeper', appearance: 'aw:seed-trader', biome: 'desert', workplace, registryGeneration,
    assignment: { id: 'citizen:duneflute:180:innkeeper', occupation: 'innkeeper',
      home: dunefluteWorkdayCourse[0], counter: dunefluteWorkdayCourse.at(-1), placement: authority.digest },
    intents: { travel: ['walk-to-ledger', 'walk-to-taproom'], rest: ['staff-ledger', 'rest-in-taproom'] },
  });
}

export function openDunefluteInnkeeper(ports) {
  const buildings = readVillageExtensionPlacements(dunefluteInnkeeperReference, ports.placementReceipt?.outcome);
  if (!buildings?.some(isOriginalTavern)) return null;
  return openInnkeeper(ports, placement, dunefluteInnkeeperReference, 'duneflute', 'civ-host-fixture-duneflute-innkeeper');
}

const stockLandmark = Object.freeze({
  id: 'duneflute-tavern', label: 'Duneflute Caravan Tavern', point: Object.freeze([2542, 13, 2705]),
});

export function readCombinedDunefluteWorkday(placementReceipt) {
  const { scope } = placement;
  const reference = placementReceipt?.request?.evidence;
  if (placementReceipt?.claim !== scope.site || placementReceipt.request?.source !== 'civ:placement' ||
      typeof reference !== 'string') return null;
  const buildings = readVillageCohortPlacements(reference, placementReceipt.outcome);
  if (!buildings?.some(isOriginalTavern)) return null;
  const { digest } = JSON.parse(reference);
  if (reference !== villagePlacementReceiptReference(scope, digest)) return null;
  return { authority: { scope, digest }, reference, course: dunefluteWorkdayCourse, landmark: stockLandmark,
    citizenId: 'citizen:duneflute:180:innkeeper' };
}

export async function openCombinedDunefluteCitizens({ indexedDB, storage, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  const { site, seed, generator } = placement.scope;
  if (world?.seed !== seed || world.base?.generationProfile?.generator !== generator || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed, generator, site, verifyCurrent: current });
  const placementReceipt = receipts?.placement;
  const workday = readCombinedDunefluteWorkday(placementReceipt);
  if (!workday) return null;

  const [innkeeper, services] = await Promise.all([
    openInnkeeper({ indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
      scope: { worldId: 'world:' + seed, profileId: generator }, placementReceipt, isCurrent: current,
    }, workday.authority, workday.reference, 'duneflute:3:3', 'civ-duneflute-innkeeper:3:3').catch(() => null),
    openReviewedTownServices({ indexedDB, storage, getWorld, readPlayer, isCurrent: current }, receipts).catch(() => null),
  ]);
  if ((!innkeeper && !services) || !current()) return null;
  const citizens = innkeeper ? [innkeeper, ...(services?.citizens ?? [])] : services.citizens;
  const { id, label, point } = stockLandmark;
  function observe() {
    const pose = readPlayer();
    if (!innkeeper || pose?.onGround !== true || Math.floor(pose.x) !== point[0] || Math.floor(pose.z) !== point[2])
      return services?.observe() ?? null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point, floor: BLOCK.STONE,
      source: { id, label } })?.read() ?? null;
  }
  return { citizens, observe, readCounter: services?.readCounter };
}

const v120Scope = Object.freeze({
  site: 'civ:surface-v1:180:3:3', seed: 180, generator: 'mythwrought-world-ascension-v120',
});
const v120Placement = '83ee56081db7836378471072ea4a33c3fa3612aa2af452403fefa8d4af561289';
const v120Paving = '231476c362d96083088afad6bb5622f718ebffa500ae3bee393365c70431545d';

function matchesV120Scope(scope) {
  return scope?.site === v120Scope.site && scope.seed === v120Scope.seed && scope.generator === v120Scope.generator;
}

/** Check the contents of a candidate pair. Authority comes from the reviewed reader. */
export function readDunefluteV120Workday(receipts) {
  if (!matchesV120Scope(receipts?.scope) || receipts.placementSha256 !== v120Placement ||
      receipts.pavedStageSha256 !== v120Paving) return null;
  const reference = villagePlacementReceiptReference(v120Scope, v120Placement);
  const road = villagePlacementReceiptReference(v120Scope, v120Paving, 'road');
  const { placement: placed, paving } = receipts;
  if (!matchesReceipt(placed, reference, 'civ:placement', v120Scope.site, 1) ||
      !matchesReceipt(paving, road, 'civ:road', v120Scope.site + ':road', 2) ||
      paving.outcome !== road) return null;
  const plots = readVillageCohortPlacements(reference, placed.outcome);
  if (plots?.length !== 1 || !isOriginalTavern(plots[0])) return null;
  return {
    authority: { scope: v120Scope, digest: v120Placement }, reference,
    course: dunefluteWorkdayCourse, landmark: stockLandmark,
  };
}

function matchesReceipt(receipt, evidence, source, claim, revision) {
  const request = receipt?.request;
  return receipt?.claim === claim && receipt.revision === revision &&
    request?.actorId === 'civ-builder' && request.source === source &&
    request.sourceRevision === '0' && request.attemptId === claim &&
    request.expectedRevision === revision - 1 && request.evidence === evidence;
}

/** Read the reviewed v120 pair at the isolated site. */
export async function openReviewedDunefluteV120({ indexedDB, storage, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  const { seed, generator, site } = v120Scope;
  if (world?.seed !== seed || world.base?.generationProfile?.generator !== generator || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent() &&
    [2695, 2696, 2697].every(z => world.get(2542, 10, z) === 71);
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed, generator, site, verifyCurrent: current });
  const workday = readDunefluteV120Workday(receipts);
  if (!workday || !current()) return null;
  const ledger = world.pack5Layer?.cell([2541, 13, 2708]);
  if (ledger?.symbolicId !== 'pack5:086' || ledger.variant !== 'ledger-service' ||
      ledger.anchor?.join(',') !== '2541,13,2708') return null;

  const innkeeper = await openInnkeeper({
    indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
    scope: { worldId: 'world:' + seed, profileId: generator },
    placementReceipt: receipts.placement, isCurrent: current,
  }, workday.authority, workday.reference, 'duneflute:3:3:v120', 'civ-duneflute-innkeeper:3:3:v120');
  if (!innkeeper || !current()) return null;
  const { point, id, label } = workday.landmark;
  return { citizens: [innkeeper], observe: () => observeGroundedService({
    getWorld, readPlayer, isCurrent: current, point, floor: BLOCK.STONE, source: { id, label },
  })?.read() ?? null };
}
