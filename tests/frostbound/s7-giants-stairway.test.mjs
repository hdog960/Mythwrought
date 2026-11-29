import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, collides, worldKey } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';
import { openGiantsStairwayWitness, surveyGiantsStairway } from '../../src/frostbound/s7-giants-stairway.mjs';

test('Giant’s Stairway joins native Glacierlands banks with supported ice treads on signed seeds', () => {
  for (const [seed, x, z, turn, cells, rise] of [[179, 2350, 1990, 3, 33, 5],
    [-743, -159, 527, 2, 35, 5], [10301, -150, 360, 3, 27, 6]]) {
    const source = new FrostboundSixRegionsCandidate(seed), site = { x, z, turn };
    const plan = surveyGiantsStairway(source, site), witness = openGiantsStairwayWitness(source, plan);
    const added = new Set(plan.cells.map(cell => worldKey(...cell.slice(0, 3))));
    assert.equal(added.size, cells);
    assert.equal(plan.cells.length, cells);
    assert.equal(plan.route.length, 17);
    assert.equal(plan.rise, rise);
    assert.equal(plan.addedTreads, 7);
    assert.deepEqual(inspectFrostboundFormationWalk(source, plan), { forward: 228, reverse: 228 });
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(source.get(a, y, b), BLOCK.AIR);
      assert.equal(source.environmentCaves.get(a, y, b), undefined);
      assert.equal(witness.get(a, y, b), id);
      assert.notEqual(witness.get(a, y - 1, b), BLOCK.AIR);
    }
    for (const [a, y, b] of plan.footings) {
      assert.equal(witness.get(a, y, b), source.get(a, y, b));
      assert.ok(added.has(worldKey(a, y + 1, b)));
    }
    const start = plan.route[0], finish = plan.route.at(-1);
    assert.equal(finish[1] - start[1], rise);
    for (const [a, feet, b] of [start, finish]) {
      assert.equal(witness.get(a, feet - 1, b), source.get(a, feet - 1, b));
    }
    for (const [a, feet, b] of plan.route) {
      assert.ok(!collides(witness, a + .5, feet, b + .5));
      assert.ok(collides(witness, a + .5, feet - .002, b + .5));
    }
    const [cx, cy, cz] = plan.crest;
    assert.equal(surveyGiantsStairway(source, { ...site, reservedAt: (a, y, b) => a === cx && y === cy && b === cz }), null);
    assert.equal(source.edits.size, 0);
    console.log('GIANT STAIRWAY ' + JSON.stringify({ seed, cells, rise, start, finish, footings: plan.footings.length,
      crest: plan.crest, treads: plan.addedTreads }));
  }
});
