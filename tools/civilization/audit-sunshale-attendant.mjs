import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { observeGroundedService } from '../../src/civilization/grounded-service-visit.mjs';
import { villageCohortPlacementOutcome, villageExtensionPlacementOutcome, villagePlacementReceiptReference, villagePlacementStageScope }
  from '../../src/civilization/placement-stage.mjs';
import { readSunshaleCourt, readSunshaleWorkday, sunshaleAttendantReference } from '../../src/civilization/sunshale-citizen.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillage, inspectSavedVillageStage } from './village-plot-replay.mjs';

const [stagePath, mode, builder, ...extra] = process.argv.slice(2);
const surveyed = mode === '--surveyed';
assert.ok(stagePath && !extra.length && (surveyed ? builder : !mode && !builder),
  'Pass the exact seed-19 Sunshale temple stage or the surveyed desert bundle with --surveyed PINNED_BUILDER');
const fixture = JSON.parse(await readFile(stagePath, 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');
let reference = sunshaleAttendantReference, outcome, blueprint, plan;
if (surveyed) {
  const generated = fixture.layout === 'generated-desert-village';
  const evidenceDir = new URL('../../docs/developer-checkpoints/evidence/' + (generated ? '2026-12-11/' : '2026-12-04/'), import.meta.url);
  assert.ok(generated || fixture.layout === 'natural-oasis' || fixture.layout === 'natural-town-paved');
  const files = generated ? ['v462-generated-village-browser.json', 'v462-generated-village-cohort-native.json'] :
    fixture.layout === 'natural-town-paved' ? ['v299-paved-desert-town-browser.json', 'v299-paved-desert-town-native.json'] :
      ['v295-cohort-placement-identities-browser.json', 'v294-natural-oasis-village-native.json'];
  const [evidence, native] = await Promise.all(files.map(async file => JSON.parse(await readFile(new URL(file, evidenceDir), 'utf8'))));
  assert.equal(hash(fixture.placement), evidence.placementSha256);
  assert.equal(hash(fixture.paved), native.materialized.paved.stageSha256);
  reference = villagePlacementReceiptReference(villagePlacementStageScope(fixture.placement), evidence.placementSha256);
  outcome = villageCohortPlacementOutcome(reference, fixture.placement);
  const placements = JSON.parse(outcome).placements;
  assert.deepEqual(placements, evidence.primaryPlacementIdentities.recordedPlacements);
  plan = placements.find(plot => plot.canonicalId === 'r2:temple:desert:small:03');
  const { inherited } = await openPinnedBuilderSources(builder);
  ({ blueprint } = await inherited.inspectPlacementSource(plan.canonicalId, plan.sourceVersion));
} else {
  assert.equal(hash(fixture.record), JSON.parse(reference).digest);
  [{ blueprint, candidate: { plan } }] = fixture.builds;
  outcome = villageExtensionPlacementOutcome(reference, fixture.record);
}
const receipt = { request: { evidence: reference }, outcome };
const { site, seed, generator, digest } = JSON.parse(reference);
const { course, citizenId } = readSunshaleWorkday(receipt);
assert.equal(readSunshaleWorkday({ ...receipt, outcome: reference }), null);
assert.equal(blueprint.id, plan.canonicalId);
assert.equal(hash(JSON.stringify(blueprint)), plan.sourceVersion);
const orient = tradePlacementTransform(blueprint, plan);
const authoredCenter = name => {
  const { x, y, z } = blueprint.routeTargets.find(target => target.name === name);
  return orient([x + .5, y, z + .5], 0);
};
assert.deepEqual(course[0], authoredCenter('East attendant chamber'));
assert.deepEqual(course.at(-1), authoredCenter('Open five-lamp court'));
const eastOpening = blueprint.openings.find(opening => opening.type === 'internal-doorway' &&
  opening.x === 23 && opening.z === 21);
assert.ok(eastOpening);
const doorway = orient([eastOpening.x + .5, eastOpening.y, eastOpening.z + .5], 0);
assert.ok(course.some(point => point.every((value, i) => value === doorway[i])));
const landmark = readSunshaleCourt(receipt);
assert.deepEqual(landmark.point, authoredCenter('Open five-lamp court').map(Math.floor));

function inspect(world) {
  assert.equal(world.seed, seed);
  assert.equal(world.base.generationProfile.generator, generator);
  const poses = course.map(([x, feet, z]) => ({ x: Math.floor(x), feet, z: Math.floor(z) }));
  const forward = traverseRetainedDescent(world, poses);
  const reverse = traverseRetainedDescent(world, poses.toReversed());
  assert.ok(forward.ok && reverse.ok);
  assert.equal(forward.reached, poses.length);
  assert.equal(reverse.reached, poses.length);
  const [x, feet, z] = course.at(-1);
  let player = { x, feet, z, onGround: true };
  const visit = observeGroundedService({ getWorld: () => world, readPlayer: () => player, isCurrent: () => true,
    point: landmark.point, floor: BLOCK.WOOD, source: { id: landmark.id, label: landmark.label } });
  assert.deepEqual(visit.read().point, landmark.point);
  player = { ...player, x: x - 1 };
  assert.equal(visit.read(), null);
  return { forward, reverse, groundedCourtWitness: landmark };
}
const result = surveyed ? await inspectSavedVillageStage(fixture.paved, inspect) : inspectSavedVillage(fixture, inspect);
console.log(JSON.stringify({ site, seed, generator, digest, canonicalId: blueprint.id,
  sourceVersion: plan.sourceVersion, origin: plan.origin, turns: plan.turns, doorway,
  course, ...result, ...(surveyed ? { citizenId } : {}), sourceSavePreserved: true }, null, 2));
