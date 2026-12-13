import {integrity} from './recording.mjs';

const encoder = new TextEncoder();
const requestResult = request => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
const transactionDone = transaction => new Promise((resolve, reject) => {
  transaction.oncomplete = () => resolve();
  transaction.onabort = () => reject(transaction.error ?? new Error('Checkpoint transaction aborted'));
});

function stateHash(state) {
  const {active, ...metadata} = state;
  const {data, ...activeMeta} = active;
  return integrity(encoder.encode(JSON.stringify({metadata, activeMeta, activeHash: integrity(data)})));
}

function checkHead(head) {
  if (!head || !Number.isSafeInteger(head.revision) || head.revision < 1 ||
      head.hash !== stateHash(head.state)) throw new Error('Temporal checkpoint metadata is corrupt');
  return head;
}

// A host-provided database name keeps all experimental writes away from the
// RPG save keys. Lifetime rows are append-only once committed.
export async function openCheckpointStore(factory, name) {
  if (typeof factory?.open !== 'function' || typeof name !== 'string' || !name)
    throw new Error('An isolated IndexedDB name is required');
  const request = factory.open(name, 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore('heads');
    request.result.createObjectStore('lives');
  };
  const db = await new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Temporal database open blocked'));
  });
  db.onversionchange = () => db.close();

  function begin(mode) {
    const transaction = mode === 'readwrite' ?
      db.transaction(['heads', 'lives'], mode, {durability: 'strict'}) :
      db.transaction(['heads', 'lives'], mode);
    return {transaction, done: transactionDone(transaction),
      heads: transaction.objectStore('heads'), lives: transaction.objectStore('lives')};
  }

  return Object.freeze({
    close: () => db.close(),
    async commit(slot, session, expectedRevision = 0) {
      if (typeof slot !== 'string' || !slot || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0)
        throw new Error('Invalid temporal checkpoint lease');
      const {transaction, done, heads, lives} = begin('readwrite');
      try {
        const value = await requestResult(heads.get(slot));
        const existing = value?.current ? checkHead(value.current) : null;
        if ((existing?.revision ?? 0) !== expectedRevision || !Number.isSafeInteger(expectedRevision + 1))
          throw new Error('Temporal checkpoint lease is stale');
        const {state, recordings} = session.checkpoint({afterLifetime: existing?.state.lives ?? 0});
        if (existing && (JSON.stringify(existing.state.identity) !== JSON.stringify(state.identity) ||
            state.lives === existing.state.lives && state.clock < existing.state.clock))
          throw new Error('Temporal checkpoint differs from its leased world or clock');
        for (const recording of recordings) lives.add(recording, [slot, recording.id]);
        const current = {state, revision: expectedRevision + 1, hash: stateHash(state)};
        heads.put({current, previous: existing}, slot);
        await done;
        return current.revision;
      } catch (error) {
        try { transaction.abort(); } catch {}
        await done.catch(() => {});
        throw error;
      }
    },
    async load(slot, {previous = false} = {}) {
      if (typeof slot !== 'string' || !slot) throw new Error('Invalid temporal slot');
      const {done, heads, lives} = begin('readonly');
      try {
        const value = await requestResult(heads.get(slot));
        if (!value) { await done; return null; }
        const head = previous ? value.previous : value.current;
        if (!head) { await done; return null; }
        const {state, revision} = checkHead(head);
        const recordings = state.lives ?
          await requestResult(lives.getAll(IDBKeyRange.bound([slot, 1], [slot, state.lives]))) : [];
        await done;
        if (recordings.length !== state.lives) throw new Error('Temporal archive is incomplete');
        return {revision, state, recordings};
      } catch (error) {
        await done.catch(() => {});
        throw error;
      }
    }
  });
}
