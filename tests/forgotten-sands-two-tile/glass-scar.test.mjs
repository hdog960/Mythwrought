import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { openDesertGlassScarWitness, prepareDesertGlassScarFlames, surveyDesertGlassScar }
  from '../../src/manual-biomes/forgotten-sands-glass-scar.mjs';
import { createRestoredDesertResearchWorld } from '../../src/manual-biomes/forgotten-sands-restored-ground.mjs';
import { P0_TILE_BASE } from '../../src/manual-biomes/forgotten-sands-tile-world.mjs';

const root = process.env.P0_CURRENT_SOURCE;
assert.ok(root, 'P0_CURRENT_SOURCE must point to the pinned game source checkout');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), P0_TILE_BASE);
const load = path => import(pathToFileURL(resolve(root, path)).href);
const [P, V, { stepPlayer }] = await Promise.all(['src/manual-biomes/profile-world.mjs', 'src/voxel.mjs', 'src/physics.mjs'].map(load));

function cross(source, world, x, z, xAxis) {
  const [dx, dz] = xAxis ? [1, 0] : [0, 1];
  const startX = x - dx * 6, startZ = z - dz * 6;
  const feet = Math.max(...source._columnPlan(startX, startZ).keys()) + 1;
  const end = [(x + dx * 6) + .5, (z + dz * 6) + .5];
  if (!Number.isFinite(feet) || V.collides(world, startX + .5, feet + .01, startZ + .5) ||
      !V.collides(world, startX + .5, feet - .02, startZ + .5)) return 0;
  const p = { x: startX + .5, feet, z: startZ + .5, yaw: xAxis ? Math.PI / 2 : 0,
    vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
  let frames = 0;
  while (Math.hypot(end[0] - p.x, end[1] - p.z) > .15 && frames < 250) {
    const result = stepPlayer(world, p, { forward: 1 }, 1 / 60);
    if (result.hitWall || V.collides(world, p.x, p.feet, p.z)) return 0;
    frames++;
  }
  for (let i = 0; i < 20; i++) stepPlayer(world, p, {}, 1 / 60);
  return p.onGround && frames < 250 ? frames : 0;
}

test('existing obsidian geometry follows the dry scar and preserves traversable ground', () => {
  const Host = createRestoredDesertResearchWorld(P.FourRegionWorld, V.terrainHeight), results = [];
  for (const [seed, axis] of [[42, 'x'], [10301, 'z']]) {
    const source = new Host(seed, P.fourRegionProfile(seed, P.M8_MOUNTAIN_GENERATOR));
    const site = { x: 510, z: -75, axis }, scar = surveyDesertGlassScar(source, site);
    assert.equal(scar?.cells.length, 227);
    assert.equal(scar.core.length, 41);
    const world = openDesertGlassScarWitness(source, scar), owners = new Set();
    for (const [x, y, z, id] of scar.cells) {
      assert.ok(id === 362 || id === 263);
      assert.notEqual(source.get(x, y, z), id);
      assert.equal(world.get(x, y, z), id);
      assert.equal(world.get(x, y - 1, z), source.get(x, y - 1, z));
      owners.add([Math.floor(x / 16), Math.floor(z / 16)].join(','));
    }
    const target = scar.core[20], [x, y, z] = target;
    assert.deepEqual(V.raycast(world, [x + .5, y + 4, z + .5], [0, -1, 0], 6)?.hit, target);
    const guarded = surveyDesertGlassScar(source, { ...site, reservedAt: (...cell) => cell.every((value, i) => value === target[i]) });
    assert.equal(guarded.cells.length, scar.cells.length - 1);
    assert.equal(openDesertGlassScarWitness(source, guarded).get(...target), source.get(...target));
    let crossing;
    for (const [a, , b] of scar.core.slice(8, -8)) {
      const frames = cross(source, world, a, b, axis === 'z');
      if (frames > 0) { crossing = { x: a, z: b, frames }; break; }
    }
    assert.ok(crossing, 'No traversable cross-section through the qualified Glass Scar');
    for (const key of owners) {
      const chunk = key.split(',').map(Number);
      assert.notDeepEqual(V.meshChunk(world, ...chunk), V.meshChunk(source, ...chunk));
    }
    assert.deepEqual(V.meshChunk(world, 0, 0), V.meshChunk(source, 0, 0));
    assert.equal(source.edits.size, 0);
    assert.throws(() => world.save(), /separate world profile/);
    results.push({ seed, axis, core: scar.core.length, cells: scar.cells.length, owners: owners.size, target, crossing });
  }
  console.log('FORGOTTEN SANDS GLASS SCAR ' + JSON.stringify(results));
});

test('Glass Scar flames have a fixed budget and disappear without their native support', () => {
  const Host = createRestoredDesertResearchWorld(P.FourRegionWorld, V.terrainHeight), results = [];
  for (const [seed, axis] of [[42, 'x'], [10301, 'z']]) {
    const source = new Host(seed, P.fourRegionProfile(seed, P.M8_MOUNTAIN_GENERATOR));
    const scar = surveyDesertGlassScar(source, { x: 510, z: -75, axis });
    const world = openDesertGlassScarWitness(source, scar);
    const effects = prepareDesertGlassScarFlames(world, scar), { anchors, sample } = effects;
    assert.equal(anchors.length, 3);
    assert.deepEqual(prepareDesertGlassScarFlames(world, scar).anchors, anchors);
    const viewer = anchors[1], seconds = 8.5, state = { seed, seconds, viewer };
    assert.ok(anchors.every(([x, y, z]) => world.get(x, y - 1, z) === 362 && world.get(x, y, z) === V.BLOCK.AIR));
    for (const anchor of anchors) assert.ok(!scar.core.some(([x, , z]) => x === anchor[0] && z === anchor[2]));
    const first = sample(state);
    assert.equal(first.instances, 6);
    assert.ok(first.vertices.length > 0 && first.vertices.length <= 540 * 9);
    assert.deepEqual(sample(state), first);
    assert.notDeepEqual(sample({ ...state, seconds: seconds + .5 }).vertices, first.vertices);
    assert.equal(sample({ ...state, viewer: [0, 17, 0] }).vertices.length, 0);
    const [x, y, z] = anchors[0], [a, b, c] = anchors[2];
    assert.ok(source.set(x, y - 1, z, V.BLOCK.AIR));
    assert.ok(source.set(a, b, c, V.BLOCK.WOOD));
    assert.equal(sample(state).instances, 2);
    assert.equal(source.edits.size, 2);
    assert.ok(source.set(x, y - 1, z, source.naturalAndLandmarkBlock(x, y - 1, z)));
    assert.ok(source.set(a, b, c, V.BLOCK.AIR));
    assert.deepEqual(sample(state), first);
    assert.equal(source.edits.size, 0);
    results.push({ seed, anchors, instances: first.instances, vertices: first.vertices.length / 9 });
  }
  console.log('FORGOTTEN SANDS FLAMING WASTES ' + JSON.stringify(results));
});
