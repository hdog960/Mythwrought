import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { observeGroundedService } from '../../src/civilization/grounded-service-visit.mjs';
import { villageExtensionPlacementOutcome } from '../../src/civilization/placement-stage.mjs';
import { readSunshaleCourt, sunshaleAttendantCourse, sunshaleAttendantReference } from '../../src/civilization/sunshale-citizen.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { inspectSavedVillage } from './village-plot-replay.mjs';

const [stagePath, ...extra] = process.argv.slice(2);
assert.ok(stagePath && !extra.length, 'Pass the exact native seed-19 Sunshale temple stage');
const fixture = JSON.parse(await readFile(stagePath, 'utf8'));
const { site, seed, generator, digest } = JSON.parse(sunshaleAttendantReference);
const hash = value => createHash('sha256').update(value).digest('hex');
assert.equal(hash(fixture.record), digest);
const [{ blueprint, candidate: { plan } }] = fixture.builds;
assert.equal(blueprint.id, plan.canonicalId);
assert.equal(hash(JSON.stringify(blueprint)), plan.sourceVersion);
const orient = tradePlacementTransform(blueprint, plan);
const authoredCenter = name => {
  const { x, y, z } = blueprint.routeTargets.find(target => target.name === name);
  return orient([x + .5, y, z + .5], 0);
};
assert.deepEqual(sunshaleAttendantCourse[0], authoredCenter('East attendant chamber'));
assert.deepEqual(sunshaleAttendantCourse.at(-1), authoredCenter('Open five-lamp court'));
const eastOpening = blueprint.openings.find(opening => opening.type === 'internal-doorway' &&
  opening.x === 23 && opening.z === 21);
assert.ok(eastOpening);
const doorway = orient([eastOpening.x + .5, eastOpening.y, eastOpening.z + .5], 0);
assert.ok(sunshaleAttendantCourse.some(point => point.every((value, i) => value === doorway[i])));
const landmark = readSunshaleCourt({ outcome: villageExtensionPlacementOutcome(sunshaleAttendantReference, fixture.record) });
assert.deepEqual(landmark.point, authoredCenter('Open five-lamp court').map(Math.floor));

const result = inspectSavedVillage(fixture, world => {
  assert.equal(world.seed, seed);
  assert.equal(world.base.generationProfile.generator, generator);
  const poses = sunshaleAttendantCourse.map(([x, feet, z]) => ({ x: Math.floor(x), feet, z: Math.floor(z) }));
  const forward = traverseRetainedDescent(world, poses);
  const reverse = traverseRetainedDescent(world, poses.toReversed());
  assert.ok(forward.ok && reverse.ok);
  assert.equal(forward.reached, poses.length);
  assert.equal(reverse.reached, poses.length);
  const [x, feet, z] = sunshaleAttendantCourse.at(-1);
  let player = { x, feet, z, onGround: true };
  const visit = observeGroundedService({ getWorld: () => world, readPlayer: () => player, isCurrent: () => true,
    point: landmark.point, floor: BLOCK.WOOD, source: { id: landmark.id, label: landmark.label } });
  assert.deepEqual(visit.read().point, landmark.point);
  player = { ...player, x: x - 1 };
  assert.equal(visit.read(), null);
  return { forward, reverse, groundedCourtWitness: landmark };
});
console.log(JSON.stringify({ site, seed, generator, digest, canonicalId: blueprint.id,
  sourceVersion: plan.sourceVersion, origin: plan.origin, turns: plan.turns, doorway,
  course: sunshaleAttendantCourse, ...result, sourceSavePreserved: true }, null, 2));
