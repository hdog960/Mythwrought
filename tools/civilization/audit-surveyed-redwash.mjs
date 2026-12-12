import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { villageCohortPlacementOutcome, villagePlacementReceiptReference, villagePlacementReceiptRoute, villagePlacementStageScope,
  villageServicePlacementOutcome }
  from '../../src/civilization/placement-stage.mjs';
import { readRedwashWorkday } from '../../src/civilization/redwash-citizen.mjs';
import { openPrivateRedwashCounter } from '../../src/civilization/redwash-counter.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [stagePath, nativePath, browserPath, ...extra] = process.argv.slice(2);
const exactService = extra.length === 1 && extra[0] === '--service';
assert.ok(stagePath && Boolean(nativePath) === Boolean(browserPath) && (!extra.length || exactService && nativePath),
  'Pass the exact surveyed desert bundle and optionally its native and browser reports. Add --service for a town with a typed service receipt.');
const parse = async path => {
  const raw = await readFile(path);
  return JSON.parse(String(path).endsWith('.gz') ? gunzipSync(raw) : raw);
};
const { layout, placement, paved, service } = await parse(stagePath);
const generated = layout === 'generated-desert-village';
const evidenceDir = new URL('../../docs/developer-checkpoints/evidence/' + (generated ? '2026-12-11/' : '2026-12-04/'), import.meta.url);
assert.ok(exactService ? service?.record : generated || layout === 'natural-oasis' || layout === 'natural-town-paved');
const town = layout === 'natural-town-paved';
const [native, browser] = await Promise.all([
  parse(nativePath ?? new URL(generated ? 'v462-generated-village-cohort-native.json' :
    town ? 'v299-paved-desert-town-native.json' : 'v294-natural-oasis-village-native.json', evidenceDir)),
  parse(browserPath ?? new URL(generated ? 'v462-generated-village-browser.json' :
    town ? 'v299-paved-desert-town-browser.json' : 'v295-cohort-placement-identities-browser.json', evidenceDir)),
]);
const hash = raw => createHash('sha256').update(raw).digest('hex');
const record = exactService ? service.record : placement;
const scope = villagePlacementStageScope(record);
const digest = hash(record);
assert.equal(scope.seed, browser.seed);
assert.equal(scope.generator, browser.generator);
let reference, outcome;
if (exactService) {
  assert.equal(scope.site, native.site);
  assert.equal(digest, browser.digest);
  assert.equal(digest, native.stageHashes.service);
  assert.equal(browser.exactColdPlacementOutcome, true);
  reference = villagePlacementReceiptReference(scope, digest, 'service', browser.service);
  outcome = villageServicePlacementOutcome(reference, record);
  assert.deepEqual(JSON.parse(outcome), browser.placementOutcome);
} else {
  assert.equal(scope.site, browser.site);
  assert.equal(digest, browser.placementSha256);
  assert.equal(hash(paved), native.materialized.paved.stageSha256);
  assert.deepEqual(scope, native.scope);
  reference = villagePlacementReceiptReference(scope, digest);
  outcome = villageCohortPlacementOutcome(reference, record);
  assert.deepEqual(JSON.parse(outcome).placements, browser.primaryPlacementIdentities.recordedPlacements);
}
const { source, claim } = villagePlacementReceiptRoute(reference);
const receipt = { claim, request: { actorId: 'civ-builder', source, attemptId: claim, evidence: reference }, outcome };
const identity = { worldId: 'world:' + scope.seed, profileId: scope.generator };
const workday = readRedwashWorkday(receipt, identity);
assert.ok(workday);
assert.equal(readRedwashWorkday({ ...receipt, outcome: reference }, identity), null);
const result = await inspectSavedVillageStage(exactService ? record : paved, world => {
  let start = workday.home;
  const shifts = workday.shifts.map(path => {
    const points = [start, ...path].map(([x, feet, z]) => ({ x: Math.floor(x), feet, z: Math.floor(z) }));
    start = path.at(-1);
    const result = traverseRetainedDescent(world, points);
    assert.ok(result.ok && result.reached === points.length);
    return result;
  });
  const point = workday.placement.point;
  const [x, feet, z] = point;
  let pose = { x: x + 1.5, feet, z: z + .5, onGround: true };
  const counter = openPrivateRedwashCounter({ getWorld: () => world, readPlayer: () => pose,
    verifyLease: () => true, placementReceipt: receipt });
  assert.ok(counter);
  assert.equal(counter.read(), null);
  const approach = traverseRetainedDescent(world, [{ x: x + 1, feet, z }, { x, feet, z }]);
  assert.ok(approach.ok);
  pose = { ...pose, x: x + .5 };
  const access = counter.read();
  assert.deepEqual(access.point, point);
  return { shifts, counter: { point, approach, access } };
});
console.log(JSON.stringify({ ...scope, citizen: workday.id, ...result, sourceSavePreserved: true }, null, 2));
