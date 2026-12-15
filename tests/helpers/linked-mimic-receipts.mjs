import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

// The walkway tick is measured since the live owner mounted. The actor owner
// derives three later ticks from it, so retain their exact offsets and all other fields.
export function linkedMimicReceiptsAtTick(proof, tick) {
  assert.ok(Number.isSafeInteger(tick) && tick >= 45 && tick <= Number.MAX_SAFE_INTEGER - 3);
  const [collapse, admission] = structuredClone(proof.bridge.completed.addedReceipts);
  const collapseEvidence = JSON.parse(collapse.request.evidence);
  const admissionEvidence = JSON.parse(admission.request.evidence);
  const admissionOutcome = JSON.parse(admission.outcome);
  const checkpoint = JSON.parse(admissionOutcome.record.checkpoint);
  const deck = JSON.parse(checkpoint.deck), actor = JSON.parse(checkpoint.actor);
  assert.deepEqual([deck.state.tick, admissionEvidence.tick, actor.state.tick],
    [collapseEvidence.tick + 1, collapseEvidence.tick + 2, collapseEvidence.tick + 3]);
  collapseEvidence.tick = tick;
  deck.state.tick = tick + 1;
  admissionEvidence.tick = tick + 2;
  actor.state.tick = tick + 3;
  collapse.request.evidence = JSON.stringify(collapseEvidence);
  admission.request.evidence = JSON.stringify(admissionEvidence);
  checkpoint.deck = JSON.stringify(deck);
  checkpoint.actor = JSON.stringify(actor);
  admissionOutcome.record.checkpoint = JSON.stringify(checkpoint);
  admission.outcome = JSON.stringify(admissionOutcome);
  return [collapse, admission, proof.completed.defeat];
}

export function verifyLinkedMimicLedger(raw, inherited, proof, revision, tick) {
  const ledger = JSON.parse(raw), prior = JSON.parse(inherited);
  assert.deepEqual([ledger.scope, prior.revision, ledger.revision], [prior.scope, 15, revision]);
  assert.ok([16, 17, 18].includes(revision));
  const expected = linkedMimicReceiptsAtTick(proof, tick);
  assert.deepEqual(ledger.receipts, [...prior.receipts, ...expected.slice(0, revision - 15)]);
  const state = JSON.parse(ledger.state);
  if (revision === 16) {
    const collapse = JSON.parse(expected[0].outcome);
    assert.deepEqual(state, { ...JSON.parse(prior.state), collapsedWalkways: [collapse.walkwayId] });
    return;
  }

  // Keep the actual ledger as the cold reference. Substitute only the already
  // verified runtime clock fields to compare the rest against the native proof.
  assert.deepEqual(state.bridgeAdmissions, [JSON.parse(expected[1].outcome).record]);
  const [nativeCollapse, nativeAdmission] = proof.bridge.completed.addedReceipts;
  ledger.receipts[15] = nativeCollapse;
  ledger.receipts[16] = nativeAdmission;
  state.bridgeAdmissions = [JSON.parse(nativeAdmission.outcome).record];
  ledger.state = JSON.stringify(state);
  const nativeEquivalent = createHash('sha256').update(JSON.stringify(ledger)).digest('hex');
  assert.equal(nativeEquivalent, revision === 17 ? proof.bridge.completed.exactReceiptSha256 : proof.completed.exactReceiptSha256);
  return nativeEquivalent;
}
