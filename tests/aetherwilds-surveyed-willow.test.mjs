import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR as generator,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR as previousGenerator,
} from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { SKY_DAY_MS } from '../src/world-clock.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { aetherwildsMiningFamily, observeAetherwildsHarvest } from '../src/world-ascension/aetherwilds-local-harvest.mjs';

test('surveyed Silver Willow keeps native traversal, guarded harvesting and exact renewal', () => {
  const survey = JSON.parse(readFileSync(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v543-aetherwilds-willow-survey.json', import.meta.url)));
  const plant = 'aw:silver-willow-leaves', item = 'silver-willow-cutting';
  const { cell, view: [x, feet, z], path } = survey.resources[plant];
  const route = path.map(([x, feet, z]) => ({ x: Math.floor(x), feet, z: Math.floor(z) }));
  const pose = { x, feet, z, onGround: true }, eye = [x, feet + 1.55, z];
  const delta = cell.map((value, axis) => value + .5 - eye[axis]);
  const facing = delta.map(value => value / Math.hypot(...delta));
  const seed = survey.seed;
  const terrain = createAetherwildsArrival(seed, { generator });
  const observe = (world, resident = () => true) => observeAetherwildsHarvest(world, pose, eye, facing, resident);

  assert.equal(traverseRetainedDescent(terrain.world, route).ok, true);
  assert.deepEqual(observe(terrain), { cell, plant, item, cutting: true, revision: 0 });
  assert.equal(observe(terrain, () => false), null);
  const earlier = createAetherwildsArrival(seed, { generator: previousGenerator });
  assert.equal(earlier.material(earlier.getVisual(...cell)).id, plant);
  assert.equal(observe(earlier), null);
  assert.equal(aetherwildsMiningFamily(seed, [264, 24, 1224], generator).item, 'dreamwood-log');
  assert.equal(aetherwildsMiningFamily(seed, [24, 41, 1058], generator).item, 'verdant-stone');

  const time = 1000, readyAt = time + SKY_DAY_MS;
  const record = { cell, plant, item, count: 1, readyAt };
  assert.equal(terrain.applyFloraRenewal(record, time, pose).length, 7);
  assert.equal(terrain.getVisual(...cell), BLOCK.AIR);
  assert.equal(observe(terrain), null);
  assert.equal(traverseRetainedDescent(terrain.world, route.toReversed()).ok, true);

  const reopened = createAetherwildsArrival(seed, { generator });
  reopened.applyFloraRenewal(record, readyAt - 1, pose);
  assert.equal(observe(reopened), null);
  const crossing = { x: cell[0] + .5, feet: cell[1] - .7, z: cell[2] + .5 };
  assert.deepEqual(reopened.refreshFlora(readyAt, crossing), []);
  assert.equal(reopened.getVisual(...cell), BLOCK.AIR);
  assert.equal(reopened.refreshFlora(readyAt, pose).length, 7);
  assert.equal(observe(reopened).item, item);
  assert.throws(() => earlier.applyFloraRenewal(record, time, pose), /original flora/);
});
