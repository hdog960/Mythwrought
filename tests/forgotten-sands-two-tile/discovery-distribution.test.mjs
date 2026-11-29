import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { DESERT_DISCOVERY_TILE_SIZE, surveyDesertDiscoveryTile } from '../../src/manual-biomes/forgotten-sands-discovery-distribution.mjs';
import { createRestoredDesertResearchWorld } from '../../src/manual-biomes/forgotten-sands-restored-ground.mjs';
import { P0_TILE_BASE } from '../../src/manual-biomes/forgotten-sands-tile-world.mjs';

const root = process.env.P0_CURRENT_SOURCE;
assert.ok(root, 'P0_CURRENT_SOURCE must point to the pinned game source checkout');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), P0_TILE_BASE);
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [P, V] = await Promise.all(['manual-biomes/profile-world.mjs', 'voxel.mjs'].map(load));
const Host = createRestoredDesertResearchWorld(P.FourRegionWorld, V.terrainHeight);
const worldAt = seed => new Host(seed, P.fourRegionProfile(seed, P.M8_MOUNTAIN_GENERATOR));

function finish(world, tx, tz, limit, catalog = 'original') {
  let cursor = null, probes = 0;
  do {
    const step = surveyDesertDiscoveryTile(world, tx, tz, { cursor, limit, catalog });
    assert.ok(step.probes <= limit);
    probes += step.probes;
    assert.ok(probes <= 512);
    if (step.state !== 'pending') return { ...step, probes };
    cursor = JSON.parse(JSON.stringify(step.cursor));
  } while (cursor);
  throw Error('Pending Desert survey omitted its continuation');
}

test('signed Desert world seeds reproduce sparse, walkable discovery tiers across slice schedules', () => {
  const size = DESERT_DISCOVERY_TILE_SIZE, placements = [];
  for (const [seed, tx, tz, tier, origin] of [
    [42, 3, -2, 'medium', [467, 7, -165]], [42, 4, -2, 'small', [544, 5, -188]],
    [10301, 2, -3, 'colossal', [343, 9, -280]], [-743, 11, 6, 'colossal', [1508, 11, 874]]
  ]) {
    const world = worldAt(seed), result = finish(world, tx, tz, 7);
    assert.deepEqual(result, finish(worldAt(seed), tx, tz, 64));
    assert.equal(result.state, 'admitted');
    assert.equal(result.tier, tier);
    assert.deepEqual(result.plan.origin, origin);
    assert.ok(result.walk.forward > 0 && result.walk.reverse > 0);
    for (const [x, , z] of [...result.plan.cells, ...(result.plan.route ?? result.plan.approach)]) {
      assert.ok(x >= tx * size + 5 && x < (tx + 1) * size - 5);
      assert.ok(z >= tz * size + 5 && z < (tz + 1) * size - 5);
    }
    assert.equal(world.edits.size, 0);
    placements.push({ seed, tile: [tx, tz], origin, tier, probes: result.probes, ...result.walk });
  }

  const world = worldAt(42), pending = surveyDesertDiscoveryTile(world, 3, -2, { limit: 1 });
  assert.equal(pending.state, 'pending');
  assert.throws(() => surveyDesertDiscoveryTile(world, 4, -2, { cursor: pending.cursor }), /Stale Desert discovery cursor/);
  assert.throws(() => surveyDesertDiscoveryTile(worldAt(-42), 3, -2, { cursor: pending.cursor }), /Stale Desert discovery cursor/);
  assert.ok(world.set(4, 17, 5, V.BLOCK.WOOD));
  assert.throws(() => surveyDesertDiscoveryTile(world, 3, -2), /unedited Desert source/);

  const cohort = [];
  for (const seed of [42, 10301, -743]) {
    const world = worldAt(seed), counts = { empty: 0, wilderness: 0, small: 0, medium: 0, colossal: 0 };
    for (let tx = 0; tx < 7; tx++) for (let tz = -4; tz < 3; tz++) {
      const result = finish(world, tx, tz, 64);
      if (result.state === 'empty') counts.empty++;
      if (result.tier === 'wilderness' || result.state === 'admitted') counts[result.tier]++;
    }
    assert.ok(counts.empty >= 30 && counts.wilderness >= 24);
    assert.ok(counts.small + counts.medium + counts.colossal > 0);
    cohort.push({ seed, tiles: 49, ...counts });
  }
  console.log('DESERT DISCOVERY DISTRIBUTION ' + JSON.stringify({ placements, cohort }));
});

