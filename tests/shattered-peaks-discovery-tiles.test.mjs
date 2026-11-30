import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, worldKey } from '../src/voxel.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveyShatteredPeaksDiscoveryTile } from '../src/manual-biomes/shattered-peaks-discovery-tiles.mjs';
import { openEchoingHallWitness, surveyEchoingHall } from '../src/manual-biomes/shattered-peaks-echoing-hall.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';

function scan(world, tx, tz, limit, version = 1) {
  let cursor = null, probes = 0;
  for (;;) {
    const result = surveyShatteredPeaksDiscoveryTile(world, tx, tz, { cursor, limit, version });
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

test('the version 2 atlas reproduces frozen cascades on signed seeds and rejects a version 1 cursor', () => {
  for (const [seed, tx, tz, origin, probes] of [
    [-743, -6, -2, [-661, 46, -143], 205], [10301, -5, -1, [-528, 81, -103], 19]
  ]) {
    const world = new ShatteredPeaksStrataWorld(seed), first = scan(world, tx, tz, 7, 2);
    assert.equal(first.family, 'The Frozen Cascade');
    assert.deepEqual(first.discovery.origin, origin);
    assert.equal(first.probes, probes);
    assert.deepEqual(first, scan(new ShatteredPeaksStrataWorld(seed), tx, tz, 64, 2));
    const { cells, footings, route } = first.discovery;
    for (const [x, , z] of [...cells, ...footings, ...route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const prior = surveyShatteredPeaksDiscoveryTile(world, tx, tz, { limit: 1 });
    assert.ok(prior.cursor);
    assert.throws(() => surveyShatteredPeaksDiscoveryTile(world, tx, tz, { version: 2, cursor: prior.cursor }), /Stale/);
    assert.equal(world.edits.size, 0);
  }
});

test('the version 3 atlas finds a cathedral whose passage stays inside its assigned territory', () => {
  const seed = -743, tx = -3, tz = 0;
  const first = scan(new ShatteredPeaksStrataWorld(seed), tx, tz, 7, 3);
  assert.equal(first.family, 'The Glass Cathedral');
  assert.equal(first.probes, 6038);
  assert.deepEqual(first.discovery.origin, [-362, 31, 9]);
  assert.deepEqual(first, scan(new ShatteredPeaksStrataWorld(seed), tx, tz, 64, 3));
  const { cells, footings, route } = first.discovery;
  assert.equal(route.length, 13);
  for (const [x, , z] of [...cells, ...footings, ...route]) {
    assert.equal(Math.floor(x / 128), tx);
    assert.equal(Math.floor(z / 128), tz);
  }
});

test('the version 4 atlas adds the Echoing Hall without changing older discovery identities', () => {
  const older = scan(new ShatteredPeaksStrataWorld(-743), -4, -2, 7);
  assert.equal(older.family, 'The Broken Stair');
  for (const [seed, tx, tz, expectedOrigin, probes, cellCount] of [
    [-743, -4, -2, [-402, 28, -162], 296, 149],
    [10301, -4, -1, [-391, 61, -54], 424, 153]
  ]) {
    const terrain = new ShatteredPeaksStrataWorld(seed);
    const hall = scan(terrain, tx, tz, 7, 4);
    assert.equal(hall.family, 'The Echoing Hall');
    assert.equal(hall.discovery.route.length, 13);
    assert.deepEqual(hall, scan(new ShatteredPeaksStrataWorld(seed), tx, tz, 64, 4));
    const { cells, footings, route, crest, origin, axis } = hall.discovery;
    assert.deepEqual(origin, expectedOrigin);
    assert.equal(hall.probes, probes);
    assert.equal(cells.length, cellCount);
    assert.equal(footings.length, 14);
    const world = openEchoingHallWitness(terrain, hall.discovery);
    const stations = route.map(([x, feet, z]) => ({ x, feet, z }));
    assert.ok(replayShatteredPeaksGroundRoute(world, stations).ok);
    assert.ok(replayShatteredPeaksGroundRoute(world, stations.toReversed()).ok);
    const unconnected = new Set(cells.map(([x, y, z]) => worldKey(x, y, z)));
    assert.equal(unconnected.size, cells.length);
    const connected = [crest];
    assert.ok(unconnected.delete(worldKey(...crest)));
    for (const [x, y, z] of connected)
      for (const point of [[x-1,y,z],[x+1,y,z],[x,y-1,z],[x,y+1,z],[x,y,z-1],[x,y,z+1]])
        if (unconnected.delete(worldKey(...point))) connected.push(point);
    assert.equal(unconnected.size, 0);
    for (const point of footings) assert.equal(world.get(...point), terrain.get(...point));
    for (const point of [crest, footings[0], route[0]]) {
      assert.equal(surveyEchoingHall(terrain, { x: origin[0], z: origin[2], axis,
        reservedAt: (x, y, z) => worldKey(x, y, z) === worldKey(...point) }), null);
    }
    const prior = surveyShatteredPeaksDiscoveryTile(terrain, tx, tz, { version: 3, limit: 1 });
    assert.throws(() => surveyShatteredPeaksDiscoveryTile(terrain, tx, tz, { version: 4, cursor: prior.cursor }), /Stale/);
    for (const [x, , z] of [...cells, ...footings, ...route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
  }
});
