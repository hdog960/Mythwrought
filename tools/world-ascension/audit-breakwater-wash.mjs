import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { waterImmersion } from '../../src/physics.mjs';
import { collides, raycast } from '../../src/voxel.mjs';

const output = process.argv[2];
assert.ok(output, 'Pass a fresh native Breakwater Wash report path');
const seed = 27206;
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const world = new Pack2LiveWorld(base);
const { islands, approach } = base.celestialFrontierArchipelago;
const [entrance, pillars, breakwater] = islands;
const course = base.celestialFrontierSpillway;
const originalSave = JSON.stringify(world.save());

function isDry([x, feet, z]) {
  return !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5) &&
    waterImmersion(world, { x: x + .5, feet, z: z + .5 }) === 0;
}
function verify(points) {
  assert.ok(points.every(isDry));
  const poses = points.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(world, poses);
  const reverse = traverseRetainedDescent(world, poses.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { forward, reverse };
}

assert.deepEqual([entrance.id, pillars.id, breakwater.id], ['lattice-entrance', 'lattice-pillars', 'lattice-breakwater']);
assert.ok(islands.slice(0, 3).every(island => island.z === entrance.z));
const axis = [[entrance.x, entrance.floor + 1, entrance.z]];
for (let x = entrance.x + 1; x <= breakwater.x; x++) {
  const [, prior, z] = axis.at(-1);
  const stance = [[x, prior, z], [x, prior + 1, z], [x, prior - 1, z]].find(isDry);
  assert.ok(stance, 'Original bridge column lost its dry walking surface at ' + x);
  axis.push(stance);
}
const route = Array.from({ length: 22 }, (_, offset) => [breakwater.x + offset, breakwater.floor + 1, breakwater.z]);
assert.deepEqual(axis.at(-1), route[0]);
const crossing = verify(axis);
const local = verify(route);
const [x, feet, z] = route.at(-1);
const eye = [x + .5, feet + 1.55, z + .5];
const visibleTargets = [[615.72, 170.62, 505.77], [615.72, 169.62, 505.77],
  [615.72, 168.62, 505.77], [615.5, 168.86, 505.5]];
const span = visibleTargets.map((point, index) => {
  const cell = course.drop[index];
  const direction = point.map((value, index) => value - eye[index]);
  const sight = raycast(world, eye, direction, Math.hypot(...direction) + .03, { includeNaturalPack2Water: true });
  assert.deepEqual(sight?.hit, cell);
  assert.equal(world.getPack2State(...sight.hit).falling, true);
  return { point, hit: sight.hit, distance: sight.distance };
});
assert.equal(JSON.stringify(world.save()), originalSave);
assert.deepEqual(world.pack2Snapshot().cells, []);

const result = { seed, generator, course, approach, axis, crossing, route, local,
  view: span[2], visibleFall: span, saveUnchanged: true };
await writeFile(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ seed, generator, crossing, local, view: result.view }));
