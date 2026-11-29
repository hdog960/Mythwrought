import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk, raycast } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { openEverfrozenFallsWitness, surveyEverfrozenFalls } from '../../src/frostbound/s5-everfrozen-falls.mjs';

test('Everfrozen Falls uses a natural backed drop and preserves both original banks', () => {
  const results = [];
  for (const [seed, site, drop, cells, backing] of [
    [179, { x: -151, z: 336, turn: 2 }, 4, 21, 12],
    [42, { x: -156, z: 342, turn: 2 }, 3, 17, 8]
  ]) {
    const terrain = new FrostboundSixRegionsCandidate(seed);
    const falls = surveyEverfrozenFalls(terrain, site);
    assert.equal(falls?.drop, drop);
    assert.equal(falls.cells.length, cells);
    assert.equal(falls.footings.length, 9);
    assert.equal(falls.backing.length, backing);
    assert.equal(falls.route.length, 7);
    assert.deepEqual(falls.walk, { forward: 87, reverse: 87 });
    const world = openEverfrozenFallsWitness(terrain, falls);
    for (const [x, y, z, id] of falls.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
    }
    for (const point of [...falls.footings, ...falls.backing]) {
      assert.notEqual(terrain.get(...point), BLOCK.AIR);
      assert.equal(world.get(...point), terrain.get(...point));
    }
    for (const [x, feet, z] of falls.route) for (let offset = -1; offset <= 2; offset++) {
      assert.equal(world.get(x, feet + offset, z), terrain.get(x, feet + offset, z));
    }
    const [x, y, z] = falls.crest;
    assert.deepEqual(raycast(world, [x + .5, y + 2, z + .5], [0, -1, 0], 4)?.hit, falls.crest);
    assert.notDeepEqual(meshChunk(world, Math.floor(x / 16), Math.floor(z / 16)),
      meshChunk(terrain, Math.floor(x / 16), Math.floor(z / 16)));
    const [a, b, c] = falls.backing[0];
    assert.equal(surveyEverfrozenFalls(terrain, { ...site, reservedAt: (x, y, z) => x === a && y === b && z === c }), null);
    assert.equal(terrain.edits.size, 0);
    results.push({ seed, origin: falls.origin, crest: falls.crest, drop, cells, backing, ...falls.walk });
  }
  assert.equal(surveyEverfrozenFalls(new FrostboundSixRegionsCandidate(-743), { x: 0, z: 0, turn: 0 }), null);
  console.log('EVERFROZEN FALLS ' + JSON.stringify(results));
});
