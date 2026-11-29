import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BLOCK } from '../../src/voxel.mjs';
import { inspectWildsLandmarkWalk } from '../../src/manual-biomes/enchanted-wilds-landmark-walk.mjs';
import { WildsFamilyResearchWorld, wildsRegionAt } from '../../src/manual-biomes/enchanted-wilds-family-source.mjs';
import { WILDS_LANDMARKS } from '../../src/manual-biomes/enchanted-wilds-landmarks.mjs';

test('the six confirmed Wilds landmarks have native round-trip approaches from outside their footprints', () => {
  const found = new Map();
  let checked = 0, obstructed = 0, obstructionChecked = false;
  for (const seed of [179, 42, 2026]) {
    const world = new WildsFamilyResearchWorld(seed);
    for (let cz = -51; cz <= -24; cz++) for (let cx = -18; cx <= 16; cx++) {
      if (wildsRegionAt(cx * 16 + 8, cz * 16 + 8, seed) === null) continue;
      const plan = world.wildsSource.landmark(cx, cz);
      if (!plan || plan.id >= 6 || found.has(plan.id)) continue;
      checked++;
      const route = inspectWildsLandmarkWalk(world, plan);
      if (!route) { obstructed++; continue; }
      assert.ok(route.distance >= 6 && route.forward > 0 && route.reverse > 0);
      found.set(plan.id, { seed, name: plan.name, origin: plan.origin, turn: plan.turn, ...route });

      if (!obstructionChecked) {
        const floor = plan.approach.filter(([, y]) => y === plan.origin[1] + 1);
        const barrier = [floor[3], floor[9]];
        for (const cell of barrier) assert.ok(world.set(...cell, BLOCK.STONE));
        assert.equal(inspectWildsLandmarkWalk(world, plan), null);
        for (const cell of barrier) assert.ok(world.set(...cell, BLOCK.AIR));
        assert.equal(world.edits.size, 0);
        assert.deepEqual(inspectWildsLandmarkWalk(world, plan), route);
        obstructionChecked = true;
      }
    }
    if (found.size === 6) break;
  }
  assert.deepEqual([...found.keys()].sort((a, b) => a - b).map(id => WILDS_LANDMARKS[id]), WILDS_LANDMARKS.slice(0, 6));
  assert.ok(obstructionChecked);
  console.log('WILDS LANDMARK WALKS ' + JSON.stringify({ checked, obstructed, routes: [...found.values()] }));
});

test('all six confirmed Wilds landmarks keep grounded approaches on both signed-seed worlds', async () => {
  const release = process.env.UNIFIED_GAME_SOURCE;
  const revision = 'e237994d21538461584ce29cffd3ba770f8c71a4';
  let controller = {};
  if (release) {
    assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: release, encoding: 'utf8' }).trim(), revision);
    const load = file => import(pathToFileURL(resolve(release, 'src', file)).href);
    const [{ collides }, { stepPlayer }] = await Promise.all(['voxel.mjs', 'physics.mjs'].map(load));
    controller = { collides, stepPlayer };
  }
  const cohort = [];
  for (const seed of [-743, 10301]) {
    const world = new WildsFamilyResearchWorld(seed), found = new Map();
    survey: for (let cz = -51; cz <= -24; cz++) for (let cx = -18; cx <= 16; cx++) {
      if (wildsRegionAt(cx * 16 + 8, cz * 16 + 8, seed) === null) continue;
      const plan = world.wildsSource.landmark(cx, cz);
      if (!plan || plan.id >= 6 || found.has(plan.id)) continue;
      const walk = inspectWildsLandmarkWalk(world, plan, { ...controller, centered: true });
      if (!walk) continue;
      assert.ok(walk.distance >= 6 && walk.forward > 0 && walk.reverse > 0);
      assert.equal(walk.from.x - Math.floor(walk.from.x), .5);
      assert.equal(walk.from.z - Math.floor(walk.from.z), .5);
      found.set(plan.id, { chunk: [cx, cz], plan, walk });
      if (found.size === 6) break survey;
    }
    assert.deepEqual([...found.keys()].sort((a, b) => a - b).map(id => WILDS_LANDMARKS[id]), WILDS_LANDMARKS.slice(0, 6));
    const cold = new WildsFamilyResearchWorld(seed), observations = [];
    for (const { chunk, plan, walk } of [...found.values()].reverse()) {
      assert.deepEqual(cold.wildsSource.landmark(...chunk), plan);
      assert.deepEqual(inspectWildsLandmarkWalk(cold, plan, { ...controller, centered: true }), walk);
      for (const [x, y, z, id] of plan.cells) {
        assert.equal(cold.get(x, y, z), id);
        assert.equal(cold.environmentCaves.get(x, y, z), undefined);
        assert.equal(Math.floor(x / 16), chunk[0]);
        assert.equal(Math.floor(z / 16), chunk[1]);
      }
      for (const point of plan.approach) {
        assert.equal(cold.get(...point), BLOCK.AIR);
        assert.equal(cold.environmentCaves.get(...point), undefined);
      }
      observations.push({ id: plan.id, chunk, name: plan.name, origin: plan.origin, walk });
    }
    assert.equal(world.edits.size + cold.edits.size, 0);
    cohort.push({ seed, landmarks: observations.sort((a, b) => a.id - b.id) });
  }
  console.log('SIGNED WILDS LANDMARK WALKS ' + JSON.stringify({ release: release ? revision : null, cohort }));
});
