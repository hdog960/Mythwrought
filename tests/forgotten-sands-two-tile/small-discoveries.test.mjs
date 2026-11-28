import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { openDesertDiscoveryWitness, surveyDesertDiscovery } from '../../src/manual-biomes/forgotten-sands-small-discoveries.mjs';
import { createRestoredDesertResearchWorld } from '../../src/manual-biomes/forgotten-sands-restored-ground.mjs';
import { P0_TILE_BASE } from '../../src/manual-biomes/forgotten-sands-tile-world.mjs';

const root = process.env.P0_CURRENT_SOURCE;
assert.ok(root, 'P0_CURRENT_SOURCE must point to the pinned game source checkout');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), P0_TILE_BASE);
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [P, V, { stepPlayer }] = await Promise.all(['manual-biomes/profile-world.mjs', 'voxel.mjs', 'physics.mjs'].map(load));

function walk(world, approach, axis) {
  const [x, feet, z] = approach[0], component = axis === 'x' ? 0 : 2;
  const end = approach.at(-1), distance = end[component] - approach[0][component], direction = Math.sign(distance);
  const yaw = axis === 'x' ? direction * Math.PI / 2 : direction > 0 ? 0 : Math.PI;
  const actor = { x: x + .5, feet, z: z + .5, yaw, vX: 0, vY: 0, vZ: 0,
    onGround: true, coyote: 0, jumpBuffer: 0 };
  const along = () => axis === 'x' ? actor.x : actor.z;
  let frames = 0;
  while ((end[component] + .5 - along()) * direction > .1 && frames < 120) {
    assert.equal(stepPlayer(world, actor, { forward: 1 }, 1 / 60).hitWall, false);
    frames++;
  }
  for (let tick = 0; tick < 20; tick++) stepPlayer(world, actor, {}, 1 / 60);
  assert.ok(frames < 120 && actor.onGround && Math.abs(actor.feet - end[1]) < .12);
  return frames;
}

test('small Desert discoveries are visible source geometry beside an unchanged walking approach', () => {
  const Host = createRestoredDesertResearchWorld(P.FourRegionWorld, V.terrainHeight), results = [];
  for (const [seed, sites] of [[42, [[693, -222], [714, -222]]], [10301, [[626, -207], [644, -207]]]]) {
    const terrain = new Host(seed, P.fourRegionProfile(seed, P.M8_MOUNTAIN_GENERATOR));
    for (const [index, [x, z]] of sites.entries()) {
      const fossil = index === 0, site = { x, z, axis: fossil ? 'x' : 'z', family: fossil ? 'exposed-fossil' : 'buried-fragment' };
      const plan = surveyDesertDiscovery(terrain, site);
      assert.equal(plan?.cells.length, fossil ? 8 : 10);
      assert.equal(plan.footings.length, fossil ? 8 : 7);
      const world = openDesertDiscoveryWitness(terrain, plan), owners = new Set();
      for (const [a, y, b, id] of plan.cells) {
        assert.notEqual(terrain.get(a, y, b), id);
        assert.equal(world.get(a, y, b), id);
        owners.add([Math.floor(a / 16), Math.floor(b / 16)].join(','));
      }
      for (const point of plan.footings) assert.equal(world.get(...point), terrain.get(...point));
      for (const [a, y, b] of plan.approach) for (let dy = -1; dy <= 2; dy++) {
        assert.equal(world.get(a, y + dy, b), terrain.get(a, y + dy, b));
      }
      const [a, y, b, material] = plan.cells.reduce((highest, cell) => cell[1] > highest[1] ? cell : highest);
      assert.deepEqual(V.raycast(world, [a + .5, y + 3, b + .5], [0, -1, 0], 5)?.hit, [a, y, b]);
      assert.equal(surveyDesertDiscovery(terrain, { ...site, reservedAt: (u, v, w) => u === a && v === y && w === b }), null);
      const old = terrain.get(a, y, b);
      assert.ok(terrain.set(a, y, b, V.BLOCK.WOOD));
      assert.equal(world.get(a, y, b), V.BLOCK.WOOD);
      assert.equal(surveyDesertDiscovery(terrain, site), null);
      assert.ok(terrain.set(a, y, b, old));
      assert.equal(world.get(a, y, b), material);
      for (const key of owners) {
        const coordinates = key.split(',').map(Number);
        assert.notDeepEqual(V.meshChunk(world, ...coordinates), V.meshChunk(terrain, ...coordinates));
      }
      const forward = walk(world, plan.approach, site.axis), reverse = walk(world, [...plan.approach].reverse(), site.axis);
      assert.equal(terrain.edits.size, 0);
      assert.throws(() => world.save(), /approved save profile/);
      results.push({ seed, name: plan.name, origin: plan.origin, cells: plan.cells.length, owners: owners.size, forward, reverse });
    }
  }
  const control = new Host(42, P.fourRegionProfile(42, P.M8_MOUNTAIN_GENERATOR));
  const oasis = control._oasisNear(435, 1578);
  assert.deepEqual(oasis?.center, [435, 6, 1578]);
  assert.equal(oasis.water.length, 49);
  assert.equal(surveyDesertDiscovery(control, { x: 435, z: 1578, axis: 'x', family: 'exposed-fossil' }), null);
  console.log('DESERT SMALL DISCOVERIES ' + JSON.stringify(results));
});
