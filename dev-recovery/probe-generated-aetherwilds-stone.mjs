import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { GENERATED_AETHERWILDS_GATEWAY_SEED } from '../src/world-ascension/aetherwilds-gateway.mjs';
import { aetherwildsMiningFamily, observeAetherwildsHarvest } from '../src/world-ascension/aetherwilds-local-harvest.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { physicalRegionAt } from '../src/world-height.mjs';

const course = JSON.parse(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-11/v478-generated-verdant-stone-route.json', import.meta.url)));
const { seed, target, route, aim, cave, surfacePositions } = course;
assert.equal(seed, GENERATED_AETHERWILDS_GATEWAY_SEED);
const terrain = createAetherwildsArrival(seed), { world, arrival } = terrain;
assert.deepEqual(route[0], { x: Math.floor(arrival.x), feet: arrival.feet, z: Math.floor(arrival.z) });
assert.deepEqual(route[surfacePositions - 1], { x: cave.start - 1, feet: cave.from + 1, z: cave.z });
const { x, feet, z } = route.at(-1);
assert.deepEqual([x, feet, z], course.pose);
assert.ok(Math.abs(target[2] - cave.z) > 2);
const pose = { x: x + .5, feet, z: z + .5, onGround: true };
const eye = [pose.x, feet + 1.55, pose.z];
const delta = aim.map((value, axis) => value - eye[axis]);
const facing = delta.map(value => value / Math.hypot(...delta));
const expected = { cell: target, material: 'aw:verdant-stone', resource: 'verdant-stone', item: 'verdant-stone' };
const standingOwner = physicalRegionAt(x, feet, z).key;
const depositOwner = physicalRegionAt(...target).key;
assert.notEqual(standingOwner, depositOwner);
const rayOwners = new Set();
const prospective = observeAetherwildsHarvest(terrain, pose, eye, facing, (...cell) => {
  rayOwners.add(physicalRegionAt(...cell).key);
  return true;
});
assert.deepEqual(prospective, { ...expected, revision: 0 });
assert.deepEqual(rayOwners, new Set([standingOwner, depositOwner]));
const beforeAdmission = (...cell) => physicalRegionAt(...cell).key === standingOwner;
assert.equal(observeAetherwildsHarvest(terrain, pose, eye, facing, beforeAdmission), null);
assert.deepEqual(observeAetherwildsHarvest(terrain, pose, eye, facing,
  (...cell) => rayOwners.has(physicalRegionAt(...cell).key)), prospective);
assert.ok(terrain.isNaturalDeposit(...target, expected.material));
assert.equal(aetherwildsMiningFamily(19, target), undefined);
assert.equal(aetherwildsMiningFamily(seed, [177, -26, -226]), undefined);
assert.ok(createAetherwildsArrival(19).isNaturalDeposit(-1396, -51, -2264, expected.material));
const supports = route.map(({ x, feet, z }) => world.get(x, feet - 1, z));
const outward = traverseRetainedDescent(world, route);
assert.equal(outward.ok, true, JSON.stringify(outward));
assert.ok(terrain.applyHarvest([], [expected]).solid.length > 0);
assert.equal(world.get(...target), BLOCK.AIR);
assert.deepEqual(route.map(({ x, feet, z }) => world.get(x, feet - 1, z)), supports);
assert.equal(observeAetherwildsHarvest(terrain, pose, eye, facing, () => true), null);
const inward = traverseRetainedDescent(world, route.toReversed());
assert.equal(inward.ok, true, JSON.stringify(inward));
console.log(JSON.stringify({ seed, originalDeposit: expected, outward, inward, surfacePositions,
  originalRampPreserved: true, signedDepositRetained: true, noSecondMiningTarget: true,
  standingOwner, depositOwner, rayOwners: [...rayOwners] }, null, 2));
