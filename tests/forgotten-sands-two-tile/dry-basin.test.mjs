import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRestoredDesertResearchWorld } from '../../src/manual-biomes/forgotten-sands-restored-ground.mjs';
import { openDesertBasinWitness, surveyDesertBasin } from '../../src/manual-biomes/forgotten-sands-dry-basin.mjs';
import { surveyDesertDiscoveryTile } from '../../src/manual-biomes/forgotten-sands-discovery-distribution.mjs';

const root = process.env.UNIFIED_GAME_SOURCE;
assert.ok(root, 'Set UNIFIED_GAME_SOURCE to the released Veilreach V2 checkout');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  '9f4d86074f65a98d7bbbbf447a20805d2ddf5a6f');
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [{ FourRegionWorld, fourRegionProfile }, { VEILREACH_GENERATOR }, { BLOCK, collides, terrainHeight }, { stepPlayer }] =
  await Promise.all(['manual-biomes/profile-world.mjs', 'environment-ground.mjs', 'voxel.mjs', 'physics.mjs'].map(load));

test('the dry basin exposes an original floor beneath a two-way desert crossing', () => {
  const Desert = createRestoredDesertResearchWorld(FourRegionWorld, terrainHeight);
  const world = new Desert(10301, fourRegionProfile(10301, VEILREACH_GENERATOR));
  const site = { x: 558, z: -157, axis: 'z' };
  const plan = surveyDesertBasin(world, site);
  assert.ok(plan);
  assert.ok(plan.cells.length >= 150 && plan.floors.length >= 200);
  assert.equal(plan.route.length, 29);
  const [start, basin, end] = [plan.route[0], plan.route[14], plan.route.at(-1)];
  assert.ok(basin[1] <= Math.min(start[1], end[1]) - 2);
  const view = openDesertBasinWitness(world, plan);
  assert.equal(view.upperSourceProfile, world.upperSourceProfile);
  assert.equal(view.upperNaturalRevision, world.upperNaturalRevision);
  for (const point of plan.cells) {
    assert.notEqual(world.get(...point), BLOCK.AIR);
    assert.equal(view.get(...point), BLOCK.AIR);
  }
  for (const point of plan.floors) assert.equal(view.get(...point), world.get(...point));
  for (const route of [plan.route, plan.route.toReversed()]) {
    const [x, feet, z] = route[0], pose = { x: x + .5, z: z + .5, feet, yaw: 0, vX: 0, vY: 0, vZ: 0, onGround: true };
    for (const [x, feet, z] of route.slice(1)) {
      let reached = false;
      for (let frame = 0; frame < 120; frame++) {
        const dx = x + .5 - pose.x, dz = z + .5 - pose.z, distance = Math.hypot(dx, dz);
        if (pose.onGround && distance < .1 && Math.abs(pose.feet - feet) < .04) { reached = true; break; }
        pose.yaw = Math.atan2(dx, dz);
        stepPlayer(view, pose, { forward: Math.min(1, distance * 4) }, 1 / 60);
        assert.equal(collides(view, pose.x, pose.feet, pose.z), false);
      }
      assert.ok(reached, `Unreachable dry basin station (${x}, ${feet}, ${z})`);
    }
  }
  const reserved = plan.cells[0].join(',');
  assert.equal(surveyDesertBasin(world, { ...site, reservedAt: (...point) => point.join(',') === reserved }), null);
  assert.equal(world.edits.size, 0);
});

test('the terrain catalog repeats dry basins across signed seeds and survey schedules', () => {
  const Desert = createRestoredDesertResearchWorld(FourRegionWorld, terrainHeight);
  for (const [seed, tile, expected] of [[-743, [4, -1], [32, 746]], [10301, [3, -2], [206, 721]]]) {
    const world = new Desert(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
    function scan(limit) {
      let cursor = null, result, probes = 0;
      do {
        result = surveyDesertDiscoveryTile(world, ...tile, { catalog: 'terrain', limit, cursor });
        probes += result.probes;
        cursor = result.cursor;
      } while (cursor);
      return { ...result, probes };
    }
    const result = scan(64);
    assert.equal(result.plan.name, 'Dry Basin');
    assert.deepEqual([result.probes, result.plan.cells.length], expected);
    assert.deepEqual(scan(17), result);
    assert.ok(result.walk.forward > 0 && result.walk.reverse > 0);
  }
});
