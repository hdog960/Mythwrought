import assert from 'node:assert/strict';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../../src/age-of-integration/gameplay-transactions.mjs';

// Supply the storage callbacks used by GI2. This native audit does not
// certify a browser's IndexedDB implementation or offline installation.
export function createNativeDungeonDatabase(rows) {
  return { open(name, version) {
    assert.deepEqual([name, version], [GAMEPLAY_DB, 1]);
    const request = { result: { close() {}, transaction(store, mode, options) {
      assert.equal(store, GAMEPLAY_STORE);
      let work = 0, aborted = false;
      const writes = new Map();
      const transaction = { durability: options?.durability, abort() {
        aborted = true;
        queueMicrotask(() => transaction.onabort());
      }, objectStore: () => ({
        get(key) {
          const row = {};
          work++;
          queueMicrotask(() => {
            if (aborted) return;
            row.result = rows.get(key);
            row.onsuccess();
            if (--work || aborted) return;
            for (const [key, value] of writes) rows.set(key, value);
            transaction.oncomplete();
          });
          return row;
        },
        put(value, key) { assert.equal(mode, 'readwrite'); writes.set(key, value); },
      }) };
      return transaction;
    } } };
    queueMicrotask(() => request.onsuccess());
    return request;
  } };
}
