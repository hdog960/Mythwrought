import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR, WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { observeMountedFrontierCavern } from '../src/veilreach-expansion/frontier-caverns.mjs';
import { BLOCK } from '../src/voxel.mjs';

test('Cloudwell Tube joins two original mouths and only reveals its resident chamber', () => {
  const evidence = JSON.parse(readFileSync(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v547-cloudwell-tube-native.json', import.meta.url)));
  const seed = evidence.seed;
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR));
  const world = new Pack2LiveWorld(base);
  const cave = base.celestialFrontierCavern;
  assert.deepEqual(cave.landmark, evidence.landmark);
  assert.equal(cave.cuts.length, 453);
  const route = evidence.route.map(([x, feet, z]) => ({ x, feet, z }));
  for (const positions of [route, route.toReversed()]) {
    const walked = traverseRetainedDescent(world, positions);
    assert.equal(walked.ok, true, JSON.stringify(walked));
    assert.equal(walked.reached, positions.length);
  }
  const [x, feet, z] = cave.landmark.point;
  const pose = { x: x + .5, feet, z: z + .5, onGround: true };
  const resident = () => true;
  assert.deepEqual(observeMountedFrontierCavern(world, pose, resident), { id: 'cloudwell-tube', point: [x, feet, z] });
  assert.equal(observeMountedFrontierCavern(world, pose, () => false), null);
  assert.equal(observeMountedFrontierCavern(world, { ...pose, onGround: false }, resident), null);
  assert.equal(base.set(x, cave.landmark.roof, z, BLOCK.AIR), true);
  assert.equal(observeMountedFrontierCavern(world, pose, resident), null);

  const older = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR));
  assert.equal(older.celestialFrontierCavern, undefined);
  assert.deepEqual(older.celestialFrontierArchipelago, base.celestialFrontierArchipelago);
  assert.notEqual(older.get(x, feet, z), BLOCK.AIR);
});
