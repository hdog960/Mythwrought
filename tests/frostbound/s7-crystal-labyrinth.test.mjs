import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, collides, worldKey } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { openFrostboundIceFormationWitness } from '../../src/frostbound/s5-glacier-arch.mjs';
import { surveyCrystalLabyrinth } from '../../src/frostbound/s7-crystal-labyrinth.mjs';

test('Crystal Labyrinth retains original floor and headroom across both entrances and six bends', () => {
  for (const [seed, x, z, turn, forward, reverse] of [[179, -137, 340, 0, 616, 613],
    [-743, -132, 339, 2, 639, 673], [10301, -137, 340, 0, 633, 633]]) {
    const source = new FrostboundSixRegionsCandidate(seed), site = { x, z, turn };
    const plan = surveyCrystalLabyrinth(source, site), world = openFrostboundIceFormationWitness(source, plan);
    assert.equal(plan.cells.length, 166);
    assert.equal(new Set(plan.cells.map(row => worldKey(...row.slice(0, 3)))).size, 166);
    assert.equal(plan.footings.length, 70);
    assert.equal(plan.route.length, 41);
    assert.deepEqual(plan.walk, { forward, reverse });
    const directions = plan.route.slice(1).map(([a, , b], index) =>
      [a - plan.route[index][0], b - plan.route[index][2]].join(','));
    assert.equal(directions.filter((value, index) => index > 0 && value !== directions[index - 1]).length, 6);
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(source.get(a, y, b), BLOCK.AIR);
      assert.equal(source.environmentCaves.get(a, y, b), undefined);
      assert.equal(world.get(a, y, b), id);
      assert.notEqual(world.get(a, y - 1, b), BLOCK.AIR);
    }
    for (const [a, feet, b] of plan.route) {
      for (const dy of [-1, 0, 1, 2]) assert.equal(world.get(a, feet + dy, b), source.get(a, feet + dy, b));
      assert.ok(!collides(world, a + .5, feet, b + .5) && collides(world, a + .5, feet - .002, b + .5));
    }
    assert.deepEqual(plan.crests.map(point => world.get(...point)), [275, 275, 275, 275]);
    const [a, y, b] = plan.crest;
    assert.equal(surveyCrystalLabyrinth(source, { ...site, reservedAt: (x, g, z) => x === a && z === b && g === y }), null);
    assert.equal(source.edits.size, 0);
    console.log('CRYSTAL LABYRINTH ' + JSON.stringify({ seed, turn, origin: plan.origin, crest: plan.crest,
      stations: plan.route.length, walk: plan.walk }));
  }
});
