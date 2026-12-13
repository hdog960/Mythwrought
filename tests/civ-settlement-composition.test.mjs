import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { commitExploredSettlement } from '../src/civilization/ordinary-settlement-generation.mjs';
import { describeOrdinarySettlementLocation, enableOrdinarySettlementSlot, readOrdinarySettlementIndex,
  storeOrdinarySettlementLocation } from '../src/civilization/ordinary-settlement-index.mjs';
import { villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { inspectSettlementCatalogCapacity, openSettlementCatalogOffer } from '../src/civilization/settlement-catalog-offer.mjs';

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

test('ordinary composition reserves original beds while preserving required working buildings', () => {
  const scope = { id: 'civ:surface-v1:1417612859:-3:2', biome: 'desert', classification: 'village' };
  const catalog = catalogFor(['house', 'house', 'house', 'house', 'greenhouse', 'bakery', 'tavern', 'temple'], scope);
  const host = { catalog, site: scope, isGeographicallyEligible: () => true, requireFunctionalComposition: true,
    preserveBuildingCount: true, residentCapacity: entry => entry.category === 'house' ? 2 : 0 };
  const offer = openSettlementCatalogOffer(host);
  assert.equal(offer.count, 7);
  const selected = [];
  for (let slot = 0; slot < offer.count; slot++) selected.push(offer.candidates(slot, selected, 1)[0].canonicalId);
  assert.equal(offer.placedHousing(selected), 8);
  assert.deepEqual(offer.missingFunctions(selected), []);
  assert.equal(selected.some(id => id.includes('temple')), false);
  const underCapacity = openSettlementCatalogOffer({ ...host, residentCapacity: () => 1 });
  assert.deepEqual(underCapacity, { ok: false, state: 'insufficient-settlement-housing', beds: 4,
    minimumResidents: 8, selectedCount: 7 });
});

test('catalog preflight reports which original village counts have enough functions and beds', () => {
  const catalog = catalogFor(['house', 'house', 'house', 'house', 'farm-barn', 'butcher', 'bathhouse']);
  const report = inspectSettlementCatalogCapacity({ catalog, biome: site.biome, classification: site.classification,
    residentCapacity: () => 2 });
  assert.equal(report.qualifiedVersions, 7);
  assert.deepEqual(report.missingRoles, []);
  assert.equal(report.minimumResidents, 8);
  assert.deepEqual(report.byCount, [
    { count: 6, possibleBeds: 6, state: 'insufficient-settlement-housing' },
    { count: 7, possibleBeds: 8, state: 'ready-for-terrain-survey' },
    { count: 8, possibleBeds: 8, state: 'insufficient-eligible-buildings' },
  ]);
});

test('the actual layout planner rechecks catalog identity and geography after candidate selection', () => {
  const catalog = catalogFor(['house', 'house', 'house', 'house', 'farm-barn', 'butcher', 'bathhouse']);
  const plans = [];
  catalog.planPlacement = (...args) => plans.push(args);
  let eligible = true;
  const offer = openSettlementCatalogOffer({ catalog, site, isGeographicallyEligible: () => eligible });
  assert.ok(offer.ok);
  const [candidate] = offer.candidates(0, [], 1);
  const terrain = {};
  const placement = { origin: [1, 2, 3], turns: 1 };
  assert.equal(offer.plan(candidate, placement, terrain), 1);
  assert.deepEqual(plans, [[candidate.canonicalId, { ...placement, settlement: 'village', version: sourceVersion }, terrain]]);
  assert.equal(offer.plan({ ...candidate }, placement, terrain), null);
  eligible = false;
  assert.equal(offer.plan(candidate, placement, terrain), null);
  assert.equal(plans.length, 1);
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

test('ordinary world startup binds the exact road pair before writing terrain', async () => {
  const fixture = new URL('../docs/developer-checkpoints/evidence/2026-12-13/v939-business-civ-ordinary-desert-population-second-stage.json.gz',
    import.meta.url);
  const { placement, paving } = JSON.parse(gunzipSync(await readFile(fixture)));
  const scope = villagePlacementStageScope(placement);
  const ready = { scope, state: 'ready', record: placement, roadRecord: paving,
    settlementIdentity: { id: scope.site, name: 'Copperfold' }, survey: { isCurrent: () => true },
    place: () => assert.fail('Terrain changed before the location was durable') };
  const entries = new Map();
  const storage = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
  enableOrdinarySettlementSlot(storage, scope.seed, scope.generator);
  const location = await describeOrdinarySettlementLocation(ready, scope);
  assert.equal(location.placementSha256, 'f15cc8d3f51ec4db13493e952996edf07c213b03d1b5211d367be43daa2f00d1');
  assert.equal(location.pavedStageSha256, '762ed9e331ef8f3fb4ee9f577b7b20fa465c054dce86298cf5760b2981a5a13e');
  assert.equal(location.roads.length, 523);
  assert.equal(storeOrdinarySettlementLocation(storage, location), true);
  assert.deepEqual(readOrdinarySettlementIndex(storage, scope.seed, scope.generator).sites, [location]);
  assert.equal(readOrdinarySettlementIndex(storage, scope.seed + 1, scope.generator), null);
  assert.deepEqual(await commitExploredSettlement(ready, {
    locks: { request: (name, { mode }, run) => run({ name, mode }) },
    verifyWriteAuthority: () => true, beforePlacement: () => false,
  }), { ok: false, state: 'location-save' });
});
