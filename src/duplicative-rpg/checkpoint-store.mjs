import {immutableJSON} from './receipts.mjs';
import {integrity} from './recording.mjs';

const ARCHIVE_PAGE_SIZE = 128;
const encoder = new TextEncoder();
const transactionDone = transaction => new Promise((resolve, reject) => {
  transaction.oncomplete = () => resolve();
  transaction.onabort = () => reject(transaction.error ?? new Error('Checkpoint transaction aborted'));
});

function stateHash(state, runtime) {
  const {active, ...metadata} = state;
  const {data, ...activeMeta} = active;
  return integrity(encoder.encode(JSON.stringify({metadata, activeMeta, activeHash: integrity(data), runtime})));
}

function checkHead(head) {
  if (!head || !Number.isSafeInteger(head.revision) || head.revision < 1 ||
      head.hash !== stateHash(head.state, head.runtime)) throw new Error('Temporal checkpoint metadata is corrupt');
  return head;
}

function validateSlot(slot) {
  if (typeof slot !== 'string' || !slot) throw new Error('Invalid temporal slot');
}

// A host-provided database name keeps all experimental writes away from the
// RPG save keys. Lifetime rows are append-only once committed.
export async function openCheckpointStore(factory, name, {existingOnly = false} = {}) {
  if (typeof factory?.open !== 'function' || typeof name !== 'string' || !name)
    throw new Error('An isolated IndexedDB name is required');
  const request = factory.open(name, 1);
  const db = await new Promise((resolve, reject) => {
    let abandoned = false, missing = false;
    request.onupgradeneeded = () => {
      if (abandoned || existingOnly) {
        missing = existingOnly;
        request.transaction.abort();
        return;
      }
      request.result.createObjectStore('heads');
      request.result.createObjectStore('lives');
    };
    request.onsuccess = () => {
      if (abandoned) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => {
      if (missing) resolve(null);
      else reject(request.error);
    };
    request.onblocked = () => {
      abandoned = true;
      reject(new Error('Temporal database open blocked'));
    };
  });
  if (db === null) return null;
  db.onversionchange = () => db.close();

  async function withSlot(slot, mode, operation) {
    let transaction;
    if (mode === 'readwrite') {
      try { transaction = db.transaction(['heads','lives'],mode,{durability:'strict'}); }
      catch (error) {
        if (!(error instanceof TypeError)) throw error;
        transaction = db.transaction(['heads','lives'],mode);
      }
    } else transaction = db.transaction(['heads','lives'],mode);
    const done = transactionDone(transaction);
    let result, failure;
    const heads = transaction.objectStore('heads'), lives = transaction.objectStore('lives');
    const fail = error => { failure = error; transaction.abort(); };
    const lookup = heads.get(slot);
    lookup.onsuccess = () => {
      // Schedule all dependent operations directly in the active IndexedDB
      // request callback, including on WebKit.
      try { operation(lookup.result,{heads,lives,fail,deliver:value => {result=value;}}); }
      catch (error) { fail(error); }
    };
    try { await done; } catch (error) { throw failure ?? error; }
    return result;
  }

  return Object.freeze({
    close: () => db.close(),
    async commit(slot, session, expectedRevision = 0, {runtime: runtimeState = null} = {}) {
      validateSlot(slot);
      if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0)
        throw new Error('Invalid temporal checkpoint lease');
      const runtime = immutableJSON(runtimeState);
      return withSlot(slot,'readwrite',(value,{heads,lives,deliver}) => {
        const existing = value?.current ? checkHead(value.current) : null;
        if ((existing?.revision ?? 0) !== expectedRevision || !Number.isSafeInteger(expectedRevision + 1))
          throw new Error('Temporal checkpoint lease is stale');
        const {state, recordings} = session.checkpoint({afterLifetime: existing?.state.lives ?? 0});
        if (existing && (JSON.stringify(existing.state.identity) !== JSON.stringify(state.identity) ||
            state.lives === existing.state.lives && state.clock < existing.state.clock))
          throw new Error('Temporal checkpoint differs from its leased world or clock');
        for (const recording of recordings) lives.add(recording, [slot, recording.id]);
        const current = {state, runtime, revision: expectedRevision + 1, hash: stateHash(state, runtime)};
        heads.put({current, previous: existing}, slot);
        deliver(current.revision);
      });
    },
    async load(slot, {previous = false} = {}) {
      validateSlot(slot);
      return withSlot(slot,'readonly',(value,{lives,deliver,fail}) => {
        const head = previous ? value?.previous : value?.current;
        if (!head) { deliver(null); return; }
        const {state,revision,runtime} = checkHead(head);
        if (!Number.isSafeInteger(state.lives) || state.lives < 0) throw new Error('Temporal archive is incomplete');
        const recordings = [];
        const readNext = () => {
          if (recordings.length === state.lives) {
            deliver({revision,state,runtime,recordings});
            return;
          }
          const first = recordings.length + 1;
          const count = Math.min(ARCHIVE_PAGE_SIZE, state.lives - recordings.length);
          const rows = lives.getAll(IDBKeyRange.bound([slot,first],[slot,first + count - 1]), count);
          rows.onsuccess = () => {
            // Stay in the same active readonly transaction across pages.
            try {
              if (rows.result.length !== count ||
                  rows.result.some((recording, index) => recording?.id !== first + index))
                throw new Error('Temporal archive is incomplete');
              recordings.push(...rows.result);
              readNext();
            } catch (error) { fail(error); }
          };
        };
        readNext();
      });
    }
  });
}
