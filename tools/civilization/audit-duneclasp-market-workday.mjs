import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readCinnabarMarket, readCinnabarTown, readCinnabarWorkday } from '../../src/civilization/cinnabar-citizen.mjs';
import { observeGroundedService } from '../../src/civilization/grounded-service-visit.mjs';
import { openVillagePlacementStage, villageExtensionPlacementOutcome, villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { collides } from '../../src/voxel.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [path, ...extra] = process.argv.slice(2);
assert.ok(path && !extra.length, 'Pass the exact Duneclasp trade district witness.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const { scope, record } = await read(path);
const proof = await read(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v321-duneclasp-trade-district-native.json', import.meta.url));
const sha = value => createHash('sha256').update(value).digest('hex');
const digest = sha(record);
assert.equal(digest, proof.replay.stage.sha256);
const { stage } = openVillagePlacementStage(record, scope);
assert.equal(sha(JSON.stringify(stage.staged)), proof.saveSha256);
const reference = villagePlacementReceiptReference(scope, digest, 'extension', stage.extension);
const outcome = villageExtensionPlacementOutcome(reference, record);
const receipt = { claim: scope.site + ':extension:' + stage.extension,
  request: { source: 'civ:extension', evidence: reference }, outcome };
const workday = readCinnabarWorkday(receipt);
assert.ok(workday);
assert.equal(workday.placementCount, 8);
assert.equal(readCinnabarTown(workday), null);
assert.deepEqual(workday.plot.origin, proof.surveys.find(({ id }) => id === workday.plot.canonicalId).origin);
for (const refused of [
  { ...receipt, claim: scope.site + ':extension:unrelated' },
  { ...receipt, outcome: outcome.replace(workday.plot.sourceVersion, '0'.repeat(64)) },
  { ...receipt, request: { ...receipt.request, source: 'civ:placement' } },
]) assert.equal(readCinnabarWorkday(refused), null);

const market = readCinnabarMarket(workday);
const walking = await inspectSavedVillageStage(record, world => {
  const course = workday.course.map(([x, feet, z]) => ({ x: Math.floor(x), feet, z: Math.floor(z) }));
  const walk = traverseRetainedDescent(world, course), back = traverseRetainedDescent(world, course.toReversed());
  assert.ok(walk.ok && back.ok);
  assert.equal(walk.reached, course.length);
  assert.equal(back.reached, course.length);
  const [x, feet, z] = workday.course.at(-1);
  assert.equal(collides(world, x, feet, z), false);
  let player = { x, feet, z, onGround: true };
  const service = observeGroundedService({ getWorld: () => world, readPlayer: () => player, isCurrent: () => true,
    point: market.point, floor: market.floor, source: market });
  assert.ok(service.read());
  player = { ...player, onGround: false };
  assert.equal(service.read(), null);
  return { length: course.length, forward: walk.reached, back: back.reached, source: market };
});
console.log(JSON.stringify({ scope, digest, verifiedOriginalMarketPose: workday.plot, citizenId: workday.citizenId,
  registryGeneration: workday.registryGeneration, walking, wrongClaimSourceAndVersionRefused: true }, null, 2));
