import assert from 'node:assert/strict';
import test from 'node:test';
import { planSettlementRoster } from '../src/civilization/settlement-roster.mjs';

const classifications = ['village', 'town', 'city'];
const site = (classification, seed = 19) => ({
  id: 'civ:surface-v1:' + seed + ':3:4', classification, biome: 'desert',
});
const catalog = entries => ({ query: ({ biome, settlement }) =>
  entries.filter(entry => entry.biome === biome && entry.settlements.includes(settlement)) });
const entry = (size, category, index, extra = {}) => ({
  canonicalId: ['fixture', category, size, index].join(':'),
  sourceVersion: 'a'.repeat(64), biome: 'desert', settlements: classifications, size, category, ...extra,
});
const entries = ['small', 'medium', 'large'].flatMap(size =>
  Array.from({ length: 36 }, (_, index) => entry(size, index < 18 ? 'house' : 'service-' + index, index)));

test('settlement rosters are deterministic, enforce class size rules and choose a service type once', () => {
  for (const [classification, min, max, sizes] of [
    ['village', 6, 8, ['small', 'medium']],
    ['town', 12, 16, ['small', 'medium', 'large']],
    ['city', 20, 30, ['medium', 'large']],
  ]) {
    const eligible = catalog(entries);
    for (let seed = 0; seed < 12; seed++) {
      const input = site(classification, seed);
      const result = planSettlementRoster(input, eligible);
      assert.deepEqual(planSettlementRoster(input, catalog(entries.toReversed())), result);
      assert.ok(result.ok && result.roster.length >= min && result.roster.length <= max);
      const services = result.roster.filter(({ category }) => category !== 'house');
      assert.equal(new Set(services.map(({ category }) => category)).size, services.length);
      assert.equal(new Set(result.roster.map(({ canonicalId }) => canonicalId)).size, result.roster.length);
      assert.ok(result.roster.every(({ size, sourceVersion }) => sizes.includes(size) && sourceVersion === 'a'.repeat(64)));
    }
  }
});

test('the town minimum counts each service type once', () => {
  const supplied = [
    ...Array.from({ length: 20 }, (_, index) => entry('medium', 'tavern', index)),
    entry('medium', 'house', 1),
    entry('medium', 'temple', 1, { settlements: [] }),
    entry('medium', 'stable', 1, { biome: 'mountain' }),
  ];
  assert.deepEqual(planSettlementRoster(site('town'), catalog(supplied)), {
    ok: false, reason: 'insufficient-catalog', available: 2, minimum: 12,
  });
});

test('town draws apply the original 15, 70 and 15 size weights when all sizes are available', () => {
  const counts = { small: 0, medium: 0, large: 0 };
  const eligible = catalog(entries);
  for (let seed = 0; seed < 1000; seed++) counts[planSettlementRoster(site('town', seed), eligible).roster[0].size]++;
  assert.ok(counts.small > 100 && counts.small < 210);
  assert.ok(counts.medium > 630 && counts.medium < 770);
  assert.ok(counts.large > 100 && counts.large < 210);
});
