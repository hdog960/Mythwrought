import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk, raycast, worldKey } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { openBrokenCrownWitness, surveyBrokenCrown } from '../../src/frostbound/s7-broken-crown.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';

function connectedCount(cells) {
  const remaining = new Set(cells.map(([x, y, z]) => worldKey(x, y, z)));
  const queue = [cells[0].slice(0, 3)];
  remaining.delete(worldKey(...queue[0]));
  for (const [x, y, z] of queue) {
    for (const point of [[x - 1, y, z], [x + 1, y, z], [x, y - 1, z],
      [x, y + 1, z], [x, y, z - 1], [x, y, z + 1]]) {
      if (remaining.delete(worldKey(...point))) queue.push(point);
    }
  }
  return queue.length;
}

test('the two Broken Crown rims have original footings on opposite sides of a walkable opening', () => {
  const results = [];
  for (const [seed, x, z, sizes] of [[179, 1438, 1637, [27, 29]], [-743, 135, 645, [34, 33]]]) {
    const terrain = new FrostboundSixRegionsCandidate(seed), site = { x, z, turn: 1 };
    const formation = surveyBrokenCrown(terrain, site), world = openBrokenCrownWitness(terrain, formation);
    assert.deepEqual(formation.clusterSizes, sizes);
    assert.equal(formation.footings.length, 14);
    const first = formation.cells.slice(0, sizes[0]), second = formation.cells.slice(sizes[0]);
    assert.equal(connectedCount(first), sizes[0]);
    assert.equal(connectedCount(second), sizes[1]);
    assert.equal(connectedCount(formation.cells), sizes[0]);
    for (const [x, y, z, id] of formation.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
    }
    for (const point of formation.footings) {
      assert.notEqual(world.get(...point), BLOCK.AIR);
      assert.equal(world.get(...point), terrain.get(...point));
    }
    for (const [x, feet, z] of formation.route) {
      for (let offset = -1; offset <= 2; offset++) assert.equal(world.get(x, feet + offset, z), terrain.get(x, feet + offset, z));
    }
    const [a, y, b] = formation.tip;
    assert.deepEqual(raycast(world, [a + .5, y + 2, b + .5], [0, -1, 0], 4)?.hit, formation.tip);
    assert.notDeepEqual(meshChunk(world, Math.floor(a / 16), Math.floor(b / 16)),
      meshChunk(terrain, Math.floor(a / 16), Math.floor(b / 16)));
    assert.equal(surveyBrokenCrown(terrain, { ...site, reservedAt: (x, q, z) => x === a && q === y && z === b }), null);
    const walk = inspectFrostboundFormationWalk(terrain, formation);
    assert.deepEqual(walk, { forward: 172, reverse: 172 });
    assert.equal(terrain.edits.size, 0);
    results.push({ seed, origin: formation.origin, tip: formation.tip, sizes, footings: formation.footings.length, ...walk });
  }
  console.log('BROKEN CROWNS ' + JSON.stringify(results));
});
