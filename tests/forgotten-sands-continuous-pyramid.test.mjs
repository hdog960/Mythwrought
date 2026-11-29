import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { prepareP0ContinuousPyramid } from '../src/manual-biomes/forgotten-sands-continuous-pyramid.mjs';
import { createP0FastVista } from '../src/manual-biomes/forgotten-sands-fast-vista.mjs';

const root = process.env.UNIFIED_GAME_SOURCE;
assert.ok(root, 'Set UNIFIED_GAME_SOURCE to the pinned Physics release');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  'e237994d21538461584ce29cffd3ba770f8c71a4');
const [P, V, F, H, { VEILREACH_GENERATOR: generator }] = await Promise.all([
  'manual-biomes/profile-world.mjs', 'voxel.mjs', 'physics.mjs', 'world-height.mjs', 'environment-ground.mjs'
].map(file => import(pathToFileURL(resolve(root, 'src', file)).href)));
const sandstone = 261;

test('the released 111-block site has a continuous shell, rooted piers and a two-way natural walk', () => {
  const { site, world, cells, supports, floor, maxY, movement, retained, baseProfile } =
    prepareP0ContinuousPyramid({ P, V, F, H, generator, reserved: () => false });
  const baseline = new P.FourRegionWorld(site.seed, baseProfile), originalSave = JSON.stringify(baseline.save());
  const unique = new Map(cells.map(([x, y, z, id]) => [V.worldKey(x, y, z), id]));
  assert.equal(unique.size, cells.length);
  assert.equal(maxY, 109);
  assert.ok(movement.forward >= 800 && movement.reverse >= 800);
  assert.deepEqual({ ...retained }, { 'legacy-landmark-or-carve': 340, 'unverified-terrain-plan': 466 });
  let slabs = 0, inheritedCells = 0;
  for (let x = site.minX; x <= site.maxX; x++) for (let z = site.minZ; z <= site.maxZ; z++) {
    assert.equal(world.get(x, floor, z), sandstone);
    slabs++;
    for (let y = 0; y < floor; y++) if (!unique.has(V.worldKey(x, y, z))) {
      assert.equal(world.get(x, y, z), baseline.get(x, y, z));
      inheritedCells++;
    }
  }
  assert.equal(slabs, 111 * 111);
  assert.ok(supports.length >= 500);
  for (const [x, y, z] of supports) {
    assert.equal(world.get(x, y, z), baseline.get(x, y, z));
    assert.notEqual(world.get(x, y, z), V.BLOCK.AIR);
    for (let level = y + 1; level <= floor; level++) assert.equal(world.get(x, level, z), sandstone);
  }
  assert.equal(world.get(site.x, floor + 1, site.z), V.BLOCK.AIR);
  assert.equal(world.get(site.x, floor + 8, site.z), 262);
  assert.equal(world.get(site.x - 6, floor + 3, site.z), V.BLOCK.AIR);
  assert.equal(world.get(site.x - 6, floor + 4, site.z), sandstone);

  const above = new Set(cells.filter(([, y]) => y >= floor).map(([x, y, z]) => V.worldKey(x, y, z)));
  const stack = [[site.x, floor, site.z]], neighbors = [[1,0,0], [-1,0,0], [0,1,0], [0,-1,0], [0,0,1], [0,0,-1]];
  above.delete(V.worldKey(...stack[0]));
  while (stack.length) {
    const point = stack.pop();
    for (const delta of neighbors) {
      const next = point.map((value, axis) => value + delta[axis]);
      if (above.delete(V.worldKey(...next))) stack.push(next);
    }
  }
  assert.equal(above.size, 0, 'Every upper cell must join the continuous plinth');
  const distance = createP0FastVista(baseline, world, [{ ...site, maxY }], { eye: [site.x - 95.5, 8.55, site.z + .5],
    snapshotCurrent: () => baseline.edits.size === 0, ground: false, monumentMaterial: sandstone,
    baseCells: cells.filter(([, y]) => y < floor) });
  assert.equal(distance.stats.groundFaces, 0);
  assert.equal(distance.stats.monumentFaces - distance.stats.foundationFaces, 36496);
  assert.ok(distance.stats.foundationFaces > 1000);
  const rectangles = distance.copyVertices();
  assert.ok(rectangles.some((value, index) => index % 9 === 1 && value === maxY + 1 && rectangles[index - 1] === 2));
  assert.equal(JSON.stringify(baseline.save()), originalSave);
  assert.throws(() => world.save(), /read-only/);
  console.log('P0 CONTINUOUS ' + JSON.stringify({ site, cells: cells.length, slabs, inheritedCells, supports: supports.length,
    maxY, movement, distance: distance.stats.records, sha256: createHash('sha256').update(JSON.stringify(cells)).digest('hex') }));
});
