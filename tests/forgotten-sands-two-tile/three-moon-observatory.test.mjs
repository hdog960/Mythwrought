import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { openThreeMoonObservatoryWitness, surveyThreeMoonObservatory } from '../../src/manual-biomes/forgotten-sands-three-moon-observatory.mjs';
import { openHollowSunWitness, surveyHollowSun } from '../../src/manual-biomes/forgotten-sands-hollow-sun.mjs';
import { openDesertCelestialFormWitness, surveyDesertCelestialForm } from '../../src/manual-biomes/forgotten-sands-celestial-forms.mjs';
import { createRestoredDesertResearchWorld } from '../../src/manual-biomes/forgotten-sands-restored-ground.mjs';
import { P0_TILE_BASE } from '../../src/manual-biomes/forgotten-sands-tile-world.mjs';

const root = process.env.P0_CURRENT_SOURCE;
assert.ok(root, 'P0_CURRENT_SOURCE must point to the pinned game source checkout');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), P0_TILE_BASE);
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [P, V, { stepPlayer }, { sampleThreeMoons }, { SKY_DAY_MS }] = await Promise.all([
  'manual-biomes/profile-world.mjs', 'voxel.mjs', 'physics.mjs', 'sky-moons.mjs', 'world-clock.mjs'
].map(load));

function traverse(world, route) {
  const [x, feet, z] = route[0], target = route.at(-1), direction = Math.sign(target[2] - z);
  const actor = { x: x + .5, feet, z: z + .5, yaw: direction > 0 ? 0 : Math.PI, vX: 0, vY: 0, vZ: 0,
    onGround: true, coyote: 0, jumpBuffer: 0 };
  let frames = 0;
  while ((target[2] + .5 - actor.z) * direction > .09 && frames < 200) {
    assert.equal(stepPlayer(world, actor, { forward: 1 }, 1 / 60).hitWall, false);
    assert.equal(V.collides(world, actor.x, actor.feet, actor.z), false);
    frames++;
  }
  for (let i = 0; i < 25; i++) stepPlayer(world, actor, {}, 1 / 60);
  assert.ok(actor.onGround && Math.abs(actor.feet - target[1]) < .16 && frames < 200);
  return frames;
}

test('the Three-Moon Observatory admits real approaches and three clear sighting bays', () => {
  const Host = createRestoredDesertResearchWorld(P.FourRegionWorld, V.terrainHeight), results = [];
  for (const [seed, site, total] of [[42, { x: 700, z: -241 }, 57], [10301, { x: 632, z: -201 }, 54]]) {
    const terrain = new Host(seed, P.fourRegionProfile(seed, P.M8_MOUNTAIN_GENERATOR));
    const plan = surveyThreeMoonObservatory(terrain, site);
    assert.equal(plan?.cells.length, total);
    assert.equal(plan.supports.length, 6);
    assert.equal(plan.route.length, 11);
    const world = openThreeMoonObservatoryWitness(terrain, plan), owners = new Set();
    for (const [x, y, z, id] of plan.cells) {
      assert.equal(terrain.get(x, y, z), V.BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
      owners.add([Math.floor(x / 16), Math.floor(z / 16)].join(','));
    }
    for (const [x, y, z] of plan.supports) {
      assert.equal(world.get(x, y, z), terrain.get(x, y, z));
      assert.notEqual(world.get(x, y + 1, z), V.BLOCK.AIR);
    }
    const [x, y, z] = plan.origin, eye = [x + .5, y + 3.5, z + .5];
    assert.equal(V.raycast(world, eye, [0, 1, 0], 32), null);
    assert.equal(plan.apertures.length, 3);
    for (const [a, b, c] of plan.apertures) {
      assert.equal(world.get(a, b, c), V.BLOCK.AIR);
      assert.equal(V.raycast(world, eye, [a - x, 0, c - z], 7), null);
    }
    assert.equal(sampleThreeMoons(SKY_DAY_MS / 8, SKY_DAY_MS * 18).moons.length, 3);
    const target = plan.cells.find(row => row[3] === V.BLOCK.CRYSTAL).slice(0, 3);
    assert.deepEqual(V.raycast(world, [target[0] + .5, target[1] + 3, target[2] + .5], [0, -1, 0], 5)?.hit, target);
    assert.equal(surveyThreeMoonObservatory(terrain, { ...site, reservedAt: (...point) =>
      point.every((value, index) => value === target[index]) }), null);
    for (const key of owners) {
      const region = key.split(',').map(Number);
      assert.notDeepEqual(V.meshChunk(world, ...region), V.meshChunk(terrain, ...region));
    }
    const forward = traverse(world, plan.route), reverse = traverse(world, [...plan.route].reverse());
    assert.equal(terrain.edits.size, 0);
    results.push({ seed, origin: plan.origin, cells: plan.cells.length, owners: owners.size, apertures: plan.apertures,
      forward, reverse });
  }
  console.log('THREE-MOON OBSERVATORIES ' + JSON.stringify(results));
});

test('Hollow Sun preserves an open ring and an original ground-level passage', () => {
  const Host = createRestoredDesertResearchWorld(P.FourRegionWorld, V.terrainHeight), results = [];
  for (const [seed, x, z] of [[42, 705, -238], [10301, 630, -185]]) {
    const terrain = new Host(seed, P.fourRegionProfile(seed, P.M8_MOUNTAIN_GENERATOR));
    const site = { x, z, axis: 'z' }, plan = surveyHollowSun(terrain, site);
    assert.equal(plan?.cells.length, 120);
    assert.equal(plan.footings.length, 4);
    const world = openHollowSunWitness(terrain, plan), owners = new Set();
    const connected = new Set(plan.cells.map(row => row.slice(0, 3).join(',')));
    const queue = [plan.cells[0].slice(0, 3)];
    connected.delete(queue[0].join(','));
    for (let index = 0; index < queue.length; index++) {
      const [a, y, b] = queue[index];
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const next = [a + dx, y + dy, b + dz];
        if (connected.delete(next.join(','))) queue.push(next);
      }
    }
    assert.equal(queue.length, plan.cells.length);
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(terrain.get(a, y, b), V.BLOCK.AIR);
      assert.equal(world.get(a, y, b), id);
      owners.add([Math.floor(a / 16), Math.floor(b / 16)].join(','));
    }
    for (const [a, y, b] of plan.footings) {
      assert.equal(world.get(a, y, b), terrain.get(a, y, b));
      assert.notEqual(world.get(a, y + 1, b), V.BLOCK.AIR);
    }
    const [, mid] = plan.center, crown = [x, mid + 5, z];
    assert.equal(V.raycast(world, [x + .5, mid + .5, z - 6.5], [0, 0, 1], 14), null);
    assert.deepEqual(V.raycast(world, [x + .5, mid + 8, z + .5], [0, -1, 0], 7)?.hit, crown);
    assert.equal(surveyHollowSun(terrain, { ...site, reservedAt: (...point) => point.every((value, index) => value === crown[index]) }), null);
    for (const key of owners) {
      const coordinates = key.split(',').map(Number);
      assert.notDeepEqual(V.meshChunk(world, ...coordinates), V.meshChunk(terrain, ...coordinates));
    }
    const forward = traverse(world, plan.route), reverse = traverse(world, [...plan.route].reverse());
    assert.equal(terrain.edits.size, 0);
    results.push({ seed, center: plan.center, crown, cells: plan.cells.length, owners: owners.size, forward, reverse });
  }
  console.log('HOLLOW SUNS ' + JSON.stringify(results));
});

