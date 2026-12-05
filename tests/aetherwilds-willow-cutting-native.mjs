import assert from 'node:assert/strict';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { observeAetherwildsHarvest } from '../src/world-ascension/aetherwilds-local-harvest.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { SKY_DAY_MS } from '../src/world-clock.mjs';

const seed = 19, terrain = createAetherwildsArrival(seed);
const cell = [-1932, 43, -1914], plant = 'aw:silver-willow-leaves', item = 'silver-willow-cutting';
const pose = { x: -1932.5, feet: 39.01, z: -1916.5, onGround: true };
const eye = [pose.x, pose.feet + 1.55, pose.z];
const aim = cell.map((value, index) => value + .5 - eye[index]);
const observe = () => observeAetherwildsHarvest(terrain, pose, eye, aim, () => true);

assert.deepEqual(observe(), { cell, plant, item, cutting: true, revision: 0 });
const readyAt = 1000 + SKY_DAY_MS, record = { cell, plant, item, count: 1, readyAt };
assert.equal(terrain.applyWillowCutting(record, 1000, pose).length, 7);
assert.equal(terrain.world.get(...cell), BLOCK.AIR);
assert.deepEqual(terrain.refreshWillow(readyAt - 1, pose), []);
assert.equal(observe(), null);

const underLeaf = { x: cell[0] + .5, feet: cell[1] - .7, z: cell[2] + .5 };
assert.deepEqual(terrain.refreshWillow(readyAt, underLeaf), []);
assert.equal(terrain.world.get(...cell), BLOCK.AIR);
assert.equal(terrain.refreshWillow(readyAt, pose).length, 7);
assert.equal(terrain.material(terrain.getVisual(...cell)).id, plant);
assert.equal(observe().item, item);
assert.deepEqual(terrain.applyWillowCutting(record, readyAt, pose), []);

const reopened = createAetherwildsArrival(seed);
assert.equal(reopened.applyWillowCutting(record, readyAt, underLeaf).length, 7);
assert.equal(reopened.world.get(...cell), BLOCK.AIR);
assert.equal(reopened.refreshWillow(readyAt, pose).length, 7);
assert.equal(reopened.material(reopened.getVisual(...cell)).id, plant);

console.log(JSON.stringify({ seed, cell, item, growthMs: SKY_DAY_MS, deferredWhileOccupied: true }, null, 2));
