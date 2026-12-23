import assert from 'node:assert/strict';
import { openSettlementCatalogOffer } from '../../src/civilization/settlement-catalog-offer.mjs';
import { settlementClassAtRegion } from '../../src/civilization/site-discovery.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder] = process.argv.slice(2);
assert.ok(builder, 'Pass the pinned Builder checkout');
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const scopes = [
  { id: 'civ:surface-v1:180:4:-2', biome: 'temperate', classification: 'village' },
  { id: 'civ:surface-v1:180:3:3', biome: 'desert', classification: 'town' },
  { id: 'civ:surface-v1:2026:-3:-2', biome: 'temperate', classification: 'city' },
];
const policies = {
  village: { min: 6, max: 8, weights: { small: 80, medium: 20, large: 0 } },
  town: { min: 12, max: 16, weights: { small: 15, medium: 70, large: 15 } },
  city: { min: 20, max: 30, weights: { small: 0, medium: 60, large: 40 } },
};
const absent = entry => assert.fail('The original unapproved catalog should never pass an entry to geography');
for (const site of scopes) {
  assert.deepEqual(openSettlementCatalogOffer({ catalog: inherited, site, isGeographicallyEligible: absent }),
    { ok: false, state: 'insufficient-eligible-buildings', eligible: 0, minimum: policies[site.classification].min });
}

// Keep synthetic authorizations inside a disposable metadata test. The exact
// Builder catalog above is always queried with its committed admission state.
const [site] = scopes;
const testRows = inherited.query({ biome: site.biome }).map(entry => ({ ...entry,
  settlements: ['village', 'town', 'city'],
  placement: { canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion },
}));
const mapped = new Map(testRows.map(entry => [entry.canonicalId, entry]));
let lastPlan;
const catalog = {
  query: ({ biome }) => testRows.filter(entry => entry.biome === biome),
  get: id => mapped.get(id),
  planPlacement(id, request, terrain) { lastPlan = { id, ...request, terrain }; return { ok: false, reason: 'terrain-fixture' }; },
};
const geography = entry => !['harbor', 'lighthouse'].includes(entry.category);
const offer = openSettlementCatalogOffer({ catalog, site, isGeographicallyEligible: geography });
const initial = offer.candidates(0, []);
assert.ok(initial.length > 0);
const rejectedGeography = testRows.filter(entry => !geography(entry) && entry.size !== 'large');
assert.ok(rejectedGeography.length > 0);
assert.ok(initial.every(entry => geography(entry) && entry.size !== 'large'));
assert.deepEqual(offer.candidates(0, []), initial, 'An unchanged site reproduces its offer');
assert.ok(initial.slice(0, 16).every(entry => entry.size === initial[0].size));
const bounded = offer.candidates(0, [], 16);
assert.equal(bounded.length, 16);
assert.deepEqual(bounded.slice(0, 15), initial.slice(0, 15));
assert.notEqual(bounded[15].size, bounded[0].size);
assert.ok(initial.includes(bounded[15]));
assert.deepEqual(offer.candidates(0, [], 1), initial.slice(0, 1));
assert.deepEqual(offer.candidates(0, [], 0), []);
assert.deepEqual(offer.candidates(0, [], initial.length), initial);
const temple = initial.find(entry => entry.category === 'temple');
const firstHouse = initial.find(entry => entry.category === 'house');
const next = offer.candidates(2, [temple.canonicalId, firstHouse.canonicalId]);
assert.ok(next.some(entry => entry.category === 'house'));
assert.ok(next.every(entry => entry.category !== 'temple' && entry.canonicalId !== firstHouse.canonicalId));
const secondTemple = initial.find(entry => entry.category === 'temple' && entry.canonicalId !== temple.canonicalId);
assert.deepEqual(offer.candidates(2, [temple.canonicalId, secondTemple.canonicalId]), []);

const pose = { origin: [3427, 7, -1057], turns: 0 }, terrain = Object.freeze({ site: site.id });
assert.equal(offer.plan(undefined, pose, terrain), null);
assert.equal(offer.plan({ ...firstHouse }, pose, terrain), null);
assert.deepEqual(offer.plan(firstHouse, pose, terrain), { ok: false, reason: 'terrain-fixture' });
assert.deepEqual(lastPlan, { id: firstHouse.canonicalId, version: firstHouse.sourceVersion,
  settlement: site.classification, ...pose, terrain });

const counts = Object.fromEntries(Object.keys(policies).map(name => [name, { small: 0, medium: 0, large: 0 }]));
const measured = Object.fromEntries(Object.keys(policies).map(name => [name, 0]));
for (let rx = 0; rx < 256; rx++) {
  const classification = settlementClassAtRegion(180, rx, -8);
  const testSite = { id: 'civ:surface-v1:180:' + rx + ':-8', biome: site.biome, classification };
  const local = openSettlementCatalogOffer({ catalog, site: testSite, isGeographicallyEligible: geography });
  const { min, max } = policies[classification];
  assert.ok(local.count >= min && local.count <= max);
  for (let index = 0; index < local.count; index++) {
    counts[classification][local.preferredSize(index)]++;
    measured[classification]++;
  }
}
for (const [classification, { weights }] of Object.entries(policies)) {
  assert.ok(measured[classification] > 200);
  for (const [size, expected] of Object.entries(weights)) {
    if (expected === 0) assert.equal(counts[classification][size], 0);
    else assert.ok(Math.abs(counts[classification][size] * 100 / measured[classification] - expected) < 8);
  }
}
console.log(JSON.stringify({ builderHead, originalCatalogAdmissions: 0, deterministicMetadataFixture: true,
  repeatedNonHouseTypeExcluded: true, differentHousesRetained: true, forwardedExactCatalogPlan: true,
  boundedSizeFallback: { limit: 16, preferredAttempts: 15, eligibleFallback: bounded[15].size, preferred: bounded[0].size },
  rejectedGeography: rejectedGeography.length,
  preferredSizes: counts, draws: measured }, null, 2));
