import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, collides, worldKey } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';
import { openIceboundFortressWitness, surveyIceboundFortress } from '../../src/frostbound/s7-icebound-fortress.mjs';

test('Icebound Fortress keeps both native gate floors and their courtyard crossing', () => {
  for (const [seed, x, z, turn, count] of [[42, 103, 612, 0, 226], [-743, 115, 621, 0, 207],
    [10301, 106, 608, 3, 214]]) {
    const source = new FrostboundSixRegionsCandidate(seed), site = { x, z, turn };
    const plan = surveyIceboundFortress(source, site), world = openIceboundFortressWitness(source, plan);
    const cells = new Set(plan.cells.map(([a, y, b]) => worldKey(a, y, b)));
    assert.equal(plan.cells.length, count);
    assert.equal(cells.size, count);
    assert.equal(plan.footings.length, 42);
    assert.equal(plan.route.length, 17);
    assert.equal(plan.crests.length, 4);
    assert.equal(plan.gates.length, 2);
    assert.deepEqual(inspectFrostboundFormationWalk(source, plan), { forward: 228, reverse: 228 });
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(source.get(a, y, b), BLOCK.AIR);
      assert.equal(source.environmentCaves.get(a, y, b), undefined);
      assert.equal(world.get(a, y, b), id);
    }
    for (const [a, y, b] of plan.footings) {
      assert.equal(world.get(a, y, b), source.get(a, y, b));
      assert.ok(cells.has(worldKey(a, y + 1, b)));
    }
    for (const [a, feet, b] of plan.route) {
      for (const dy of [-1, 0, 1, 2]) assert.equal(world.get(a, feet + dy, b), source.get(a, feet + dy, b));
      assert.equal(collides(world, a + .5, feet, b + .5), false);
    }
    assert.deepEqual([...plan.crests, ...plan.gates].map(point => world.get(...point)), [275, 275, 275, 275, 275, 275]);
    const [a, y, b] = plan.gates[0];
    assert.equal(surveyIceboundFortress(source, { ...site, reservedAt: (x, h, z) => x === a && y === h && z === b }), null);
    assert.equal(source.edits.size, 0);
    console.log('ICEBOUND FORTRESS ' + JSON.stringify({ seed, origin: plan.origin, count, gates: plan.gates, towers: plan.crests }));
  }
});
