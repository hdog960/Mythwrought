import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { linkedMimicReceiptsAtTick, verifyLinkedMimicLedger } from './helpers/linked-mimic-receipts.mjs';

const folder = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const load = async name => JSON.parse(await readFile(new URL(name, folder)));
const native = await load('original-underworld-30248-v1260-linked-mimic-native.json');

test('the runtime clock binding reproduces the previously installed original bridge admission', async () => {
  const staged = await load('original-underworld-30248-v56-mimic-bridge-combat-v1255-stock.json');
  const checkpoint = JSON.parse(staged.admission.record.checkpoint);
  const tick = JSON.parse(checkpoint.deck).state.tick - 1;
  const [collapse, admission, defeat] = linkedMimicReceiptsAtTick(native, tick);
  assert.equal(collapse.outcome, JSON.stringify(staged.collapse));
  assert.equal(admission.outcome, JSON.stringify(staged.admission));
  assert.equal(defeat.outcome, JSON.stringify(staged.combat.defeat));
});

test('the linked stock collapse clock binds all four original ticks and keeps every other receipt field', () => {
  const [nativeCollapse, nativeAdmission] = native.bridge.completed.addedReceipts;
  const baseTick = JSON.parse(nativeCollapse.request.evidence).tick;
  assert.deepEqual(linkedMimicReceiptsAtTick(native, baseTick), [nativeCollapse, nativeAdmission, native.completed.defeat]);
  const [collapse, admission, defeat] = linkedMimicReceiptsAtTick(native, 29869);
  const checkpoint = JSON.parse(JSON.parse(admission.outcome).record.checkpoint);
  assert.deepEqual([JSON.parse(collapse.request.evidence).tick, JSON.parse(checkpoint.deck).state.tick,
    JSON.parse(admission.request.evidence).tick, JSON.parse(checkpoint.actor).state.tick], [29869, 29870, 29871, 29872]);
  assert.equal(collapse.outcome, nativeCollapse.outcome);
  assert.deepEqual(defeat, native.completed.defeat);
  assert.throws(() => linkedMimicReceiptsAtTick(native, 44), assert.AssertionError);
});

// Derive the exact revision-15 card from the published hub and approach
// records. No browser replay data is written into a save by this test.
test('live aggregate verification normalizes only the original cue ticks', async () => {
  const archive = await readFile(new URL('original-underworld-30248-v56-v1237-stock-installed.json.gz', folder));
  const hub = JSON.parse(JSON.parse(gunzipSync(archive)).hub.receiptBytes);
  const approach = await load('original-underworld-30248-v56-to-mimic-native.json');
  const dungeon = { ...JSON.parse(hub.state), discovered: approach.result.rooms, openDoors: approach.result.openDoors };
  const keyReceipts = approach.addedReceipts.map(row => JSON.parse(row.outcome)).filter(outcome =>
    outcome.kind === 'dungeon-key-claimed' || outcome.kind === 'dungeon-stair-hatch-opened').map(outcome => outcome.receipt);
  const prior = { ...hub, revision: 15, state: JSON.stringify({ dungeon, keyReceipts }),
    receipts: [...hub.receipts, ...approach.addedReceipts] };
  const priorBytes = JSON.stringify(prior);
  assert.equal(createHash('sha256').update(priorBytes).digest('hex'), native.installedBridge.receiptSha256);

  const [collapse, admission, defeat] = linkedMimicReceiptsAtTick(native, 29869);
  const collapsedWalkways = [JSON.parse(collapse.outcome).walkwayId];
  const bridgeAdmissions = [JSON.parse(admission.outcome).record];
  const raw = (revision, state, additions) => JSON.stringify({ ...prior, revision, state: JSON.stringify(state),
    receipts: [...prior.receipts, ...additions] });
  const collapsed = raw(16, { dungeon, collapsedWalkways, keyReceipts }, [collapse]);
  const admitted = raw(17, { dungeon, collapsedWalkways, keyReceipts, bridgeAdmissions }, [collapse, admission]);
  const state = { dungeon, collapsedWalkways, keyReceipts, bridgeAdmissions, encounterDefeats: 1 };
  const terminal = raw(18, state, [collapse, admission, defeat]);
  assert.equal(verifyLinkedMimicLedger(collapsed, priorBytes, native, 16, 29869), undefined);
  assert.equal(verifyLinkedMimicLedger(admitted, priorBytes, native, 17, 29869), native.bridge.completed.exactReceiptSha256);
  assert.equal(verifyLinkedMimicLedger(terminal, priorBytes, native, 18, 29869), native.completed.exactReceiptSha256);

  const wrongState = raw(18, { ...state, encounterDefeats: 2 }, [collapse, admission, defeat]);
  assert.throws(() => verifyLinkedMimicLedger(wrongState, priorBytes, native, 18, 29869), assert.AssertionError);
  assert.throws(() => verifyLinkedMimicLedger(terminal, priorBytes, native, 18, 29870), assert.AssertionError);
});
