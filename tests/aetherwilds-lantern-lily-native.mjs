import assert from 'node:assert/strict';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { observeAetherwildsHarvest } from '../src/world-ascension/aetherwilds-local-harvest.mjs';
import { BLOCK, collides } from '../src/voxel.mjs';

const seed = 19, terrain = createAetherwildsArrival(seed);
const cell = [-1865, 41, -2041], stem = [-1864, 41, -2040];
const plant = 'aw:lantern-lily-bloom', item = 'lantern-lily-pollen';
const materialAt = cell => terrain.material(terrain.getVisual(...cell));
const observe = (pose, facing, resident = () => true) => observeAetherwildsHarvest(terrain, pose,
  [pose.x, pose.feet + 1.55, pose.z], facing, resident);
assert.equal(materialAt(cell).id, plant);
assert.equal(materialAt(cell).solid, true);
assert.equal(materialAt(stem).id, 'aw:lantern-lily-stem');
assert.equal(terrain.isNaturalBloom(...stem), false);

const supportedByBloom = { x: -1864.5, feet: 44.001, z: -2040.5, onGround: true };
assert.equal(terrain.isNaturalBloom(-1865, 43, -2041), true);
assert.equal(collides(terrain.world, supportedByBloom.x, supportedByBloom.feet - .05, supportedByBloom.z), true);
assert.equal(observe(supportedByBloom, [0, -1, 0]), null);

const pose = { x: -1866.5, feet: 38.01, z: -2042.5, onGround: true };
const facing = [2, 1.94, 2];
assert.equal(observe(pose, facing, () => false), null);
assert.deepEqual(observe(pose, facing), { cell, plant, item, revision: 0 });
assert.throws(() => terrain.applyHarvest([{ cell: stem, plant, item }]), /original flora/);
assert.equal(terrain.harvestRevision(), 0);
const invalidated = terrain.applyHarvest([{ cell, plant, item }]);
assert.deepEqual(invalidated.foliage, []);
assert.equal(invalidated.solid.length, 7);
assert.equal(terrain.world.get(...cell), BLOCK.AIR);
assert.equal(materialAt(stem).id, 'aw:lantern-lily-stem');
assert.equal(observe(pose, facing), null);
assert.deepEqual(terrain.applyHarvest([{ cell, plant, item }]), { foliage: [], solid: [] });
assert.equal(terrain.harvestRevision(), 1);

console.log(JSON.stringify({ seed, cell, stem, item, supportPreserved: true, invalidated: invalidated.solid }, null, 2));
