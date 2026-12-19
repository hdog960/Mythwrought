import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { villageCohortPlacementOutcome, villagePlacementReceiptReference, villagePlacementReceiptRoute, villagePlacementStageScope }
  from '../../src/civilization/placement-stage.mjs';
import { readRedwashWorkday } from '../../src/civilization/redwash-citizen.mjs';
import { openPrivateRedwashCounter } from '../../src/civilization/redwash-counter.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [stagePath, ...extra] = process.argv.slice(2);
const eastern = extra[0] === '--eastern-town';
assert.ok(stagePath && extra.length === Number(eastern), 'Pass the exact surveyed desert bundle');
const parse = async path => {
  const bytes = await readFile(path);
  return JSON.parse(typeof path === 'string' && path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
};
const { layout, placement, paved } = await parse(stagePath);
const generated = layout === 'generated-desert-village';
const evidenceDir = new URL('../../docs/developer-checkpoints/evidence/' + (generated ? '2026-12-11/' : '2026-12-04/'), import.meta.url);
assert.ok(eastern ? layout === 'natural-desert-town' : generated || layout === 'natural-oasis' || layout === 'natural-town-paved');
const town = layout === 'natural-town-paved';
let reviewed;
if (eastern) {
  const { review } = await import('../../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs');
  reviewed = review;
} else {
  const [native, browser] = await Promise.all([
    parse(new URL(generated ? 'v462-generated-village-cohort-native.json' :
      town ? 'v299-paved-desert-town-native.json' : 'v294-natural-oasis-village-native.json', evidenceDir)),
    parse(new URL(generated ? 'v462-generated-village-browser.json' :
      town ? 'v299-paved-desert-town-browser.json' : 'v295-cohort-placement-identities-browser.json', evidenceDir)),
  ]);
  reviewed = { placementSha256: browser.placementSha256, pavedStageSha256: native.materialized.paved.stageSha256,
    selection: browser.primaryPlacementIdentities.recordedPlacements };
}
const hash = raw => createHash('sha256').update(raw).digest('hex');
assert.equal(hash(placement), reviewed.placementSha256);
assert.equal(hash(paved), reviewed.pavedStageSha256);
const scope = villagePlacementStageScope(placement);
if (eastern) assert.deepEqual(scope, reviewed.scope);
const reference = villagePlacementReceiptReference(scope, reviewed.placementSha256);
const { source, claim } = villagePlacementReceiptRoute(reference);
const outcome = villageCohortPlacementOutcome(reference, placement);
assert.deepEqual(JSON.parse(outcome).placements, reviewed.selection);
const receipt = { claim, request: { actorId: 'civ-builder', source, attemptId: claim, evidence: reference }, outcome };
const identity = { worldId: 'world:' + scope.seed, profileId: scope.generator };
const workday = readRedwashWorkday(receipt, identity);
assert.ok(workday);
assert.equal(readRedwashWorkday({ ...receipt, outcome: reference }, identity), null);
const result = await inspectSavedVillageStage(paved, world => {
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
console.log(JSON.stringify({ ...scope, citizen: workday.id, ...result, sourceSavePreserved: true,
  ...(eastern ? { home: workday.home, staff: workday.shifts[0].at(-1), sourceVersion: workday.placement.sourceVersion } : {}) }, null, 2));
