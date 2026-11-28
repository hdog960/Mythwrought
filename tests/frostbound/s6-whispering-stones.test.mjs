import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk, raycast } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { openWhisperingStonesWitness, surveyWhisperingStones } from '../../src/frostbound/s6-whispering-stones.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';

test('Whispering Stones use native footings, real ice caps and a walkable Silverwood clearing', () => {
  const results = [];
  for (const [seed, site] of [[42, { x: 161, z: 481, axis: 'z' }], [179, { x: 155, z: 481, axis: 'x' }]]) {
    const source = new FrostboundSixRegionsCandidate(seed), stones = surveyWhisperingStones(source, site);
    assert.equal(stones?.cells.length, 26);
    assert.equal(stones.footings.length, 8);
    assert.equal(stones.route.length, 11);
    const world = openWhisperingStonesWitness(source, stones), owners = new Set();
    for (const [x, y, z, id] of stones.cells) {
      assert.equal(source.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
      assert.notEqual(world.get(x, y - 1, z), BLOCK.AIR);
      owners.add([Math.floor(x / 16), Math.floor(z / 16)].join(','));
    }
    for (const point of stones.footings) assert.equal(world.get(...point), source.get(...point));
    const top = stones.cells.find(row => row[3] === 276).slice(0, 3);
    assert.deepEqual(raycast(world, [top[0] + .5, top[1] + 3, top[2] + .5], [0, -1, 0], 6)?.hit, top);
    const walk = inspectFrostboundFormationWalk(source, stones);
    assert.ok(walk?.forward > 0 && walk.reverse > 0);
    for (const key of owners) {
      const owner = key.split(',').map(Number);
      assert.notDeepEqual(meshChunk(world, ...owner), meshChunk(source, ...owner));
    }
    const guarded = Object.create(source, { environmentCaves: { value: { get(...cell) {
      return cell.every((value, index) => value === top[index]) ? BLOCK.AIR : source.environmentCaves.get(...cell);
    } } } });
    assert.equal(surveyWhisperingStones(guarded, site), null);
    assert.throws(() => world.save(), /separate save profile/);
    results.push({ seed, origin: stones.origin, axis: site.axis, top, cells: stones.cells.length, owners: owners.size, ...walk });
  }
  console.log('FROSTBOUND WHISPERING STONES ' + JSON.stringify(results));
});
