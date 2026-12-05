import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { sunshaleAttendantCourse, sunshaleAttendantReference } from '../../src/civilization/sunshale-citizen.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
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

const result = inspectSavedVillage(fixture, world => {
  assert.equal(world.seed, seed);
  assert.equal(world.base.generationProfile.generator, generator);
  const poses = sunshaleAttendantCourse.map(([x, feet, z]) => ({ x: Math.floor(x), feet, z: Math.floor(z) }));
  const forward = traverseRetainedDescent(world, poses);
  const reverse = traverseRetainedDescent(world, poses.toReversed());
  assert.ok(forward.ok && reverse.ok);
  assert.equal(forward.reached, poses.length);
  assert.equal(reverse.reached, poses.length);
  return { forward, reverse };
});
console.log(JSON.stringify({ site, seed, generator, digest, canonicalId: blueprint.id,
  sourceVersion: plan.sourceVersion, origin: plan.origin, turns: plan.turns, doorway,
  course: sunshaleAttendantCourse, ...result, sourceSavePreserved: true }, null, 2));