test('Singing Spires and Serpent Altars stand beside intact native approaches on two seeds', () => {
  const Host = createRestoredDesertResearchWorld(P.FourRegionWorld, V.terrainHeight), results = [];
  for (const [seed, x, z, family, count, footings] of [
    [42, 713, -241, 'singing-spires', 81, 14], [42, 714, -241, 'serpent-altars', 62, 21],
    [10301, 632, -196, 'singing-spires', 77, 14], [10301, 642, -202, 'serpent-altars', 63, 21]
  ]) {
    const terrain = new Host(seed, P.fourRegionProfile(seed, P.M8_MOUNTAIN_GENERATOR));
    const site = { x, z, axis: 'z', family }, plan = surveyDesertCelestialForm(terrain, site);
    assert.equal(plan?.cells.length, count);
    assert.equal(plan.footings.length, footings);
    const world = openDesertCelestialFormWitness(terrain, plan), owners = new Set();
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(terrain.get(a, y, b), V.BLOCK.AIR);
      assert.equal(world.get(a, y, b), id);
      owners.add([Math.floor(a / 16), Math.floor(b / 16)].join(','));
    }
    for (const [a, y, b] of plan.footings) {
      assert.equal(world.get(a, y, b), terrain.get(a, y, b));
      assert.notEqual(world.get(a, y + 1, b), V.BLOCK.AIR);
    }
    const [a, y, b] = plan.crest;
    assert.deepEqual(V.raycast(world, [a + .5, y + 3, b + .5], [0, -1, 0], 5)?.hit, plan.crest);
    assert.equal(surveyDesertCelestialForm(terrain, { ...site, reservedAt: (...point) =>
      point.every((value, index) => value === plan.crest[index]) }), null);
    const forward = traverse(world, plan.route), reverse = traverse(world, [...plan.route].reverse());
    for (const key of owners) {
      const coordinates = key.split(',').map(Number);
      assert.notDeepEqual(V.meshChunk(world, ...coordinates), V.meshChunk(terrain, ...coordinates));
    }
    assert.equal(terrain.edits.size, 0);
    results.push({ seed, family, origin: plan.origin, crest: plan.crest, cells: count, footings,
      owners: owners.size, forward, reverse });
  }
  console.log('DESERT CELESTIAL FORMS ' + JSON.stringify(results));
});
