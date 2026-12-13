import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { privateCivilizationActor as actorId } from '../src/age-of-integration/private-inventory-ports.mjs';
import { lodgingCheckInSource, lodgingRestSource, planSharedLodging, readLodgingBinding, validLodgingAccount }
  from '../src/age-of-integration/shared-lodging-plan.mjs';
import { villageCohortPlacementOutcome, villagePlacementReceiptReference, villagePlacementReceiptRoute, villagePlacementStageScope }
  from '../src/civilization/placement-stage.mjs';
import { combinedVillagePlacementScope } from '../src/civilization/service-placement.mjs';

const archive = new URL('../docs/developer-checkpoints/evidence/2026-12-13/ordinary-desert-six-building-inn-stages.json.gz', import.meta.url);
const { placement, paving } = JSON.parse(gunzipSync(readFileSync(archive)));
const identity = villagePlacementStageScope(placement);
assert.ok(identity);
const scope = combinedVillagePlacementScope(identity);
const digest = raw => createHash('sha256').update(raw).digest('hex');
const placementReference = villagePlacementReceiptReference(identity, digest(placement));
const roadReference = villagePlacementReceiptReference(identity, digest(paving), 'road');
function receipt(reference, outcome, revision) {
  const { claim, source } = villagePlacementReceiptRoute(reference);
  return { claim, outcome, revision, request: { actorId, source, attemptId: claim, evidence: reference, sourceRevision: '0' } };
}
const receipts = [receipt(placementReference, villageCohortPlacementOutcome(placementReference, placement), 1),
  receipt(roadReference, roadReference, 2)];
const binding = { placementReference, canonicalId: 'r1:inn:desert:small:003',
  sourceVersion: '11266ba0d7921545e0c7caf0a5ed0b17307784a3ae0ad364fb604d0ef85a8152', room: 'west-sleeping' };
const checkIn = { actorId, source: lodgingCheckInSource, sourceRevision: '4',
  evidence: JSON.stringify(binding), expectedRevision: 3, attemptId: 'lodging:book:4' };
const account = { wallet: 1000, funds: 20, stock: 2, revision: 7 };
const frame = { scope, receipts, settlement: identity.site, account, currencyRef: 'adventure:coin' };

test('one verified original room creates one paid entitlement with the shared coin balance', () => {
  const original = readLodgingBinding(receipts, identity.site, scope, binding);
  assert.equal(original?.policy.bedAsset, 'pack5:082');
  assert.equal(original.room.variant, 'wanderer-quilt');
  const plan = planSharedLodging({ ...frame, request: checkIn });
  assert.deepEqual(plan.account, { ...account, wallet: 880 });
  assert.deepEqual(plan.lodging, { funds: 120, stay: { binding, revision: 4 } });
  assert.ok(validLodgingAccount(plan.lodging));
  assert.equal(planSharedLodging({ ...frame, request: checkIn, lodging: plan.lodging }), null);
  const use = { actorId, source: lodgingRestSource, sourceRevision: '4',
    evidence: checkIn.evidence, expectedRevision: 4, attemptId: 'lodging:rest:4' };
  const spent = planSharedLodging({ ...frame, request: use, account: plan.account, lodging: plan.lodging });
  assert.deepEqual(spent.lodging, { funds: 120, stay: null });
  assert.equal(spent.account.wallet, 880);
  assert.equal(planSharedLodging({ ...frame, request: use, account: spent.account, lodging: spent.lodging }), null);
});

test('lodging refuses missing paving, competing trades, short funds and changed source identity', () => {
  assert.equal(planSharedLodging({ ...frame, request: checkIn, receipts: receipts.slice(0, 1) }), null);
  assert.equal(planSharedLodging({ ...frame, request: checkIn, pendingTrade: {} }), null);
  assert.equal(planSharedLodging({ ...frame, request: checkIn, account: { ...account, wallet: 119 } }), null);
  for (const patch of [{ room: 'unverified-room' }, { sourceVersion: 'a'.repeat(64) }]) {
    assert.equal(planSharedLodging({ ...frame, request: { ...checkIn, evidence: JSON.stringify({ ...binding, ...patch }) } }), null);
  }
});
