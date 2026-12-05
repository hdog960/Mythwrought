import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspectVillagePlacementStage, villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';

const uniHead = '57a119b6dd37ebb531ec53d6c6faa1bfce64d11d';
const hash = raw => createHash('sha256').update(raw).digest('hex');

export async function openVillageGi2ReceiptAudit(uniRoot) {
  const git = (...args) => execFileSync('git', args, { cwd: uniRoot, encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', 'HEAD'), uniHead);
  assert.equal(git('status', '--porcelain'), '');
  const source = resolve(uniRoot, 'src/age-of-integration/gameplay-transactions.mjs');
  const { gameplayTransition } = await import(pathToFileURL(source));

  return ({ storage, scope, record, observeReceipt }) => {
    const before = readVillagePlacementSave(storage, scope.seed);
    const actorId = 'civ-builder';
    const giScope = { worldId: 'world:' + scope.seed, profileId: scope.generator, generation: 'civ-audit' };
    const digest = hash(record);
    const reference = villagePlacementReceiptReference(scope, digest);
    const initialState = JSON.stringify({ settlement: null });
    const finalState = JSON.stringify({ settlement: scope.site });
    let stage = record, writerCurrent = true, plans = 0;
    // This fixture supplies an already staged physical world and exercises the
    // original GI2 transition. Storage of the witness belongs to the live owner.
    const host = {
      scope: giScope,
      readContext: () => ({ ...giScope, actorId, mode: 'survival', active: true, writable: writerCurrent }),
      canInitialize: () => true,
      initialState,
      validateState: raw => raw === initialState || raw === finalState,
      plan(request) {
        plans++;
        if (request.evidence !== reference || hash(stage) !== digest ||
            inspectVillagePlacementStage(storage, stage, scope).state !== 'staged') return null;
        return { claim: scope.site, state: finalState, outcome: reference };
      },
    };
    const request = { actorId, source: 'civ:placement', sourceRevision: '0', attemptId: scope.site,
      expectedRevision: 0, evidence: reference };
    const init = gameplayTransition(undefined, { kind: 'initialize' }, host);
    assert.equal(init.result.ok, true);
    const commit = (request, raw = init.next) => gameplayTransition(raw, { kind: 'commit', request }, host);
    const expectRefusal = (transition, reason) => {
      assert.deepEqual(transition.result, { ok: false, reason });
      assert.equal(Object.hasOwn(transition, 'next'), false);
    };
    assert.equal(inspectVillagePlacementStage(storage, record, scope).state, 'staged');
    expectRefusal(commit({ ...request, evidence: record }), 'invalid-request');
    assert.equal(plans, 0);
    stage = record + ' ';
    expectRefusal(commit(request), 'owner-denied');
    stage = record;
    writerCurrent = false;
    expectRefusal(commit(request), 'context');
    writerCurrent = true;
    const accepted = commit(request);
    assert.equal(accepted.result.ok, true);
    assert.equal(accepted.result.receipt.revision, 1);
    assert.equal(accepted.result.receipt.outcome, reference);
    const recovered = gameplayTransition(accepted.next, { kind: 'recover', request }, host);
    assert.deepEqual(recovered.result, { ok: true, replayed: true, receipt: accepted.result.receipt });
    assert.equal(Object.hasOwn(recovered, 'next'), false);
    assert.equal(plans, 2);
    assert.deepEqual(readVillagePlacementSave(storage, scope.seed), before);
    observeReceipt?.(recovered.result);
    return { uniHead, recordBytes: Buffer.byteLength(record), recordSha256: digest,
      referenceBytes: Buffer.byteLength(reference), oversizedRecordRefused: true, changedStageRefused: true,
      writeAuthorityRefused: true, receiptRevision: 1, exactReceiptReplay: true, physicalBytesPreserved: true };
  };
}
