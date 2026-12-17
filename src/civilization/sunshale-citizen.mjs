import { privateCivilizationActor } from '../age-of-integration/private-inventory-ports.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { review as generatedVillage } from '../../assets/civilization/seed27051-desert-village/review.mjs';
import { review as extendedVillage } from '../../assets/civilization/seed27070-desert-village/review.mjs';
import { review as sporeWorldVillage } from '../../assets/civilization/seed27193-desert-village/review.mjs';
import { review as rootMazeWorldVillage } from '../../assets/civilization/seed27193-v52-desert-village/review.mjs';
import { review as gleamstepEcologyVillage } from '../../assets/civilization/seed27206-v55-desert-village/review.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const placement = Object.freeze({
  scope: Object.freeze({ site: 'civ:surface-v1:19:3:4', seed: 19, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR }),
  digest: 'cef09b3fcc22670e475cf648eeec9e9d0b0e23d0261d9a6b1f02484eda842df4',
});
const extension = 'desert-town-fourth-service';
export const sunshaleAttendantReference = villagePlacementReceiptReference(placement.scope, placement.digest, 'extension', extension);
const generatedVillageReferences = new Set([generatedVillage, extendedVillage, sporeWorldVillage, rootMazeWorldVillage, gleamstepEcologyVillage].map(review =>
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
function planWorkday(plot) {
  const orient = tradePlacementTransform({ extents: { x: 36, z: 36 } }, plot);
  return Object.freeze(localCourse.map(([x, z]) => Object.freeze(orient([x + .5, 2, z + .5], 0))));
}

export const sunshaleAttendantCourse = planWorkday(temple);
const label = 'Sunshale Court of the Five Lamps';

function readLegacyWorkday(receipt) {
  const buildings = readVillageExtensionPlacements(sunshaleAttendantReference, receipt?.outcome);
  if (!buildings?.some(building => matchesTemple(building) && building.turns === temple.turns &&
      building.origin.every((coordinate, axis) => coordinate === temple.origin[axis]))) return null;
  return { placement, reference: sunshaleAttendantReference, course: sunshaleAttendantCourse,
    markerId: 'sunshale-court', citizenId: 'citizen:sunshale:19:attendant', workplace: 'sunshale' };
}

const matchesTemple = plot => plot.canonicalId === temple.canonicalId && plot.sourceVersion === temple.sourceVersion;
export const hasOrdinarySunshale = plots => plots.some(matchesTemple);

export function readCatalogSunshale(scope, catalog) {
  if (scope.generator !== WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR || settlementClassForSite(scope.site) !== 'village') return null;
  return catalog?.query({ biome: 'desert', category: 'temple', settlement: 'village' }).find(matchesTemple) ?? null;
}

// These exact reviewed v120 pairs share the original course, not service authority.
export const copperfoldSunshaleSite = 'civ:surface-v1:1467945716:-1:-1';
const copperfold = Object.freeze({
  site: copperfoldSunshaleSite, seed: 1467945716, generator: WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR,
  origin: Object.freeze([-415, 12, -417]),
  placement: '07d0d36719e0610f1d933e54102c053f84e9628f132466a6daa7e927d88faf4f',
  paving: '2089feacc4b79445679a1b3022b7ae755c84edcaccd02c7b9957c12eba7d293f',
});

const secondVillage = Object.freeze({
  site: 'civ:surface-v1:1417612859:-3:2', seed: 1417612859, generator: WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR,
  origin: Object.freeze([-2058, 10, 1853]),
  placement: '363a1d1c4b21cdc4f341905ee0f804139f05bf4351fdfaa30f21e2965f483b3a',
  paving: '51dc065e37cdc00ce1d291800b3ede4d63c3b1d7fc87af520e27e351725441d2',
});
const ordinaryBindings = new Map([copperfold, secondVillage].map(binding => [binding.site, binding]));

function reviewedOrdinarySunshaleBinding(scope) {
  const binding = ordinaryBindings.get(scope?.site);
  return binding && scope.seed === binding.seed && scope.generator === binding.generator ? binding : null;
}

export const isReviewedOrdinarySunshaleScope = scope => reviewedOrdinarySunshaleBinding(scope) !== null;

function exactReceipt(receipt, revision, claim, source, evidence) {
  const request = receipt?.request;
  return receipt?.revision === revision && receipt.claim === claim && request?.actorId === privateCivilizationActor &&
    request.attemptId === claim && request.source === source && request.sourceRevision === '0' &&
    request.expectedRevision === revision - 1 && request.evidence === evidence;
}

function permitsOrdinarySunshale({ receipts, world, isCurrent, catalogEntry } = {}, receipt, plot) {
  if (!receipts?.scope || isCurrent?.() !== true || receipts.placement !== receipt) return false;
  const { scope, placementSha256, pavedStageSha256, paving } = receipts;
  const { site, seed, generator } = scope;
  if (world?.seed !== seed || world.base?.generationProfile?.generator !== generator || plot.turns !== temple.turns) return false;
  const binding = reviewedOrdinarySunshaleBinding(scope);
  if (binding && (placementSha256 !== binding.placement || pavedStageSha256 !== binding.paving ||
      !plot.origin.every((coordinate, axis) => coordinate === binding.origin[axis]))) return false;
  if (catalogEntry) {
    if (!matchesTemple(catalogEntry) || catalogEntry.biome !== 'desert' || catalogEntry.category !== 'temple' ||
        settlementClassForSite(site) !== 'village' || generator !== WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR ||
        !catalogEntry.placement?.orientations?.includes(plot.turns)) return false;
  } else if (!binding) return false;
  if (![placementSha256, pavedStageSha256].every(digest => /^[a-f0-9]{64}$/.test(digest))) return false;
  const placementRef = villagePlacementReceiptReference(scope, placementSha256);
  const roadRef = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  return exactReceipt(receipt, 1, site, 'civ:placement', placementRef) &&
    exactReceipt(paving, 2, site + ':road', 'civ:road', roadRef) && paving.outcome === roadRef &&
    planWorkday(plot).every(([x, y, z]) => world.get(Math.floor(x), y - 1, Math.floor(z)) === BLOCK.WOOD &&
      !collides(world, x, y, z) && collides(world, x, y - .002, z));
}

export function readSunshaleWorkday(receipt, ordinary) {
  const reference = receipt?.request?.evidence;
  if (reference === undefined || reference === sunshaleAttendantReference) return readLegacyWorkday(receipt);
  const plot = readVillageCohortPlacements(reference, receipt.outcome)?.find(matchesTemple);
  if (!plot) return null;
  const { site, seed, generator, digest } = JSON.parse(reference);
  if (generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR && !generatedVillageReferences.has(reference) &&
      !permitsOrdinarySunshale(ordinary, receipt, plot)) return null;
  const location = site.slice('civ:surface-v1:'.length);
  return { placement: { scope: { site, seed, generator }, digest }, reference, course: planWorkday(plot),
    markerId: 'sunshale-court-' + location.replaceAll(':', '-'), citizenId: 'citizen:sunshale:' + location + ':attendant',
    workplace: 'sunshale:' + location };
}

export function readSunshaleCourt(receipt, ordinary) {
  const workday = readSunshaleWorkday(receipt, ordinary);
  return workday ? Object.freeze({ id: workday.markerId, label,
    point: Object.freeze(workday.course.at(-1).map(Math.floor)) }) : null;
}

export function openSunshaleAttendant(ports) {
  const { ordinarySunshale } = ports;
  const workday = readSunshaleWorkday(ports.placementReceipt, ordinarySunshale);
  if (!workday) return null;
  const { placement, reference, course, citizenId, workplace } = workday;
  const strictOrdinary = Boolean(ordinarySunshale);
  if (strictOrdinary && ports.scopeToSite !== true) return null;
  const readRevision = strictOrdinary ? createMobSourceRevision(ordinarySunshale.world) : null;
  let revision = readRevision?.(), physical = true;
  function participates() {
    const next = readRevision();
    if (revision !== next) {
      revision = next;
      physical = Boolean(readSunshaleWorkday(ports.placementReceipt, ordinarySunshale));
    }
    return physical;
  }
  const shifts = Object.freeze([Object.freeze(course.slice(1)), Object.freeze(course.slice(0, -1).reverse())]);
  return openWorkplaceCitizen({ ...ports, placement, reference, shifts,
    displayName: 'Sunshale Attendant', appearance: 'aw:root-archivist', biome: 'desert', workplace,
    registryGeneration: ports.registryGeneration ?? 'civ-host-fixture-sunshale-attendant',
    ...(readRevision && { participates }),
    assignment: { id: citizenId, occupation: 'temple-attendant', home: course[0], court: course.at(-1),
      placement: placement.digest },
    intents: { travel: ['walk-to-lamp-court', 'walk-to-attendant-chamber'], rest: ['attend-lamp-court', 'rest-in-chamber'] },
  });
}
