import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { worldGeneratorForFrontierSpillway } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { waterImmersion } from '../../src/physics.mjs';
import { collides, raycast } from '../../src/voxel.mjs';

const [output, seedText] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh installed fixture path');
const alternateSeed = seedText === undefined ? null : Number(seedText);
assert.ok(alternateSeed === null || /^-?\d+$/.test(seedText) && alternateSeed === (alternateSeed | 0),
  'Pass a signed 32-bit world seed');
const originals = new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-12/v898-frontier-original-spillway-routes.json', import.meta.url);
const fixtures = JSON.parse(await readFile(originals, 'utf8'));
const results = [];
for (const original of fixtures) {
  const { qualification, layout, originalSourceVersion } = original;
  const seed = alternateSeed ?? original.seed;
  const generator = worldGeneratorForFrontierSpillway(qualification);
  assert.ok(generator);
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const world = new Pack2LiveWorld(base);
  assert.equal(base.upperSourceProfile.sourceVersion, originalSourceVersion);
  assert.equal(base.celestialFrontierArchipelago.id, layout);
  const save = JSON.stringify(world.save());
  const { approach, islands } = base.celestialFrontierArchipelago;
  const [anchorId, anchorX, anchorFeet, anchorZ] = original.axisNodes[0];
  const anchor = islands.find(island => island.id === anchorId);
  assert.ok(anchor, 'The original entrance island must be present');
  const offset = [anchor.x-anchorX, anchor.floor+1-anchorFeet, anchor.z-anchorZ];
  if (seed === original.seed) assert.deepEqual(offset, [0,0,0]);
  const project = point => point.map((coordinate, axis) => coordinate+offset[axis]);
  const sightline = ({ hit, point, ...rest }) => ({ hit:project(hit), point:project(point), ...rest });
  const { bed, feed, drop, receiver, ...identity } = original.course;
  const course = { ...identity, bed:project(bed), feed:project(feed), drop:drop.map(project),
    receiver:receiver ? project(receiver) : null };
  assert.deepEqual(base.celestialFrontierSpillway, course);
  const axisNodes = original.axisNodes.map(([id,...point]) => [id,...project(point)]);
  const route = original.route.map(project);
  const visibleFall = original.visibleFall.map(sightline);
  const view = sightline(original.view);

  const isDry = ([x, feet, z]) => !collides(world, x + .5, feet, z + .5) &&
    collides(world, x + .5, feet - .002, z + .5) && waterImmersion(world, { x: x + .5, feet, z: z + .5 }) === 0;
  const verify = points => {
    assert.ok(points.every(isDry));
    const poses = points.map(([x, feet, z]) => ({ x, feet, z }));
    const forward = traverseRetainedDescent(world, poses);
    const reverse = traverseRetainedDescent(world, poses.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
    return { forward, reverse };
  };

  for (const [id, x, feet, z] of axisNodes) {
    const original = islands.find(island => island.id === id);
    assert.deepEqual([original.x, original.floor + 1, original.z], [x, feet, z]);
  }
  const axis = [axisNodes[0].slice(1)];
  for (const [, targetX, targetFeet, targetZ] of axisNodes.slice(1)) {
    const [fromX, , fromZ] = axis.at(-1);
    assert.ok(fromX === targetX || fromZ === targetZ);
    const dx = Math.sign(targetX - fromX), dz = Math.sign(targetZ - fromZ);
    const length = Math.abs(targetX - fromX) + Math.abs(targetZ - fromZ);
    for (let step = 1; step <= length; step++) {
      const [, prior] = axis.at(-1);
      const x = fromX + dx * step, z = fromZ + dz * step;
      const stance = [prior, prior + 1, prior - 1].map(feet => [x, feet, z]).find(isDry);
      assert.ok(stance, 'Original bridge lost its dry support at ' + [x, z].join(','));
      axis.push(stance);
    }
    assert.deepEqual(axis.at(-1), [targetX, targetFeet, targetZ]);
  }
  assert.deepEqual(axis.at(-1), route[0]);
  const crossing = verify(axis), local = verify(route);
  const [viewX, feet, viewZ] = route.at(-1);
  const eye = [viewX + .5, feet + 1.55, viewZ + .5];
  const observed = visibleFall.map(({ hit, point }) => {
    const direction = point.map((coordinate, index) => coordinate - eye[index]);
    const witness = raycast(world, eye, direction, Math.hypot(...direction) + .1, { includeNaturalPack2Water: true });
    assert.deepEqual(witness?.hit, hit);
    assert.equal(world.getPack2State(...hit).falling, true);
    return { hit, point, distance: witness.distance };
  });
  assert.deepEqual(observed.map(row => row.hit), course.drop);
  assert.equal(JSON.stringify(world.save()), save);
  assert.deepEqual(world.pack2Snapshot().cells, []);
  results.push({ qualification, seed, generator, course, approach, islands: axisNodes.map(([id]) => id), route,
    view, visibleFall: observed, crossing, local, saveUnchanged: true,
    ...(seed===original.seed ? {} : { originalSeed:original.seed, offset }) });
}
await writeFile(output, JSON.stringify(results, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(results.map(({ qualification, course, crossing, local }) =>
  ({ qualification, fallingCells: course.drop.length, crossing, local }))));
