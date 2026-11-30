import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK } from '../src/voxel.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { openVaultOfStoneWitness, surveyVaultOfStone } from '../src/manual-biomes/shattered-peaks-vault-of-stone.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';

test('the Vault of Stone preserves a native roof and floor over its original walking grade', () => {
  for (const [seed, x, z, turn, cells] of [[-743, -391, -148, 0, 243], [10301, -382, -51, 3, 238]]) {
    const terrain = new ShatteredPeaksStrataWorld(seed), options = { x, z, turn };
    const plan = surveyVaultOfStone(terrain, options);
    assert.equal(plan?.name, 'The Vault of Stone');
    assert.equal(plan.route.length, 17);
    assert.equal(plan.footings.length, 87);
    assert.equal(plan.roof.length, 69);
    assert.equal(plan.cells.length, cells);
    const witness = openVaultOfStoneWitness(terrain, plan);
    for (const point of [...plan.roof, ...plan.footings]) {
      const original = terrain.get(...point);
      assert.notEqual(original, BLOCK.AIR);
      assert.equal(witness.get(...point), original);
    }
    const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
    assert.ok(replayShatteredPeaksGroundRoute(witness, route).ok);
    assert.ok(replayShatteredPeaksGroundRoute(witness, route.toReversed()).ok);
    const reserve = plan.roof[0].join(',');
    assert.equal(surveyVaultOfStone(terrain, { ...options, reservedAt: (...point) => point.join(',') === reserve }), null);
    if (seed !== -743) continue;
    for (const limit of [13, 64]) {
      let cursor = null, probes = 0;
      do {
        const result = surveyShatteredPeaksDiscoveryTile(terrain, -4, -2, { version: 7, cursor, limit });
        probes += result.probes;
        cursor = result.cursor;
        if (!cursor) assert.deepEqual([result.family, result.discovery, probes], [plan.name, plan, 350]);
      } while (cursor);
    }
  }
});
