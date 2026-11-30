import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { surveyDesertDiscoveryTile } from '../../src/manual-biomes/forgotten-sands-discovery-distribution.mjs';
import { openLostTempleWitness, surveyLostTemple } from '../../src/manual-biomes/forgotten-sands-lost-temple.mjs';
import { createRestoredDesertResearchWorld } from '../../src/manual-biomes/forgotten-sands-restored-ground.mjs';

const root = process.env.UNIFIED_GAME_SOURCE;
assert.ok(root, 'Set UNIFIED_GAME_SOURCE to the released Physics checkout');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  'e237994d21538461584ce29cffd3ba770f8c71a4');
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [{ FourRegionWorld, fourRegionProfile }, { VEILREACH_GENERATOR }, { collides, terrainHeight }] = await Promise.all([
  load('manual-biomes/profile-world.mjs'), load('environment-ground.mjs'), load('voxel.mjs')
]);
const Desert = createRestoredDesertResearchWorld(FourRegionWorld, terrainHeight);

test('a buried temple keeps its native roof and floor and qualifies both directions', () => {
  for (const [seed, tx, tz, origin, count, probes] of [
    [-743, 13, 9, [1734, 8, 1184], 261, 19], [10301, 12, 10, [1559, 8, 1336], 249, 33]
  ]) {
    const source = new Desert(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
    const result = finish(source, tx, tz, 7);
    assert.deepEqual(result, finish(source, tx, tz, 64));
    const { plan, walk } = result;
    assert.equal(result.probes, probes);
    assert.notEqual(result.identity, surveyDesertDiscoveryTile(source, tx, tz, { catalog: 'monuments', limit: 1 }).identity);
    assert.deepEqual(walk, { forward: 228, reverse: 228 });
    assert.equal(plan.name, 'Lost Temple');
    assert.deepEqual(plan.origin, origin);
    assert.equal(plan.cells.length, count);
    assert.equal(plan.route.length, 17);
    assert.equal(plan.roof.length, 59);
    assert.equal(plan.footings.length, 83);
    const witness = openLostTempleWitness(source, plan);
    for (const point of [...plan.roof, ...plan.footings]) assert.equal(witness.get(...point), source.get(...point));
    for (const [x, feet, z] of plan.route) {
      assert.equal(collides(witness, x + .5, feet + .004, z + .5), false);
      assert.equal(collides(witness, x + .5, feet - .004, z + .5), true);
    }
    const [x, , z] = origin, reserve = plan.roof[0].join(',');
    assert.equal(surveyLostTemple(source, { x, z, axis: plan.axis, reservedAt: (...point) => point.join(',') === reserve }), null);
    assert.equal(source.edits.size, 0);
  }
});

function finish(source, tx, tz, limit) {
  let cursor = null, probes = 0;
  do {
    const result = surveyDesertDiscoveryTile(source, tx, tz, { catalog: 'buried', cursor, limit });
    probes += result.probes;
    if (!result.cursor) return { ...result, probes };
    cursor = result.cursor;
  } while (probes < 512);
  throw Error('Buried temple survey exceeded its probe budget');
}