test('the versioned celestial catalog places all four named families with bounded replay', () => {
  const catalog = 'celestial', results = [];
  for (const [seed, tx, tz, name, origin, probes] of [
    [42, 16, -3, 'Three-Moon Observatory', [2119, 11, -316], 5],
    [42, 3, -2, 'Hollow Sun', [427, 6, -150], 459],
    [42, 5, 1, 'Singing Spires', [707, 8, 162], 5],
    [-743, 15, -7, 'Serpent Altars', [2003, 10, -866], 10]
  ]) {
    const found = finish(worldAt(seed), tx, tz, 64, catalog);
    assert.equal(found.state, 'admitted');
    assert.equal(found.tier, 'medium');
    assert.equal(found.plan.name, name);
    assert.deepEqual(found.plan.origin, origin);
    assert.equal(found.probes, probes);
    assert.match(found.identity, /^desert-discovery-tile-v2:/);
    assert.deepEqual(finish(worldAt(seed), tx, tz, 7, catalog), found);
    results.push({ seed, tile: [tx, tz], name, origin, probes, ...found.walk });
  }
  const world = worldAt(42), pending = surveyDesertDiscoveryTile(world, 3, -2, { catalog, limit: 1 });
  assert.ok(pending.cursor);
  assert.throws(() => surveyDesertDiscoveryTile(world, 3, -2, { cursor: pending.cursor }), /Stale Desert discovery cursor/);
  assert.equal(finish(world, 3, -2, 64).plan.name, 'Three-Moon Observatory');
  console.log('DESERT CELESTIAL DISCOVERY CATALOG ' + JSON.stringify(results));
});

test('the separate oasis catalog only admits existing water with a walkable dry bank', () => {
  const catalog = 'oases', results = [];
  for (const [seed, tx, tz, origin, probes] of [[10301, 4, 0, [566, 4, 34], 2], [-743, -16, 20, [-2023, 7, 2625], 4]]) {
    const world = worldAt(seed), found = finish(world, tx, tz, 64, catalog);
    assert.equal(found.state, 'admitted');
    assert.equal(found.plan.name, 'Lost Oasis');
    assert.deepEqual(found.plan.origin, origin);
    assert.equal(found.plan.water.length, 49);
    assert.equal(found.probes, probes);
    assert.deepEqual(finish(worldAt(seed), tx, tz, 1, catalog), found);
    assert.deepEqual(found.walk, { forward: 143, reverse: 143 });
    for (const [x, , z] of [...found.plan.cells, ...found.plan.approach, ...found.plan.water]) {
      assert.equal(Math.floor(x / DESERT_DISCOVERY_TILE_SIZE), tx);
      assert.equal(Math.floor(z / DESERT_DISCOVERY_TILE_SIZE), tz);
    }
    const pending = surveyDesertDiscoveryTile(world, tx, tz, { catalog, limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyDesertDiscoveryTile(world, tx, tz, { cursor: pending.cursor }), /Stale/);
    results.push({ seed, tile: [tx, tz], origin, probes, walk: found.walk });
  }
  const world = worldAt(10301), untouched = finish(world, 0, 0, 64, catalog);
  assert.equal(untouched.state, 'empty');
  assert.equal(untouched.probes, 0);
  console.log('DESERT OASIS DISCOVERY ATLAS ' + JSON.stringify(results));
});

test('the monument catalog gives Twin-Maw Sentinel one territory and two qualified passages', () => {
  const catalog = 'monuments', results = [];
  for (const [seed, tx, tz, origin, probes] of [[42, 13, 10, [1698, 9, 1329], 4], [-743, 13, -18, [1691, 9, -2208], 7]]) {
    const world = worldAt(seed), found = finish(world, tx, tz, 3, catalog);
    assert.equal(found.state, 'admitted');
    assert.equal(found.tier, 'medium');
    assert.equal(found.plan.name, 'Twin-Maw Sentinel');
    assert.equal(found.probes, probes);
    assert.match(found.identity, /^desert-discovery-tile-v3:/);
    assert.deepEqual(found.plan.origin, origin);
    assert.deepEqual(finish(worldAt(seed), tx, tz, 64, catalog), found);
    assert.deepEqual(found.walk.passages, [{ forward: 172, reverse: 172 }, { forward: 172, reverse: 172 }]);
    const size = DESERT_DISCOVERY_TILE_SIZE;
    for (const [x, , z] of [...found.plan.cells, ...found.plan.routes.flat()]) {
      assert.equal(Math.floor(x / size), tx);
      assert.equal(Math.floor(z / size), tz);
    }
    const pending = surveyDesertDiscoveryTile(world, tx, tz, { catalog, limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyDesertDiscoveryTile(world, tx, tz, { catalog: 'celestial', cursor: pending.cursor }), /Stale/);
    results.push({ seed, tile: [tx, tz], origin, probes, walks: found.walk.passages });
  }
  const unassigned = finish(worldAt(42), 2, 0, 64, catalog);
  assert.equal(unassigned.tier, 'wilderness');
  assert.equal(unassigned.probes, 0);
  console.log('DESERT TWIN-MAW SENTINEL ATLAS ' + JSON.stringify(results));
});
