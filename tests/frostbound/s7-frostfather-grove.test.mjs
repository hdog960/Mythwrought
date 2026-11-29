import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk, raycast } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { openFrostfatherGroveWitness, surveyFrostfatherGrove } from '../../src/frostbound/s7-frostfather-grove.mjs';

test('a Frostfather Grove retains its ancient crown with two rooted lower pines and a clear route', () => {
  const results = [];
  for (const [seed, cx, cz, height] of [[179, -13, 23, 54], [-743, -11, 17, 60]]) {
    const terrain = new FrostboundSixRegionsCandidate(seed), forest = terrain.forestChunk(cx, cz);
    const grove = surveyFrostfatherGrove(terrain, cx, cz), world = openFrostfatherGroveWitness(terrain, grove);
    assert.equal(grove.ancient, forest.site);
    assert.equal(grove.high[1], height);
    assert.equal(grove.evergreens.length, 2);
    assert.equal(grove.cells.length, 128);
    assert.equal(new Set(grove.cells.map(cell => cell.slice(0, 3).join(','))).size, 128);
    assert.ok(grove.cells.every(([x, y, z, id]) => y <= 19 && terrain.get(x, y, z) === BLOCK.AIR && world.get(x, y, z) === id));
    for (const point of grove.evergreens) assert.equal(world.get(...point), terrain.get(...point));
    for (const [key, id] of forest.cells) assert.equal(world.get(...key.split(',').map(Number)), id);
    const [x, y, z] = grove.high;
    assert.deepEqual(raycast(world, [x + .5, y + 2, z + .5], [0, -1, 0], 4)?.hit, grove.high);
    assert.deepEqual(grove.walk, { forward: 200, reverse: 200 });
    const lower = new Set(grove.cells.map(([x, , z]) => Math.floor(x / 16) + ',' + Math.floor(z / 16)));
    for (const key of lower) {
      const owner = key.split(',').map(Number);
      assert.notDeepEqual(meshChunk(world, ...owner), meshChunk(terrain, ...owner));
    }
    for (const key of forest.owners) assert.equal(world.upperNaturalOccupied(key), true);
    assert.equal(terrain.edits.size, 0);
    const [a, b, c] = grove.origin;
    assert.equal(surveyFrostfatherGrove(terrain, cx, cz, { reservedAt: (p, q, r) => p === a && q === b && r === c }), null);
    results.push({ seed, high: grove.high, origin: grove.origin, evergreens: grove.evergreens, cells: grove.cells.length,
      lowerOwners: lower.size, retainedUpperOwners: forest.owners.size, ...grove.walk });
  }
  console.log('FROSTFATHER GROVES ' + JSON.stringify(results));
});
