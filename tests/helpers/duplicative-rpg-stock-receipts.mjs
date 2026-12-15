export function readStockFrontierReceipts(page, seed, lifetime, generation = 'frontier-survival-v1', includeRequest = false) {
  return page.evaluate(async ({ seed, lifetime, generation, includeRequest }) => {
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
        source: request.source, claim, revision, outcome: JSON.parse(outcome), ...(includeRequest && {request}),
      }));
    } finally { database.close(); }
  }, { seed, lifetime, generation, includeRequest });
}

export function readRecordedQuestRows(page, seed, questId, sealed = false) {
  return readRecordedLifetimeRows(page, { seed, sealed, questId });
}

export function readRecordedVoxelRows(page, seed, cell, sealed = false) {
  return readRecordedLifetimeRows(page, { seed, sealed, cell });
}

function readRecordedLifetimeRows(page, config) {
  return page.evaluate(async ({ seed, sealed, questId, cell }) => {
    const [{ openCheckpointStore }, { LifetimeRecording }] = await Promise.all([
      import('/src/duplicative-rpg/checkpoint-store.mjs'), import('/src/duplicative-rpg/recording.mjs'),
    ]);
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
    try {
      const checkpoint = await store.load(String(seed));
      const recording = sealed ? checkpoint.recordings[0] : checkpoint.state.active;
      const cursor = new LifetimeRecording(recording, sealed).cursor(), rows = [];
      for (let row; (row = cursor.read());) {
        const receipt = row.receipt;
        const recordedCell = receipt?.outcome?.cell;
        if (questId && receipt?.outcome?.questId === questId || cell && receipt?.operation === 'base-voxel' &&
            recordedCell?.length === cell.length && recordedCell.every((value, axis) => value === cell[axis])) rows.push(row);
      }
      return rows;
    } finally { store.close(); }
  }, config);
}
