import { openM2World, planM2WorldChoice } from '../manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { openReviewedBoundedSettlementCatalog } from './bounded-building-source.mjs';
import { matchesReviewedSettlementDraft, prepareReviewedCombinedSettlementRegion } from './combined-settlement-region.mjs';
import { reviewedSettlementReservationKey, villagePlacementWitnessKey } from './placement-owner.mjs';
import { readVillagePlacementSave } from './placement-save-repair.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { buildReviewedHearthOverlay } from './reviewed-hearth-overlay.mjs';
import { inspectCombinedVillagePlacement, readCombinedVillagePlacementReceipt, recoverReviewedVillagePlacement } from './service-placement.mjs';

const reviewedSettlements = new Map([
  [180, { directory: 'seed180-snow', read: () => import('../../assets/civilization/seed180-snow/review.mjs') }],
  [42, { directory: 'seed42', read: () => import('../../assets/civilization/seed42/review.mjs') }],
  [-88, { directory: 'negative88-temperate', read: () => import('../../assets/civilization/negative88-temperate/review.mjs') }],
  [-743, { directory: 'negative743-woodland', read: () => import('../../assets/civilization/negative743-woodland/review.mjs') }],
  [19, { directory: 'seed19-town', read: () => import('../../assets/civilization/seed19-town/review.mjs') }],
]);

function reviewedSettlementFor(seed, generator) {
  if (generator === WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR) return reviewedSettlements.get(seed);
}

/** Call only after the original new-world save has been verified. */
export function reserveNewReviewedSettlement(storage, seed, generator) {
  if (!reviewedSettlementFor(seed, generator)) return;
  const key = reviewedSettlementReservationKey(seed);
  if (storage.getItem(key) !== null) throw Error('New settlement reservation already exists');
  storage.setItem(key, generator);
  if (storage.getItem(key) !== generator) throw Error('New settlement reservation could not be saved');
}

async function openReview(seed, generator) {
  const catalog = reviewedSettlementFor(seed, generator);
  if (!catalog) return null;
  const directory = new URL('../../assets/civilization/' + catalog.directory + '/', import.meta.url);
  const { review } = await catalog.read();
  return review?.scope.seed === seed && review.scope.generator === generator ? { directory, review } : null;
}

async function matchesReviewedSave(storage, seed, review) {
  const bytes = new TextEncoder().encode(JSON.stringify(readVillagePlacementSave(storage, seed, review)));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('') === review.priorSaveSha256;
}

async function fetchCompressedSource(url, options) {
  const response = await fetch(url.href + '.gz', options);
  return response.ok && response.body ? new Response(response.body.pipeThrough(new DecompressionStream('gzip'))) : response;
}

export async function recoverNewReviewedSettlement(host) {
  const resolved = await openReview(host.seed, host.generator);
  if (!resolved) return;
  const { review } = resolved;
  return recoverReviewedVillagePlacement({ ...host, verifyReview: ({ scope, record, pavingRecord }) =>
    matchesReviewedSettlementDraft(review, { scope, record, roadRecord: pavingRecord }) });
}

export async function readReviewedSettlementReceipts({ indexedDB, seed, generator, verifyCurrent }) {
  const resolved = await openReview(seed, generator);
  if (!resolved || !verifyCurrent()) return null;
  const { scope, placementSha256, pavedStageSha256 } = resolved.review;
  const placement = villagePlacementReceiptReference(scope, placementSha256);
  const paving = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  const read = reference => readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: verifyCurrent });
  const receipts = await Promise.all([read(placement), read(paving)]);
  if (!verifyCurrent() || !receipts.every((result, index) => result?.ok && result.replayed === true && result.receipt.revision === index + 1))
    return null;
  return { scope, placement: receipts[0].receipt, paving: receipts[1].receipt };
}

/** Build the reviewed settlement from untouched native terrain before the first play lease. */
export async function placeNewReviewedSettlement({ storage, indexedDB, seed, generator, verifyCurrent }) {
  const resolved = await openReview(seed, generator);
  if (!resolved) return;
  const { directory, review } = resolved;
  const native = mountainV8Storage(storage);
  const current = () => verifyCurrent() === true && native.getItem(reviewedSettlementReservationKey(seed)) === generator;
  const state = await inspectCombinedVillagePlacement({ indexedDB, identity: review.scope, isCurrent: current });
  if (!state.ok || state.state !== 'empty') return state;
  if (!current() || native.getItem(villagePlacementWitnessKey(seed)) !== null || !await matchesReviewedSave(native, seed, review))
    return { ok: false, state: 'unverified-prior-save' };
  if (!current()) return { ok: false, state: 'selection-changed' };

  const { world, source } = openM2World(native, planM2WorldChoice(String(seed)));
  if (source !== 'primary' || world.base.generationProfile?.generator !== generator) return;
  const { createBuildingCatalog, buildHearthsDoorSuccessor } = await import('../../assets/civilization/seed42/catalog-runtime.mjs');
  const reviewed = await openReviewedBoundedSettlementCatalog(directory, {
    expectedBuilderHead: review.builderHead, expectedScope: review.scope,
    expectedIndexBytes: review.indexBytes, expectedIndexSha256: review.indexSha256,
    expectedApprovalBytes: review.approvalBytes, expectedApprovalSha256: review.approvalSha256,
    createBuildingCatalog, fetchGeometry: fetchCompressedSource,
  });
  if (!current()) return;
  const [, , , regionX, regionZ] = review.scope.site.split(':').map(Number);
  const poses = new Map(review.selection.map(plot => [plot.canonicalId, plot]));
  const { district } = review;
  let index = 0;
  const prepared = await prepareReviewedCombinedSettlementRegion({
    storage, indexedDB, getWorld: () => world, regionX, regionZ, reviewed, verifyWriteAuthority: current,
    isGeographicallyEligible: entry => poses.has(entry.canonicalId), candidatesPerPlot: poses.size,
    isReserved: (x, z) => !!district && (x < district.minX || x >= district.minX + district.size ||
      z < district.minZ || z >= district.minZ + district.size),
    buildHearthsDoorSuccessor: blueprint => buildReviewedHearthOverlay(blueprint,
      poses.get(blueprint.id)?.sourceVersion, review, buildHearthsDoorSuccessor),
    plotOptions(entry) {
      if (entry.canonicalId !== review.selection[index]?.canonicalId) return { centers: [] };
      const { origin: [x, y, z], turns } = poses.get(entry.canonicalId);
      const [width, , depth] = entry.placement.dimensions;
      const hearth = entry.canonicalId.startsWith('r1:');
      return { centers: [[x + Math.floor((turns % 2 ? depth : width) / 2), y,
        z + Math.floor((turns % 2 ? width : depth) / 2)]], radius: 2, stride: 2,
      supportApproach: hearth, tradeApproach: !hearth };
    },
    verifyPlot(entry, { plan }) {
      const expected = poses.get(entry.canonicalId);
      if (expected.turns !== plan.turns || expected.origin.some((value, axis) => value !== plan.origin[axis])) return false;
      index++;
      return true;
    },
  });
  if (prepared.state !== 'ready') return prepared;
  return prepared.place();
}
