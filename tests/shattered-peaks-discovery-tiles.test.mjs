import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK } from '../src/voxel.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';

function scan(world, tx, tz, limit) {
  let cursor = null, probes = 0;
  for (;;) {
    const result = surveyShatteredPeaksDiscoveryTile(world, tx, tz, { cursor, limit });
    assert.ok(result.probes >= 0 && result.probes <= limit);
    probes += result.probes;
    if (result.state !== 'pending') return { ...result, probes };
    assert.equal(result.cursor.next, probes);
    cursor = JSON.parse(JSON.stringify(result.cursor));
  }
}

test('mountain discoveries select their native subregions and repeat across work schedules', () => {
  const placed = [];
  for (const [seed, tx, tz, family, origin, probes] of [
    [-743, -4, -2, 'The Broken Stair', [-444, 45, -146], 356],
    [-743, -4, 0, 'The Emerald Eye', [-390, 59, 83], 14],
    [19777, -4, 0, 'The Emerald Eye', [-388, 58, 111], 1012]
  ]) {
    const world = new ShatteredPeaksStrataWorld(seed);
    const first = scan(world, tx, tz, 7), second = scan(new ShatteredPeaksStrataWorld(seed), tx, tz, 64);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, family);
    assert.equal(first.probes, probes);
    assert.deepEqual(first.discovery.origin, origin);
    assert.deepEqual(first, second);
    const { cells, cuts = [], sill = [], footings = [], route = [] } = first.discovery;
    for (const [x, , z] of [...cells, ...cuts, ...sill, ...footings, ...route.map(({ x, feet, z }) => [x, feet, z])]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = surveyShatteredPeaksDiscoveryTile(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyShatteredPeaksDiscoveryTile(world, tx + 1, tz, { cursor: pending.cursor }), /Stale/);
    assert.equal(world.edits.size, 0);
    placed.push({ seed, tile: [tx, tz], family, origin, probes });
  }
  const world = new ShatteredPeaksStrataWorld(19777);
  let unassigned = 0;
  for (let tx = -7; tx <= -1; tx++) for (let tz = -3; tz <= 3; tz++) {
    const state = surveyShatteredPeaksDiscoveryTile(world, tx, tz, { limit: 1 });
    if (state.state === 'empty' && state.probes === 0) unassigned++;
  }
  assert.ok(unassigned >= 30);
  assert.ok(world.set(0, 19, 0, BLOCK.WOOD) && world.edits.size === 1);
  assert.throws(() => surveyShatteredPeaksDiscoveryTile(world, -4, 0), /unedited/);
  console.log('SHATTERED PEAKS DISCOVERY TILES ' + JSON.stringify({ placed, unassigned, sampled: 49 }));
});
