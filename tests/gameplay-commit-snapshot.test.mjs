import assert from 'node:assert/strict';
import test from 'node:test';
import { openGameplayTransactions } from '../src/age-of-integration/gameplay-transactions.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const scope = { worldId: 'world:42', profileId: 'native-test', generation: 'snapshot-test' };
const actorId = 'native-player';
const request = revision => ({
  actorId, source: 'test:credit', sourceRevision: '0', attemptId: 'credit:' + revision,
  expectedRevision: revision, evidence: '1',
});
const firstPair = [request(0), request(1)];

async function openOwner(abortPut) {
  const { indexedDB } = nativeJournalDatabases({ abortPut });
  const owner = await openGameplayTransactions({
    indexedDB, scope, readContext: () => ({ ...scope, actorId, mode: 'survival', active: true, writable: true }),
    canInitialize: () => true, initialState: '{"credits":0}',
    validateState: raw => Number.isSafeInteger(JSON.parse(raw).credits),
    plan(command, raw) {
      const { credits } = JSON.parse(raw);
      if (command.evidence !== '1' || command.expectedRevision !== credits) return null;
      return { claim: command.attemptId, state: JSON.stringify({ credits: credits + 1 }), outcome: 'earned' };
    },
  });
  assert.ok((await owner.initialize()).ok);
  return owner;
}

test('strict commits can return the exact stored snapshot without changing default or replay results', async () => {
  const owner = await openOwner();
  try {
    const committed = await owner.commitSequence(firstPair, { includeSnapshot: true });
    assert.deepEqual(committed.snapshot, await owner.snapshot());
    assert.equal(committed.snapshot.revision, 2);
    assert.deepEqual(JSON.parse(committed.snapshot.raw).receipts, committed.receipts);
    const replay = await owner.commitSequence(firstPair, { includeSnapshot: true });
    assert.deepEqual(replay, { ok: true, replayed: true, receipts: committed.receipts });
    const next = await owner.commitSequence([request(2), request(3)]);
    assert.ok(next.ok);
    assert.equal(next.snapshot, undefined);
  } finally {
    owner.close();
  }
});

test('a rejected or interrupted sequence exposes no uncommitted snapshot', async () => {
  const owner = await openOwner((_db, _store, _key, value) => JSON.parse(value).revision === 2);
  try {
    const denied = await owner.commitSequence([request(0), { ...request(1), evidence: '2' }], { includeSnapshot: true });
    assert.deepEqual(denied, { ok: false, reason: 'owner-denied' });
    await assert.rejects(owner.commitSequence(firstPair, { includeSnapshot: true }), /transaction aborted/);
    const snapshot = await owner.snapshot();
    assert.equal(snapshot.revision, 0);
    assert.deepEqual(JSON.parse(snapshot.raw).receipts, []);
  } finally {
    owner.close();
  }
});
