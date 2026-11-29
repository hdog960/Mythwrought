import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, raycast, worldKey } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';
import { openShatteredSpireWitness, surveyShatteredSpire } from '../../src/frostbound/s7-shattered-spire.mjs';

const neighbors = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

test('Shattered Spire forms two separate rooted ice shards above a preserved shelf', () => {
  for (const [seed, x, z, turn, count, crestY] of [[179, -137, 340, 0, 117, 24],
    [-743, -133, 339, 3, 126, 21], [10301, -137, 340, 3, 122, 23]]) {
    const source = new FrostboundSixRegionsCandidate(seed), site = { x, z, turn };
    const plan = surveyShatteredSpire(source, site), world = openShatteredSpireWitness(source, plan);
    const remaining = new Map(plan.cells.map(([a, y, b]) => [worldKey(a, y, b), [a, y, b]]));
    assert.equal(plan.cells.length, count);
    assert.equal(remaining.size, count);
    assert.equal(plan.crest[1], crestY);
    assert.equal(plan.footings.length, 18);
    assert.equal(plan.route.length, 15);
    assert.deepEqual(inspectFrostboundFormationWalk(source, plan), { forward: 200, reverse: 200 });
    const sizes = [];
    for (const tip of plan.tips) {
      assert.ok(remaining.delete(worldKey(...tip)));
      const queue = [tip];
      for (const [a, y, b] of queue) for (const [dx, dy, dz] of neighbors) {
        const key = worldKey(a + dx, y + dy, b + dz);
        if (remaining.has(key)) {
          queue.push(remaining.get(key));
          remaining.delete(key);
        }
      }
      sizes.push(queue.length);
      assert.deepEqual(raycast(world, [tip[0] + .5, tip[1] + 3, tip[2] + .5], [0, -1, 0], 5)?.hit, tip);
    }
    assert.equal(remaining.size, 0);
    assert.ok(sizes.every(size => size > 15));
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(source.get(a, y, b), BLOCK.AIR);
      assert.equal(source.environmentCaves.get(a, y, b), undefined);
      assert.equal(world.get(a, y, b), id);
    }
    for (const point of plan.footings) assert.equal(world.get(...point), source.get(...point));
    for (const [a, feet, b] of plan.route) for (const dy of [-1, 0, 1, 2]) {
      assert.equal(world.get(a, feet + dy, b), source.get(a, feet + dy, b));
    }
    const [a, y, b] = plan.crest;
    assert.equal(surveyShatteredSpire(source, { ...site, reservedAt: (x, h, z) => x === a && h === y && z === b }), null);
    assert.equal(source.edits.size, 0);
    console.log('SHATTERED SPIRE ' + JSON.stringify({ seed, count, sizes, tips: plan.tips, footings: plan.footings.length }));
  }
});
