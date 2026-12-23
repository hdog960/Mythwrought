import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const [output] = process.argv.slice(2);
assert.ok(output, 'Pass an output path for the cavern cohort report');
const load = path => import(new URL('../' + path, import.meta.url));
const [
  { frontierCaverns, worldGeneratorForFrontierCavern, frontierCavernName }, { observeMountedFrontierCavern },
  { FourRegionWorld, fourRegionProfile }, { Pack2LiveWorld }, { collides, worldKey },
  { traverseRetainedDescent },
] = await Promise.all([
  load('src/veilreach-expansion/frontier-cavern-catalog.mjs'), load('src/veilreach-expansion/frontier-caverns.mjs'),
  load('src/manual-biomes/profile-world.mjs'), load('src/pack2-world.mjs'), load('src/voxel.mjs'),
  load('src/living-underworld/retained-switchback-descent-route.mjs'),
]);
const seed = 27206;
const pose = ([x, feet, z]) => ({ x: x + .5, feet, z: z + .5, onGround: true });
const run = (world, course) => traverseRetainedDescent(world, course.map(([x, feet, z]) => ({ x, feet, z })));
const same = (a, b) => a.every((n, i) => n === b[i]);
function joinUnits(world, from, to) {
  const [x, , z] = from, [endX, , endZ] = to;
  assert.ok(x === endX || z === endZ);
  const dx = Math.sign(endX - x), dz = Math.sign(endZ - z), count = Math.abs(endX - x) + Math.abs(endZ - z);
  const course = [from];
  for (let i = 1; i <= count; i++) {
    const px = x + i * dx, pz = z + i * dz, prior = course.at(-1)[1];
    const feet = [prior, prior - 1, prior + 1].find(y =>
      !collides(world, px + .5, y, pz + .5) && collides(world, px + .5, y - .025, pz + .5));
    assert.notEqual(feet, undefined, JSON.stringify({ from, to, px, pz, prior }));
    course.push([px, feet, pz]);
  }
  assert.ok(same(course.at(-1), to), JSON.stringify({ from, to, endpoint: course.at(-1) }));
  return course;
}
const accepted = [], refused = [];
for (const { id, layout } of frontierCaverns) {
  const generator = worldGeneratorForFrontierCavern(id);
  try {
    const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
    const world = new Pack2LiveWorld(base), { landmark, approaches, walk, cuts } = base.celestialFrontierCavern;
    assert.equal(landmark.id, id);
    const surveyPose = pose(landmark.point);
    assert.deepEqual(observeMountedFrontierCavern(world, surveyPose, () => true), { id, point: landmark.point });
    assert.equal(observeMountedFrontierCavern(world, { ...surveyPose, onGround: false }, () => true), null);
    assert.equal(observeMountedFrontierCavern(world, surveyPose, () => false), null);
    const [x, y, z] = landmark.point, floorKey = worldKey(x, y - 1, z);
    world.edits.set(floorKey, world.get(x, y - 1, z));
    assert.equal(observeMountedFrontierCavern(world, surveyPose, () => true), null);
    world.edits.delete(floorKey);
    const outline = [];
    for (const steps of [walk, walk.toReversed()]) {
      for (const start of approaches) {
        if ((start[0] !== steps[0][0] && start[2] !== steps[0][2]) || Math.hypot(start[0] - steps[0][0], start[2] - steps[0][2]) > 12) continue;
        try {
          const points = steps.slice(0, steps.findIndex(at => same(at, landmark.point)) + 1);
          const course = joinUnits(world, start, points[0]);
          for (let i = 1; i < points.length; i++) course.push(...joinUnits(world, points[i - 1], points[i]).slice(1));
          const forward = run(world, course), reverse = run(world, course.toReversed());
          if (forward.ok && reverse.ok) outline.push({ start, course, forward, reverse });
        } catch { /* The second original mouth is an independent route. */ }
      }
    }
    assert.ok(outline.length, id + ' has no completed source walkthrough');
    const { sourceVersion } = base.upperSourceProfile;
    accepted.push({ id, label: frontierCavernName(id), seed, layout, generator, sourceVersion, landmark,
      caveCutCount: cuts.length, cutSha256: createHash('sha256').update(JSON.stringify(cuts)).digest('hex'),
      routes: outline, airborneAndNonresidentRefused: true, editedFloorRefused: true });
    console.log(JSON.stringify({ id, length: outline[0].course.length, cuts: cuts.length }));
  } catch (error) {
    refused.push({ id, layout, generator, reason: error.message });
    console.log(JSON.stringify(refused.at(-1)));
  }
}
await writeFile(output, JSON.stringify({ seed, originalCaverns: frontierCaverns.length, accepted, refused }, null, 2) + '\n');
assert.deepEqual(refused, []);
