import assert from 'node:assert/strict';
import test from 'node:test';
import { openSettlementCatalogOffer } from '../src/civilization/settlement-catalog-offer.mjs';

const site = { id: 'civ:surface-v1:180:4:-2', biome: 'temperate', classification: 'village' };
const sourceVersion = 'd'.repeat(64);
function catalogFor(categories, scope = site, size = 'small') {
  const entries = categories.map((category, index) => {
    const canonicalId = ['r1', category, scope.biome, size, index].join(':');
    return { canonicalId, category, sourceVersion, size, biome: scope.biome, settlements: [scope.classification],
      placement: { canonicalId, sourceVersion } };
  });
  return { query: () => entries, get: id => entries.find(entry => entry.canonicalId === id), planPlacement() {} };
}

test('an approved house-only settlement cannot satisfy procedural village composition', () => {
  const catalog = catalogFor(Array(8).fill('house'));
  const host = { catalog, site, isGeographicallyEligible: () => true };
  assert.equal(openSettlementCatalogOffer(host).ok, true);
  assert.deepEqual(openSettlementCatalogOffer({ ...host, requireFunctionalComposition: true }), {
    ok: false, state: 'insufficient-settlement-functions', missing: ['agriculture', 'rural-production', 'local-service'],
  });
});

test('a bounded procedural offer allocates essential functions before residential infill', () => {
  const catalog = catalogFor(['house', 'house', 'house', 'house', 'bakery', 'greenhouse', 'tavern', 'general-store']);
  const host = { catalog, site, requireFunctionalComposition: true,
    isGeographicallyEligible: entry => entry.category !== 'tavern' };
  const offer = openSettlementCatalogOffer(host);
  assert.ok(offer.ok);
  const selected = [];
  const categories = [];
  for (let index = 0; index < offer.count; index++) {
    const [first] = offer.candidates(index, selected, 1);
    assert.ok(first);
    categories.push(first.category);
    selected.push(first.canonicalId);
  }
  assert.deepEqual(categories.slice(0, 4), ['house', 'greenhouse', 'bakery', 'general-store']);
  assert.deepEqual(offer.missingFunctions(selected), []);
  assert.deepEqual(offer.missingFunctions(selected.slice(0, 2)), ['rural-production', 'local-service']);
});

test('an ordinary village preserves its seeded count when the current catalog is too small', () => {
  const catalog = catalogFor(['house', 'house', 'house', 'greenhouse', 'bakery', 'tavern']);
  const host = { catalog, site, isGeographicallyEligible: () => true, requireFunctionalComposition: true };
  assert.equal(openSettlementCatalogOffer(host).count, 6);
  assert.deepEqual(openSettlementCatalogOffer({ ...host, preserveBuildingCount: true }), {
    ok: false, state: 'insufficient-eligible-buildings', eligible: 6, minimum: 6, selectedCount: 8,
  });
  const fullCatalog = catalogFor(['house', 'house', 'house', 'house', 'greenhouse', 'bakery', 'tavern', 'stable']);
  assert.equal(openSettlementCatalogOffer({ ...host, catalog: fullCatalog, preserveBuildingCount: true }).count, 8);
});

test('a crowded role keeps a place for another building category within the same probe limit', () => {
  const small = catalogFor(['house', 'house', 'house', 'house', 'bakery', 'tavern', 'greenhouse',
    ...Array(96).fill('farm-barn')]).query();
  const medium = catalogFor(Array(8).fill('farm-barn'), site, 'medium').query();
  const entries = [...small, ...medium];
  const catalog = { query: () => entries, get: id => entries.find(entry => entry.canonicalId === id),
    planPlacement() {} };
  const offer = openSettlementCatalogOffer({ catalog, site, requireFunctionalComposition: true,
    isGeographicallyEligible: () => true });
  assert.ok(offer.ok);
  const selected = [offer.candidates(0, [], 1)[0].canonicalId];
  const full = offer.candidates(1, selected);
  assert.ok(full.findIndex(entry => entry.category === 'greenhouse') >= 16);
  const bounded = offer.candidates(1, selected, 16);
  assert.equal(bounded.length, 16);
  assert.equal(new Set(bounded).size, 16);
  assert.equal(bounded[0], full[0]);
  assert.ok(bounded.some(entry => entry.category === 'greenhouse'));
  assert.deepEqual(new Set(bounded.map(entry => entry.size)), new Set(['small', 'medium']));
  assert.deepEqual(offer.candidates(1, selected, 16), bounded);
});

test('towns offer lodging and specialized trade while cities reserve education and government', () => {
  const town = { id: 'civ:surface-v1:180:3:3', biome: 'desert', classification: 'town' };
  const city = { id: 'civ:surface-v1:2026:-3:-2', biome: 'temperate', classification: 'city' };
  const examples = [
    [town, 12, ['house', 'market-square', 'inn', 'blacksmith', 'jeweler']],
    [city, 20, ['house', 'market-square', 'stonemason', 'civic-hall', 'library', 'temple']],
  ];
  for (const [scope, minimum, roles] of examples) {
    const catalog = catalogFor([...roles, ...Array(minimum).fill('house')], scope, 'medium');
    const offer = openSettlementCatalogOffer({ catalog, site: scope, requireFunctionalComposition: true,
      isGeographicallyEligible: () => true });
    assert.ok(offer.ok);
    const selected = [];
    for (const category of roles) {
      const [candidate] = offer.candidates(selected.length, selected, 1);
      assert.equal(candidate.category, category);
      selected.push(candidate.canonicalId);
    }
    assert.deepEqual(offer.missingFunctions(selected), []);
    assert.ok(offer.count >= minimum);
  }
});
