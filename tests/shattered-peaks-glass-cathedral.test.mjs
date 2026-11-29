import assert from 'node:assert/strict';
import test from 'node:test';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { openGlassCathedralWitness, surveyGlassCathedral } from '../src/manual-biomes/shattered-peaks-glass-cathedral.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';
import { BLOCK, worldKey } from '../src/voxel.mjs';

const specimens = [[-743, -406, -4, 130, 85], [10301, -385, -36, 126, 59]];
const neighbors = [[1,0,0], [-1,0,0], [0,1,0], [0,-1,0], [0,0,1], [0,0,-1]];

test('five crystal ribs join a common crest above a naturally graded seventeen-station passage', () => {
  for (const [seed, x, z, count, crest] of specimens) {
    const terrain = new ShatteredPeaksStrataWorld(seed), options = { x, z, turn: 1 };
    const plan = surveyGlassCathedral(terrain, options);
    assert.equal(plan?.name, 'The Glass Cathedral');
    assert.equal(plan.cells.length, count);
    assert.deepEqual(plan.crest, [x, crest, z]);
    assert.equal(plan.footings.length, 10);
    assert.equal(plan.route.length, 17);
    const world = openGlassCathedralWitness(terrain, plan);
    assert.equal(world.get(...plan.crest), BLOCK.CRYSTAL);
    const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
    assert.ok(replayShatteredPeaksGroundRoute(world, route).ok);
    assert.ok(replayShatteredPeaksGroundRoute(world, route.toReversed()).ok);
    const keys = new Set(plan.cells.map(([x, y, z]) => worldKey(x, y, z)));
    assert.equal(keys.size, count);
    const queue = [plan.crest];
    keys.delete(worldKey(...plan.crest));
    for (const point of queue) for (const delta of neighbors) {
      const next = point.map((value, axis) => value + delta[axis]);
      if (keys.delete(worldKey(...next))) queue.push(next);
    }
    assert.equal(queue.length, count);
    for (const point of plan.footings) assert.equal(world.get(...point), terrain.get(...point));
    for (const point of [...plan.footings.slice(0, 1), plan.crest, plan.route[8]]) {
      assert.equal(surveyGlassCathedral(terrain, { ...options,
        reservedAt: (a,b,c) => a === point[0] && b === point[1] && c === point[2] }), null);
    }
  }
});
