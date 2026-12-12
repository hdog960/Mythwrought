import assert from 'node:assert/strict';
import test from 'node:test';
import { review } from '../assets/civilization/seed27206-v55-desert-village/review.mjs';
import { villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../src/civilization/placement-stage.mjs';
import { readRedwashWorkday, readStaffedRedwashCounter } from '../src/civilization/redwash-citizen.mjs';
import { privateRedwashPlacement, readRedwashPlacement } from '../src/civilization/redwash-counter.mjs';

const id = 'citizen:redwash:27206:-1:-3:merchant';
const service = 'r2:butcher:desert:small:01';
const sourceVersion = 'dcd051ff6f13170ca43d229caecd41381a3ee0523fc66f7c98000eedd94f885b';
const point = [-486, 10, -1882];
const reference = villagePlacementReceiptReference(review.scope, review.placementSha256);
const { source, claim } = villagePlacementReceiptRoute(reference);
const request = { actorId: 'civ-builder', source, attemptId: claim, evidence: reference };
const receipt = { claim, revision: 1, request, outcome: JSON.stringify({ reference, placements: review.selection }) };
const workday = readRedwashWorkday(receipt, { worldId: 'world:27206', profileId: review.scope.generator });
const access = { canonicalId: service, sourceVersion, sourceRevision: 0, point };
const actor = { grounded: true, position: [-487.6, 10, -1881.49] };
const staff = { id, registrationRevision: 1, placementRevision: 1, intent: 'staff-counter', actor };
function observe(current = staff, counter = access) {
  return readStaffedRedwashCounter(workday, 1, () => counter, () => current);
}

test('the original staffed counter supplies the receipt-bound Redwash access', () => {
  assert.equal(observe(), access);
  assert.equal(observe({ ...staff, restored: true }), access);
});

test('trade access requires the original counter and the current grounded merchant', () => {
  for (const current of [null, { ...staff, id: service }, { ...staff, placementRevision: 2 },
    { ...staff, registrationRevision: 2 }, { ...staff, intent: 'walk-to-counter' },
    { ...staff, actor: { ...actor, grounded: false } },
    { ...staff, actor: { ...actor, position: [-487.6, 10, -1882.49] } }]) {
    assert.equal(observe(current), null);
  }
  for (const counter of [null, { ...access, sourceVersion: '0'.repeat(64) },
    { ...access, point: [-485, 10, -1882] }]) {
    assert.equal(observe(staff, counter), null);
  }
});

test('the original signed Redwash placement carries its authenticated counter source version', () => {
  const { scope, digest, service, point } = privateRedwashPlacement;
  const reference = villagePlacementReceiptReference(scope, digest, 'service', service);
  const { source, claim } = villagePlacementReceiptRoute(reference);
  const receipt = { claim, request: { actorId: 'civ-builder', source, evidence: reference, attemptId: claim }, outcome: reference };
  const placement = readRedwashPlacement(receipt, { worldId: 'world:' + scope.seed, profileId: scope.generator });
  assert.equal(placement.sourceVersion, sourceVersion);
  assert.deepEqual(placement.point, point);
});
