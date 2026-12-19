import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR as generator,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { createAetherwildsArrival } from '../../src/world-ascension/aetherwilds-arrival.mjs';
import { SURVEYED_AETHERWILDS_GATEWAY_SEED as seed } from '../../src/world-ascension/aetherwilds-gateway.mjs';
import { aetherwildsMiningFamily, observeAetherwildsHarvest } from '../../src/world-ascension/aetherwilds-local-harvest.mjs';

const [output] = process.argv.slice(2);
assert.ok(output, 'Provide a path for the native regional mining report');
const terrain = createAetherwildsArrival(seed, { generator });
const sites = [
  { resource: 'elder-bark', cell: [776, 41, 1513], stance: [777, 42, 1513], approach: [778, 42, 1513] },
  { resource: 'prism-mineral', cell: [83, 37, 727], stance: [84, 36, 727], approach: [85, 36, 727] },
];
if (!process.argv.includes('--surface-only')) {
  const fixture = new URL('../../docs/developer-checkpoints/evidence/2026-12-12/v901-aetherwilds-original-cave-courses.json', import.meta.url);
  const caves = JSON.parse(await readFile(fixture, 'utf8'));
  assert.deepEqual([caves.seed, caves.generator, caves.terrainUnchanged], [seed, generator, true]);
  for (const { family, site } of caves.results) {
    const { cell, stance, course, ramp } = site;
    assert.deepEqual(course[0], [ramp.start - 1, ramp.from + 1, ramp.z]);
    assert.deepEqual(course.at(-1), stance);
    assert.ok(terrain.nearCaveMouth({ x: course[0][0] + .5, feet: course[0][1], z: course[0][2] + .5, onGround: true }));
    assert.ok(cell[0] < ramp.start - 2 || cell[0] > ramp.end + 5 || Math.abs(cell[2] - ramp.z) > 4);
    // The neighboring sandstone lip occludes the center of the Sun Stone
    // from the back half of the same grounded stance. Aim above that lip.
    const aim = family.id === 'sun-stone' ? [site.aim[0], cell[1] + .65, site.aim[2]] : site.aim;
    sites.push({ resource: family.id, cell, stance, aim, approach: course[0], route: course, ramp, expected: site.intact });
  }
}
const position = ([x, feet, z]) => ({ x, feet, z });
const witnesses = [];
for (const { resource, cell, stance, approach, route, ramp, expected, aim = cell.map(value => value + .5) } of sites) {
  const family = aetherwildsMiningFamily(seed, cell, generator);
  assert.equal(family?.id, resource);
  assert.equal(terrain.isNaturalDeposit(...cell, family.material), true);
  assert.equal(aetherwildsMiningFamily(seed, cell, WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR), undefined);
  const course = (route ?? [approach, stance]).map(position);
  const forward = traverseRetainedDescent(terrain.world, course);
  const reverse = traverseRetainedDescent(terrain.world, course.toReversed());
  assert.ok(forward.ok && reverse.ok);
  if (expected) assert.deepEqual({ forward, reverse }, expected);
  const pose = { ...course.at(-1), onGround: true };
  pose.x += .5;
  pose.z += .5;
  const eye = [pose.x, pose.feet + 1.55, pose.z];
  const ray = aim.map((value, axis) => value - eye[axis]), reach = Math.hypot(...ray);
  const direction = ray.map(value => value / reach);
  const read = (player = pose, resident = () => true) => observeAetherwildsHarvest(terrain, player, eye, direction, resident);
  const observed = read();
  assert.deepEqual(observed, { cell, material: family.material, resource, item: family.item, revision: terrain.harvestRevision() });
  assert.equal(read({ ...pose, onGround: false }), null);
  assert.equal(read(pose, (...point) => point.join() !== cell.join()), null);
  const { revision, ...deposit } = observed;
  terrain.applyHarvest([], [deposit]);
  assert.equal(terrain.getVisual(...cell), BLOCK.AIR);
  assert.equal(read(), null);
  const returned = traverseRetainedDescent(terrain.world, course.toReversed());
  assert.ok(returned.ok);
  witnesses.push({ ...deposit, biome: family.biome, stance, approach, aim, reach, forward, reverse, returned,
    ...(route ? { route, ramp } : {}), unloadedRefused: true, airborneRefused: true, depletedRefused: true });
}
await writeFile(output, JSON.stringify({ seed, generator, witnesses }, null, 2) + '\n');
console.log('Verified ' + witnesses.length + ' original Aetherwilds deposits, stock approaches and native depletion');
