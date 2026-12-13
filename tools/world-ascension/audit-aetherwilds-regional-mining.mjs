import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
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
const position = ([x, feet, z]) => ({ x, feet, z });
const witnesses = [];
for (const { resource, cell, stance, approach } of sites) {
  const family = aetherwildsMiningFamily(seed, cell, generator);
  assert.equal(family?.id, resource);
  assert.equal(terrain.isNaturalDeposit(...cell, family.material), true);
  assert.equal(aetherwildsMiningFamily(seed, cell, WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR), undefined);
  const course = [approach, stance].map(position);
  const forward = traverseRetainedDescent(terrain.world, course);
  const reverse = traverseRetainedDescent(terrain.world, course.toReversed());
  assert.ok(forward.ok && reverse.ok);
  const aim = cell.map(value => value + .5), pose = { ...course[1], onGround: true };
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
    unloadedRefused: true, airborneRefused: true, depletedRefused: true });
}
await writeFile(output, JSON.stringify({ seed, generator, witnesses }, null, 2) + '\n');
console.log('Verified two original Aetherwilds deposits, stock approaches and native depletion');
