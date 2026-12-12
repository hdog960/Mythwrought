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

test('unknown geography, contradictory class and noncanonical IDs have no procedural identity', () => {
  const valid = site('snow', -917, 0, -6);
  assert.equal(describeProceduralSettlement(null), null);
  assert.equal(describeProceduralSettlement({ ...valid, biome: 'aetherwilds' }), null);
  assert.equal(describeProceduralSettlement({ ...valid, id: 'civ:surface-v1:-917:-0:-6' }), null);
  const wrong = valid.classification === 'town' ? 'city' : 'town';
  assert.equal(describeProceduralSettlement({ ...valid, classification: wrong }), null);
});
