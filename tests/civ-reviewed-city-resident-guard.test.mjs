import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { villageCohortPlacementOutcome, villagePlacementReceiptReference, villagePlacementStageScope }
  from '../src/civilization/placement-stage.mjs';
import { openReviewedDesertCityResidents } from '../src/civilization/reviewed-desert-city-residents.mjs';

test('reviewed city residents require the exact paired receipts and an intact original home', async () => {
  const bundle = new URL('../docs/developer-checkpoints/parallel/civilization/v55-desert-city-32231-native-stage.json.gz', import.meta.url);
  const { placement, paved } = JSON.parse(gunzipSync(readFileSync(bundle)));
  const scope = villagePlacementStageScope(placement);
  const digest = value => createHash('sha256').update(value).digest('hex');
  const placementRef = villagePlacementReceiptReference(scope, digest(placement));
  const pavingRef = villagePlacementReceiptReference(scope, digest(paved), 'road');
  const receipts = {
    placement: { claim: scope.site, revision: 1, request: { source: 'civ:placement', evidence: placementRef },
      outcome: villageCohortPlacementOutcome(placementRef, placement) },
    paving: { claim: scope.site + ':road', revision: 2, request: { source: 'civ:road', evidence: pavingRef },
      outcome: pavingRef },
  };
  let homeInspections = 0;
  const world = {
    seed: scope.seed,
    base: { generationProfile: { generator: scope.generator } },
    pack5Layer: { cell() { homeInspections++; return null; } },
  };
  const ports = { getWorld: () => world, isCurrent: () => true };
  const invalid = [
    { ...receipts, paving: null },
    { ...receipts, placement: { ...receipts.placement, claim: 'foreign' } },
    { ...receipts, placement: { ...receipts.placement, outcome: placementRef } },
    { ...receipts, paving: { ...receipts.paving, outcome: placementRef } },
    { ...receipts, paving: { ...receipts.paving, revision: 3 } },
  ];
  for (const pair of invalid) assert.deepEqual(await openReviewedDesertCityResidents(ports, pair), []);
  assert.deepEqual(await openReviewedDesertCityResidents({ ...ports, isCurrent: () => false }, receipts), []);
  assert.equal(homeInspections, 0);
  assert.deepEqual(await openReviewedDesertCityResidents(ports, receipts), []);
  assert.equal(homeInspections, 20);
});
