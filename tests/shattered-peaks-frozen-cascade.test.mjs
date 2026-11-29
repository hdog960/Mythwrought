import assert from 'node:assert/strict';
import test from 'node:test';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { openFrozenCascadeWitness, surveyFrozenCascade } from '../src/manual-biomes/shattered-peaks-frozen-cascade.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';
import { BLOCK, worldKey } from '../src/voxel.mjs';

const sites = [[179, -388, -154, 3], [-743, -429, -155, 3], [10301, -432, -156, 3]];

test('the frozen cascade leaves native rock intact and opens a route along its toe on signed seeds', () => {
  for (const [seed, x, z, turn] of sites) {
    const terrain = new ShatteredPeaksStrataWorld(seed), options = { x, z, turn };
    const plan = surveyFrozenCascade(terrain, options);
    assert.equal(plan?.name, 'The Frozen Cascade');
    assert.equal(plan.footings.length, 21);
    assert.equal(plan.route.length, 9);
    const view = openFrozenCascadeWitness(terrain, plan);
    const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
    assert.ok(replayShatteredPeaksGroundRoute(view, route).ok);
    assert.ok(replayShatteredPeaksGroundRoute(view, route.toReversed()).ok);
    assert.ok(plan.footings.every(point => terrain.get(...point) !== BLOCK.AIR && view.get(...point) === terrain.get(...point)));
    const keys = new Set(plan.cells.map(([x, y, z]) => worldKey(x, y, z)));
    assert.equal(keys.size, plan.cells.length);
    assert.deepEqual(new Set(plan.cells.map(row => row[3])), new Set([275, 276, 279]));
    for (const [x, y, z, id] of plan.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(terrain.originalNatural(x, y, z), BLOCK.AIR);
      assert.equal(view.get(x, y, z), id);
    }
    for (const point of [plan.cells[0], plan.footings[0], plan.route[0]]) {
      assert.equal(surveyFrozenCascade(terrain, { ...options,
        reservedAt: (a, b, c) => a === point[0] && b === point[1] && c === point[2] }), null);
    }
  }
});
