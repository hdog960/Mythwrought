import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk } from '../src/voxel.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { MOUNTAIN_V8_MATERIAL as material } from '../src/manual-biomes/mountain-v8-materials.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { openBrokenStairWitness, surveyBrokenStair } from '../src/manual-biomes/shattered-peaks-broken-stair.mjs';

test('the Broken Stair keeps original landings and adds rooted treads in both signed seeds', () => {
  const rows = [];
  for (const [seed, site, rise] of [
    [179, { x: -433, z: -141, turn: 0 }, 4],
    [-743, { x: -445, z: -144, turn: 0 }, 5]
  ]) {
    const terrain = new ShatteredPeaksStrataWorld(seed);
    const stair = surveyBrokenStair(terrain, site), world = openBrokenStairWitness(terrain, stair);
    assert.equal(stair?.rise, rise);
    assert.equal(stair.route.length, 13);
    assert.equal(stair.steps, 4);
    assert.equal(stair.fragments.length, 4);
    assert.equal(stair.cells.length, 8);
    assert.ok(stair.forward.ok && stair.reverse.ok);
    assert.equal(stair.forward.reached, 13);
    assert.equal(stair.reverse.reached, 13);
    for (const [x, y, z, id] of stair.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(terrain.originalNatural(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
    }
    for (const point of stair.footings) {
      assert.notEqual(terrain.get(...point), BLOCK.AIR);
      assert.equal(world.get(...point), terrain.get(...point));
    }
    let bare = 0;
    for (const {x, feet, z} of stair.route) {
      if (terrain.get(x, feet - 1, z) === world.get(x, feet - 1, z)) bare++;
      else assert.equal(world.get(x, feet - 1, z), material.slate);
    }
    assert.equal(bare, 9);
    const [a, b, c] = stair.cells[0], owner = [Math.floor(a / 16), Math.floor(c / 16), runtimeSectionForY(b)];
    assert.notDeepEqual(meshChunk(world, ...owner), meshChunk(terrain, ...owner));
    assert.equal(surveyBrokenStair(terrain, { ...site, reservedAt: (x, y, z) => x === a && y === b && z === c }), null);
    assert.equal(terrain.edits.size, 0);
    rows.push({ seed, origin: stair.origin, rise, bare, treads: stair.steps, fragments: stair.fragments.length,
      forward: stair.forward.frames, reverse: stair.reverse.frames });
  }
  console.log('SHATTERED PEAKS BROKEN STAIR ' + JSON.stringify(rows));
});
