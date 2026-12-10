import { review } from '../../assets/civilization/seed42/review.mjs';
import { openM2World, planM2WorldChoice } from '../manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY } from '../seeds.mjs';
import { openReviewedBoundedSettlementCatalog } from './bounded-building-source.mjs';
import { matchesReviewedSettlementDraft, prepareReviewedCombinedSettlementRegion } from './combined-settlement-region.mjs';
import { villagePlacementWitnessKey } from './placement-owner.mjs';
import { readVillagePlacementSave } from './placement-save-repair.mjs';
import { recoverReviewedVillagePlacement } from './service-placement.mjs';

async function matchesReviewedSave(storage, seed) {
  const bytes = new TextEncoder().encode(JSON.stringify(readVillagePlacementSave(storage, seed, review)));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('') === review.priorSaveSha256;
}

async function fetchCompressedSource(url, options) {
  const response = await fetch(url.href + '.gz', options);
  return response.ok && response.body ? new Response(response.body.pipeThrough(new DecompressionStream('gzip'))) : response;
}

export function recoverNewReviewedCity(host) {
  if (host.seed !== review.scope.seed || host.generator !== review.scope.generator) return;
  return recoverReviewedVillagePlacement({ ...host, verifyReview: ({ scope, record, pavingRecord }) =>
    matchesReviewedSettlementDraft(review, { scope, record, roadRecord: pavingRecord }) });
}

/** Build the reviewed city from untouched native terrain before the first play lease. */
export async function placeNewReviewedCity({ storage, indexedDB, seed, generator, verifyCurrent }) {
  if (seed !== review.scope.seed || generator !== review.scope.generator) return;
  const native = mountainV8Storage(storage);
  const current = () => verifyCurrent() && native.getItem(SELECTED_SEED_KEY) === String(seed);
  if (!current() || native.getItem(villagePlacementWitnessKey(seed)) !== null || !await matchesReviewedSave(native, seed)) return;
  if (!current()) return;

  const { world, source } = openM2World(native, planM2WorldChoice(String(seed)));
  if (source !== 'primary' || world.base.generationProfile?.generator !== generator) return;
  const { createBuildingCatalog, buildHearthsDoorSuccessor } = await import('../../assets/civilization/seed42/catalog-runtime.mjs');
  const reviewed = await openReviewedBoundedSettlementCatalog(new URL('../../assets/civilization/seed42/', import.meta.url), {
    expectedBuilderHead: review.builderHead, expectedScope: review.scope,
    expectedIndexBytes: review.indexBytes, expectedIndexSha256: review.indexSha256,
    expectedApprovalBytes: review.approvalBytes, expectedApprovalSha256: review.approvalSha256,
    createBuildingCatalog, fetchGeometry: fetchCompressedSource,
  });
  if (!current()) return;
  const [, , , regionX, regionZ] = review.scope.site.split(':').map(Number);
  const poses = new Map(review.selection.map(plot => [plot.canonicalId, plot]));
  let index = 0;
  const prepared = await prepareReviewedCombinedSettlementRegion({
    storage, indexedDB, getWorld: () => world, regionX, regionZ, reviewed, verifyWriteAuthority: current,
    isGeographicallyEligible: entry => poses.has(entry.canonicalId), candidatesPerPlot: poses.size,
    buildHearthsDoorSuccessor: blueprint => blueprint.placements.some(cell => cell.role === 'door')
      ? buildHearthsDoorSuccessor(blueprint) : { original: blueprint, staticPlacements: blueprint.placements, doors: [] },
    plotOptions(entry) {
      if (entry.canonicalId !== review.selection[index]?.canonicalId) return { centers: [] };
      const { origin: [x, y, z], turns } = poses.get(entry.canonicalId);
      const [width, , depth] = entry.placement.dimensions;
      const trade = entry.canonicalId.startsWith('r2:');
      return { centers: [[x + Math.floor((turns % 2 ? depth : width) / 2), y,
        z + Math.floor((turns % 2 ? width : depth) / 2)]], radius: 2, stride: 2,
      supportApproach: !trade, tradeApproach: trade };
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
