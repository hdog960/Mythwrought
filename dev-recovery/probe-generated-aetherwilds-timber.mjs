import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { GENERATED_AETHERWILDS_GATEWAY_SEED } from '../src/world-ascension/aetherwilds-gateway.mjs';
import { aetherwildsMiningFamily, observeAetherwildsHarvest } from '../src/world-ascension/aetherwilds-local-harvest.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../src/voxel.mjs';

const course = JSON.parse(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-11/v477-generated-verdant-timber-route.json', import.meta.url)));
const { seed, target, route, aim } = course;
assert.equal(seed, GENERATED_AETHERWILDS_GATEWAY_SEED);
const terrain = createAetherwildsArrival(seed);
const { world } = terrain;
const { x, feet, z } = route.at(-1);
assert.deepEqual([x, feet, z], course.pose);
const actor = { x: x + .5, feet, z: z + .5, onGround: true };
const eye = [actor.x, actor.feet + 1.55, actor.z];
const offset = aim.map((coord, axis) => coord - eye[axis]);
const facing = offset.map(coord => coord / Math.hypot(...offset));
const before = observeAetherwildsHarvest(terrain, actor, eye, facing, () => true);
const expected = { cell: target, material: 'aw:dreamwood-trunk', resource: 'verdant-timber', item: 'dreamwood-log' };
assert.deepEqual(before, { ...expected, revision: 0 });
assert.ok(terrain.isNaturalDeposit(...target, expected.material));
assert.equal(aetherwildsMiningFamily(19, target), undefined);
assert.equal(aetherwildsMiningFamily(seed, [296, 22, -520]), undefined);
const signed = createAetherwildsArrival(19);
assert.ok(signed.isNaturalDeposit(-1896, 36, -1992, expected.material));
const outward = traverseRetainedDescent(world, route);
assert.equal(outward.ok, true, JSON.stringify(outward));
assert.ok(route.every(({ x, feet, z }) => [x, feet - 1, z].join(',') !== target.join(',')));

const base = world.get(296, 22, -520), upper = world.get(296, 24, -520);
assert.notEqual(base, BLOCK.AIR);
assert.notEqual(upper, BLOCK.AIR);
assert.ok(terrain.applyHarvest([], [expected]).solid.length > 0);
assert.equal(world.get(...target), BLOCK.AIR);
assert.equal(world.get(296, 22, -520), base);
assert.equal(world.get(296, 24, -520), upper);
assert.equal(observeAetherwildsHarvest(terrain, actor, eye, facing, () => true), null);
const inward = traverseRetainedDescent(world, route.toReversed());
assert.equal(inward.ok, true, JSON.stringify(inward));
console.log(JSON.stringify({ seed, originalDeposit: expected, outward, inward, untouchedTrunkNeighbors: true,
  exactSignedDeposit: true, noSecondMiningTarget: true }, null, 2));
