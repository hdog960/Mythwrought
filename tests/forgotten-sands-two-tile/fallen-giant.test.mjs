import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { surveyDesertFallenGiant } from '../../src/manual-biomes/forgotten-sands-fallen-giant.mjs';
import { surveyDesertDiscoveryTile } from '../../src/manual-biomes/forgotten-sands-discovery-distribution.mjs';
import { createRestoredDesertResearchWorld } from '../../src/manual-biomes/forgotten-sands-restored-ground.mjs';

const root = process.env.UNIFIED_GAME_SOURCE;
assert.ok(root, 'Set UNIFIED_GAME_SOURCE to the released Physics checkout');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  'e237994d21538461584ce29cffd3ba770f8c71a4');
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [{ FourRegionWorld, fourRegionProfile }, { VEILREACH_GENERATOR }, { BLOCK, terrainHeight }] = await Promise.all([
  load('manual-biomes/profile-world.mjs'), load('environment-ground.mjs'), load('voxel.mjs')
]);
const Desert = createRestoredDesertResearchWorld(FourRegionWorld, terrainHeight);

test('the fallen giant leaves the native walking flank and every stone footing intact', () => {
  for (const [seed, tx, tz, origin, probes] of [[-743, 11, 6, [1429, 9, 859], 76], [10301, 19, 14, [2501, 8, 1883], 17]]) {
    const world = new Desert(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
    const result = finish(world, tx, tz, 7);
    assert.deepEqual(result, finish(world, tx, tz, 64));
    assert.equal(result.probes, probes);
    assert.equal(result.tier, 'colossal');
    assert.deepEqual(result.walk, { forward: 341, reverse: 341 });
    const { plan } = result;
    assert.equal(plan.name, 'Fallen Stone Giant');
    assert.deepEqual(plan.origin, origin);
    assert.equal(plan.route.length, 25);
    assert.equal(plan.cells.length, 1364);
    assert.equal(plan.footings.length, 364);
    const occupied = new Set(plan.cells.map(cell => cell.slice(0, 3).join(',')));
    for (const [x, y, z] of plan.footings) {
      assert.notEqual(world.get(x, y, z), BLOCK.AIR);
      assert.ok(occupied.has([x, y + 1, z].join(',')));
    }
    for (const [x, feet, z] of plan.route) {
      assert.notEqual(world.get(x, feet - 1, z), BLOCK.AIR);
      assert.equal(world.get(x, feet, z), BLOCK.AIR);
      assert.ok(!occupied.has([x, feet, z].join(',')));
    }
    const [x, , z] = origin, veto = plan.footings[0].join(',');
    assert.equal(surveyDesertFallenGiant(world, { x, z, axis: plan.axis, reservedAt: (...cell) => cell.join(',') === veto }), null);
  }
});

function finish(world, tx, tz, limit) {
  let cursor = null, probes = 0;
  do {
    const result = surveyDesertDiscoveryTile(world, tx, tz, { catalog: 'remains', cursor, limit });
    probes += result.probes;
    if (!result.cursor) return { ...result, probes };
    cursor = result.cursor;
  } while (probes < 512);
  throw Error('Fallen giant survey exceeded its probe budget');
}
