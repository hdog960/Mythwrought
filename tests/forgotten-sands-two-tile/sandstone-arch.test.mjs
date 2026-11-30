import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { surveySandstoneArch } from '../../src/manual-biomes/forgotten-sands-sandstone-arch.mjs';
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

test('the sandstone arch roots both banks and preserves the walking opening', () => {
  for (const [seed, tx, tz, origin, cellCount, probes] of [[-743, 13, 8, [1732, 10, 1059], 136, 8], [10301, 11, 12, [1484, 8, 1643], 140, 1]]) {
    const world = new Desert(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
    const options = { catalog: 'landforms', limit: 64 };
    const result = surveyDesertDiscoveryTile(world, tx, tz, options);
    assert.equal(result.probes, probes);
    const first = surveyDesertDiscoveryTile(world, tx, tz, { ...options, limit: 7 });
    if (first.cursor) {
      const next = surveyDesertDiscoveryTile(world, tx, tz, { ...options, limit: 7, cursor: first.cursor });
      assert.deepEqual({ ...next, probes: first.probes + next.probes }, result);
    } else assert.deepEqual(first, result);
    assert.deepEqual(result.walk, { forward: 228, reverse: 228 });
    const arch = result.plan;
    assert.equal(arch?.name, 'Sandstone Arch');
    assert.deepEqual(arch.origin, origin);
    assert.equal(arch.footings.length, 12);
    assert.equal(arch.route.length, 17);
    assert.equal(arch.cells.length, cellCount);
    assert.ok(arch.cells.every(([, y]) => y <= 19));
    const all = new Set(arch.cells.map(cell => cell.slice(0, 3).join(',')));
    assert.equal(all.size, arch.cells.length);
    for (const [x, feet, z] of arch.route) {
      assert.notEqual(world.get(x, feet - 1, z), BLOCK.AIR);
      for (const rise of [0, 1, 2]) assert.ok(!all.has([x, feet + rise, z].join(',')));
    }
    const [x, , z] = origin, veto = arch.footings[0].join(',');
    assert.equal(surveySandstoneArch(world, { x, z, axis: arch.axis, reservedAt: (...cell) => cell.join(',') === veto }), null);
  }
});
