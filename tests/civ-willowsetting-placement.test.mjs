import assert from 'node:assert/strict';
import test from 'node:test';
import { originalWillowsettingReference, readWillowsettingPlacement } from '../src/civilization/willowsetting-citizen.mjs';
import { villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../src/civilization/placement-stage.mjs';

const original = JSON.parse(originalWillowsettingReference);
const originalWorld = { worldId: 'world:180', profileId: original.generator };
const originalPose = {
  canonicalId: 'r2:jeweler:temperate:large:04',
  sourceVersion: '094fbb7d616b5d7451a1ada86973a271a245551142e60d910e87848c374ed5ed',
  origin: [3379, 10, 505],
  turns: 2,
};

function receipt(evidence, placements) {
  const { claim, source } = villagePlacementReceiptRoute(evidence);
  return { claim, revision: 7, request: { actorId: 'civ-builder', source, evidence, attemptId: claim },
    outcome: placements ? JSON.stringify({ reference: evidence, placements }) : evidence };
}

test('original reference-only and structured Willowsetting saves keep the exact shift', () => {
  const legacy = readWillowsettingPlacement(receipt(originalWillowsettingReference), originalWorld);
  const structured = readWillowsettingPlacement(receipt(originalWillowsettingReference, [originalPose]), originalWorld);
  assert.deepEqual(structured, legacy);
  assert.deepEqual(structured.point, [3400, 12, 533]);
  assert.deepEqual(structured.walk[0], [3397.5, 12, 511.5]);
  assert.deepEqual(structured.walk.at(-1), [3397.5, 12, 523.5]);
  assert.equal(structured.walk.length, 15);
});

test('the reviewed Willowsetting route follows the authenticated pose in another slot', () => {
  const other = { ...original, seed: -180, site: 'civ:surface-v1:-180:4:0' };
  const world = { ...originalWorld, worldId: 'world:-180' };
  const reference = villagePlacementReceiptReference(other, 'a'.repeat(64), 'extension', original.extension);
  const pose = { ...originalPose, origin: [200, 11, -304] };
  const exact = receipt(reference, [pose]);
  const shifted = readWillowsettingPlacement(exact, world);
  assert.deepEqual(shifted.point, [221, 13, -276]);
  assert.deepEqual(shifted.walk[0], [218.5, 13, -297.5]);
  assert.deepEqual(shifted.walk.at(-1), [218.5, 13, -285.5]);
  const service = villagePlacementReceiptReference(other, 'a'.repeat(64), 'service', pose.canonicalId);
  const serviceReceipt = { ...receipt(service), outcome: JSON.stringify({ reference: service, placement: pose }) };
  assert.deepEqual(readWillowsettingPlacement(serviceReceipt, world), { ...shifted, reference: service });
  assert.equal(readWillowsettingPlacement(receipt(service), world), null);
  const otherClaim = villagePlacementReceiptReference(other, 'a'.repeat(64), 'extension', 'unrelated-extension');
  for (const refused of [receipt(reference), receipt(reference, [{ ...pose, turns: 0 }]),
    receipt(reference, [{ ...pose, sourceVersion: 'b'.repeat(64) }]), receipt(otherClaim, [pose]),
    { ...exact, request: { ...exact.request, attemptId: 'wrong' } }]) {
    assert.equal(readWillowsettingPlacement(refused, world), null);
  }
  assert.equal(readWillowsettingPlacement(exact, originalWorld), null);
});
