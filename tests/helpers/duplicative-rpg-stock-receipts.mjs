export function readStockFrontierReceipts(page, seed, lifetime, generation = 'frontier-survival-v1') {
  return page.evaluate(async ({ seed, lifetime, generation }) => {
    const [{ duplicativeLifePorts }, { GAMEPLAY_DB, GAMEPLAY_STORE }] = await Promise.all([
      import('/src/duplicative-rpg/stock-world-slots.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    ]);
    const profile = window.__mythwroughtTest.fourBiomeProfile();
    const ports = duplicativeLifePorts(localStorage, indexedDB, seed, lifetime);
    const request = ports.indexedDB.open(GAMEPLAY_DB);
    const database = await new Promise((resolve, reject) => {
      request.onupgradeneeded = () => request.transaction.abort();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    try {
      const transaction = database.transaction(GAMEPLAY_STORE, 'readonly');
      const key = JSON.stringify(['world:' + seed, profile.generator, generation]);
      const query = transaction.objectStore(GAMEPLAY_STORE).get(key);
      const stored = await new Promise((resolve, reject) => {
        transaction.onabort = () => reject(transaction.error);
        transaction.oncomplete = () => resolve(query.result);
      });
      return JSON.parse(stored).receipts.map(({ request, claim, revision, outcome }) => ({
        source: request.source, claim, revision, outcome: JSON.parse(outcome),
      }));
    } finally { database.close(); }
  }, { seed, lifetime, generation });
}
