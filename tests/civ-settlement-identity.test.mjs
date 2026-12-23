import assert from 'node:assert/strict';
import test from 'node:test';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { settlementClassAtRegion } from '../src/civilization/site-discovery.mjs';

const biomes = ['temperate', 'desert', 'snow', 'enchanted-forest', 'mountain'];
const site = (biome, seed, rx, rz) => ({ id: 'civ:surface-v1:' + [seed, rx, rz].join(':'),
  biome, classification: settlementClassAtRegion(seed, rx, rz) });

test('regional display names are stable across save reconstruction and neighboring sites vary', () => {
  for (const biome of biomes) {
    const byClass = new Map();
    for (let rx = -30; rx <= 30; rx++) {
      const candidate = site(biome, -917, rx, -6);
      const result = describeProceduralSettlement(candidate);
      assert.equal(result.id, candidate.id);
      assert.equal(result.biome, biome);
      assert.equal(result.classification, candidate.classification);
      assert.match(result.name, /^[A-Z][a-z]+(?: [A-Z][a-z]+)*$/);
      assert.deepEqual(result, describeProceduralSettlement(JSON.parse(JSON.stringify(candidate))));
      const names = byClass.get(candidate.classification) ?? new Set();
      names.add(result.name);
      byClass.set(candidate.classification, names);
    }
    assert.equal(byClass.size, 3);
    for (const names of byClass.values()) assert.ok(names.size > 1);
  }
});

test('native layout descriptions use only observed functions, entrances, and resources', () => {
  const townSite = { ...site('desert', -1247, 2, 3), minY: 7, maxY: 12, surfaceMaterials: [272], waterSamples: 0 };
  assert.equal(townSite.classification, 'town');
  const plots = ['house', 'tavern', 'market-square'].map((category, index) => ({
    entry: { canonicalId: 'original-' + category, sourceVersion: String(index + 1).repeat(64), category },
    candidate: { plan: { origin: [index, 9, 12] }, approaches: [[[index, 9, 11], [index, 8, 10]]] },
  }));
  const survey = { ok: true, site: townSite, plots, links: [[[0, 8, 10], [1, 8, 10]]] };
  const current = describeProceduralSettlement(townSite, survey);
  assert.equal(current.name, describeProceduralSettlement(townSite).name);
  assert.deepEqual(current.layout.functions, ['housing', 'market', 'lodging']);
  assert.deepEqual(current.layout.landmarks.map(({ category, roadAccess }) => ({ category, roadAccess })),
    [{ category: 'tavern', roadAccess: [1, 8, 10] }, { category: 'market-square', roadAccess: [2, 8, 10] }]);
  assert.deepEqual(current.layout.environment, { groundRange: [7, 12], surfaceMaterials: [272], waterSamples: 0 });
  assert.equal(current.layout.buildings, 3);
  assert.equal(current.layout.links, 1);
  assert.deepEqual(describeProceduralSettlement(townSite, { ...survey, ok: false }), describeProceduralSettlement(townSite));
  assert.deepEqual(describeProceduralSettlement(townSite, JSON.parse(JSON.stringify(survey))), current);

  const oasisAccess = { center: [14, 8, 22], shore: [11, 9, 22], sourceCells: 49 };
  const observed = describeProceduralSettlement(townSite, { ...survey, oasisAccess }).layout.environment.oasis;
  assert.deepEqual(observed, oasisAccess);
  assert.notEqual(observed.center, oasisAccess.center);
});

test('unknown geography, contradictory class and noncanonical IDs have no procedural identity', () => {
  const valid = site('snow', -917, 0, -6);
  assert.equal(describeProceduralSettlement(null), null);
  assert.equal(describeProceduralSettlement({ ...valid, biome: 'aetherwilds' }), null);
  assert.equal(describeProceduralSettlement({ ...valid, id: 'civ:surface-v1:-917:-0:-6' }), null);
  const wrong = valid.classification === 'town' ? 'city' : 'town';
  assert.equal(describeProceduralSettlement({ ...valid, classification: wrong }), null);
});
