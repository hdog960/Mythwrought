import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { priceQuote } from '../../src/age-of-discovery/commerce-quote.mjs';
import { deliveryStockForPolicy, forestLumberyardStockPolicy, merchantRestockQuantity } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { combinedVillagePlacementScope } from '../../src/civilization/service-placement.mjs';
import { forestLumberyardSource as source, receiveForestLumberyardTown, verifyForestLumberyardPurchase } from './forest-lumberyard-town.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
/** The only two native pairs reviewed for this yard: Moonroot and Elderreach. */
export const reviewedForestLumberyardPairs = Object.freeze({
  'civ:surface-v1:167826651:-3:-4': '96436e6497a4f59ec6fbad41bfc5489343f1c94f32fb1863fc824b1ba0c5d1bd',
  'civ:surface-v1:27051:-4:-2': 'fcc182b1612abda7f588227e63e0629d6f8e1250d0555266a8a9dc436bca3d38',
});
const authenticated = new Map(); // Pinned bytes always give the same site, road and worker route.

/** Hunter's approved terms, applied by the stock rules to the offer in the sale's own ledger. */
function approvedTerms(offer) {
  const ware = { canonicalId: source.canonicalId, itemId: 'artifice:material:splitwood-slat', capacity: 8 };
  assert.deepEqual({ ...deliveryStockForPolicy(forestLumberyardStockPolicy) }, ware, 'The stock lumber policy differs from the approved ware');
  assert.deepEqual([offer.merchantId, offer.placementVersion, offer.itemId, offer.currencyRef, offer.stockPolicyRevision, offer.stockCapacity, offer.stock],
    [source.canonicalId, source.sourceVersion, ware.itemId, 'adventure:coin', forestLumberyardStockPolicy, ware.capacity, 0], 'The sale used a different offer');
  const price = side => priceQuote({ ...offer, side, quantity: 1, revision: 0, stock: 1 }, () => true).totalUnits;
  assert.deepEqual([price('buy'), price('sell')], [120, 80], 'The approved price is 120 to buy and 80 to sell');
  assert.deepEqual([1, 8, 9].map(day => merchantRestockQuantity(offer, 0, day - 1, day)), [1, 1, 0], 'The approved supply is one slat per workday, eight in all');
  return ware;
}

/** Owner intake for this exact original and role. Both reviewed Towns must hold their own native pair, installed sale, Save and offline recovery. */
export async function verifyReviewedForestLumberyard({ entry, prefab, sites, readArtifact }) {
  assert.deepEqual([entry.canonicalId, entry.sourceVersion, entry.biome, entry.role, entry.classes, sha(JSON.stringify(entry.placement)), entry.source],
    [source.canonicalId, source.sourceVersion, source.biome, 'lumber-worker', [source.settlement], source.placementContractSha256,
      { path: source.path, blob: source.blob }], 'Only the exact Forest Lumberyard may use the lumber worker role');
  assert.equal(prefab.subject.role, entry.role);
  assert.deepEqual(sites.map(({ scope }) => scope.site).sort(), Object.keys(reviewedForestLumberyardPairs).sort(), 'Both reviewed Forest Towns are required, once each');
  const read = async pin => {
    const bytes = await readArtifact(pin);
    assert.ok(bytes && sha(bytes) === pin, 'Reviewed artifact is missing or changed: ' + pin);
    return Buffer.from(bytes);
  };
  const pins = [];
  for (const { scope, evidence } of sites) {
    const pairSha256 = reviewedForestLumberyardPairs[scope.site], pair = await read(pairSha256);
    if (!authenticated.has(pairSha256)) authenticated.set(pairSha256, receiveForestLumberyardTown(pair, { pairSha256 }));
    const received = authenticated.get(pairSha256), { plot, placementSha256, pavedStageSha256 } = received;
    assert.deepEqual([scope.seed, scope.generator, scope.classification, scope.biome, scope.origin, scope.turns, scope.placementAuthority, scope.servicePath,
      scope.placementSha256, scope.pavingSha256, evidence.bearing.artifactSha256, evidence.road.artifactSha256],
    [received.scope.seed, received.scope.generator, source.settlement, source.biome, plot.origin, plot.turns, 'ordinary', 'ordinary',
      placementSha256, pavedStageSha256, pairSha256, pairSha256], 'The site receipt differs from its native pair');

    const [reportSha256, ...others] = ['gameplay', 'settingsSave', 'offlineRecovery'].map(check => evidence[check]?.artifactSha256);
    assert.ok(others.every(pin => pin === reportSha256), 'The sale, Save and offline recovery must come from one installed run');
    const report = JSON.parse(await read(reportSha256));
    assert.equal(report.manifestSha256, scope.runtimeDependenciesSha256, 'The site receipt names a different build than its installed run');
    const ledger = (await read(report.warm.ledgerSha256)).toString(), row = JSON.parse(ledger), [placed, paved] = row.receipts;
    const { worldId, profileId, generation } = combinedVillagePlacementScope(received.scope);
    assert.deepEqual([JSON.parse(row.scope), placed.request.evidence, paved.request.evidence], [[worldId, profileId, generation],
      villagePlacementReceiptReference(received.scope, placementSha256, 'placement'), villagePlacementReceiptReference(received.scope, pavedStageSha256, 'road')],
    'The ledger belongs to a different site');
    assert.deepEqual(readVillageCohortPlacements(placed.request.evidence, placed.outcome), [plot], 'The ledger placed a different building');
    verifyForestLumberyardPurchase({ report, ledger, received, terms: approvedTerms(JSON.parse(row.state).merchantOffer.terms) });
    pins.push(reportSha256, report.warm.ledgerSha256, pairSha256);
  }
  return pins;
}
