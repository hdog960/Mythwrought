import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, collides, raycast, worldKey } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';
import { openWinterKingsTombWitness, surveyWinterKingsTomb } from '../../src/frostbound/s7-winter-kings-tomb.mjs';

test('Winter King’s Tomb preserves both native entrances and grounds its casket off the passage', () => {
  for (const [seed, x, z, turn, count] of [[42, 103, 610, 0, 173], [-743, 109, 621, 0, 178],
    [10301, 107, 610, 3, 183]]) {
    const source = new FrostboundSixRegionsCandidate(seed), site = { x, z, turn };
    const plan = surveyWinterKingsTomb(source, site), world = openWinterKingsTombWitness(source, plan);
    const added = new Set(plan.cells.map(([a, y, b]) => worldKey(a, y, b)));
    assert.equal(plan.cells.length, count);
    assert.equal(added.size, count);
    assert.equal(plan.footings.length, 21);
    assert.equal(plan.route.length, 15);
    assert.deepEqual(inspectFrostboundFormationWalk(source, plan), { forward: 200, reverse: 200 });
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(source.get(a, y, b), BLOCK.AIR);
      assert.equal(source.environmentCaves.get(a, y, b), undefined);
      assert.equal(world.get(a, y, b), id);
    }
    for (const [a, y, b] of plan.footings) {
      assert.equal(world.get(a, y, b), source.get(a, y, b));
      assert.ok(added.has(worldKey(a, y + 1, b)));
    }
    for (const [a, feet, b] of plan.route) {
      for (const dy of [-1, 0, 1, 2]) assert.equal(world.get(a, feet + dy, b), source.get(a, feet + dy, b));
      assert.equal(collides(world, a + .5, feet, b + .5), false);
    }
    const [a, feet, b] = plan.route[7], eye = [a + .5, feet + 1.55, b + .5];
    assert.deepEqual(raycast(world, eye, plan.casket.map((v, i) => v + .5 - eye[i]), 6)?.hit, plan.casket);
    assert.equal(world.get(...plan.crest), 275);
    const [tx, ty, tz] = plan.casket;
    assert.equal(surveyWinterKingsTomb(source, { ...site, reservedAt: (a, y, b) => a === tx && y === ty && b === tz }), null);
    assert.equal(source.edits.size, 0);
    console.log('WINTER KING TOMB ' + JSON.stringify({ seed, origin: plan.origin, count, casket: plan.casket, crest: plan.crest }));
  }
});
