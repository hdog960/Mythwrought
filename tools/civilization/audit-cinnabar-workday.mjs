import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readCinnabarMarket, readCinnabarTown, readCinnabarWorkday } from '../../src/civilization/cinnabar-citizen.mjs';
import { observeGroundedService } from '../../src/civilization/grounded-service-visit.mjs';
import { villageCohortPlacementOutcome, villagePlacementReceiptReference, villagePlacementStageScope }
  from '../../src/civilization/placement-stage.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, bundle, ...extra] = process.argv.slice(2);
assert.ok(builder && bundle && !extra.length, 'Pass the pinned Builder checkout and the original paved town bundle');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { placement, paved }, native, browser] = await Promise.all([
  openPinnedBuilderSources(builder), read(bundle), read(new URL('v299-paved-desert-town-native.json', evidence)),
  read(new URL('v299-paved-desert-town-browser.json', evidence)),
]);
assert.equal(hash(placement), browser.placementSha256);
assert.equal(hash(paved), native.materialized.paved.stageSha256);
const scope = villagePlacementStageScope(placement);
const reference = villagePlacementReceiptReference(scope, browser.placementSha256);
const outcome = villageCohortPlacementOutcome(reference, placement);
assert.deepEqual(JSON.parse(outcome).placements, browser.primaryPlacementIdentities.recordedPlacements);
const receipt = { request: { source: 'civ:placement', evidence: reference }, outcome };
const workday = readCinnabarWorkday(receipt);
assert.ok(workday);
const { plot, course, citizenId } = workday;
const { blueprint } = await inherited.inspectPlacementSource(plot.canonicalId, plot.sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), plot.sourceVersion);
const orient = tradePlacementTransform(blueprint, plot);
const authoredCenter = name => {
  const { x, y, z } = blueprint.routeTargets.find(target => target.name === name);
  return orient([x + .5, y, z + .5], 0);
};
assert.deepEqual(course[0], authoredCenter('Off-center arrival arcade'));
assert.deepEqual(course.at(-1), authoredCenter('Low red court'));
assert.equal(readCinnabarWorkday({ ...receipt, outcome: outcome.replace(plot.sourceVersion, '0'.repeat(64)) }), null);

const market = readCinnabarMarket(workday);
const town = readCinnabarTown(workday);
assert.deepEqual(town.point, authoredCenter('Off-center arrival arcade').map(Math.floor));
const singlePlot = { ...receipt, outcome: JSON.stringify({ reference, placements: [plot] }) };
assert.equal(readCinnabarTown(readCinnabarWorkday(singlePlot)), null);
const physical = await inspectSavedVillageStage(paved, world => {
  assert.equal(world.seed, scope.seed);
  assert.equal(world.base.generationProfile.generator, scope.generator);
  const poses = course.map(([x, feet, z]) => ({ x: Math.floor(x), feet, z: Math.floor(z) }));
  const forward = traverseRetainedDescent(world, poses);
  const reverse = traverseRetainedDescent(world, poses.toReversed());
  assert.ok(forward.ok && reverse.ok);
  assert.equal(forward.reached, poses.length);
  assert.equal(reverse.reached, poses.length);
  for (const [landmark, [x, feet, z]] of [[market, course.at(-1)], [town, course[0]]]) {
    let player = { x, feet, z, onGround: true };
    const visit = observeGroundedService({ getWorld: () => world, readPlayer: () => player, isCurrent: () => true,
      point: landmark.point, floor: landmark.floor, source: landmark });
    assert.deepEqual(visit.read()?.point, landmark.point);
    player = { ...player, x: x - 1 };
    assert.equal(visit.read(), null);
  }
  return { forward, reverse, groundedCourtWitness: market, groundedTownWitness: town };
});
console.log(JSON.stringify({ builderHead, scope, plot, citizenId, course, ...physical, changedVersionRefused: true }, null, 2));
