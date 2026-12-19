export function readNeedlewatchUpgradeState(page, seed, legacyKeys) {
  return page.evaluate(async ({seed, legacyKeys}) => {
    const [{openCheckpointStore}, {GAMEPLAY_DB, GAMEPLAY_STORE}] = await Promise.all([
      import('/src/duplicative-rpg/checkpoint-store.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    ]);
    const sha = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      value => value.toString(16).padStart(2, '0')).join('');
    const encode = value => new TextEncoder().encode(value);
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1', {existingOnly: true});
    if (!store) throw Error('The installed profile has no lifetime checkpoint');
    let current, previous;
    try {
      current = await store.load(String(seed));
      previous = await store.load(String(seed), {previous: true});
    } finally { store.close(); }
    if (!current) throw Error('The installed profile has no checkpoint for the original seed');
    const recording = async ({data, ...metadata}) => ({metadata, bytes: data.byteLength, sha: await sha(data)});
    async function headProof({revision, state: {active, ...metadata}, runtime}) {
      return {revision, identity: metadata.identity, clock: metadata.clock, lives: metadata.lives, runtime,
        sha: await sha(active.data), metadataSha: await sha(encode(JSON.stringify(metadata)))};
    }
    const names = new Set((await indexedDB.databases()).map(({name}) => name));
    async function lifeLedgers(lifetime) {
      const name = `mythwrought-duplicative-rpg-life-v1:${seed}:${lifetime}:${GAMEPLAY_DB}`;
      if (!names.has(name)) return {lifetime, ledgers: []};
      const request = indexedDB.open(name);
      const db = await new Promise((resolve, reject) => {
        request.onupgradeneeded = () => request.transaction.abort();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(Error('Opening a lifetime ledger for inspection was blocked'));
      });
      let rows;
      try {
        const tx = db.transaction(GAMEPLAY_STORE, 'readonly');
        const entries = tx.objectStore(GAMEPLAY_STORE).openCursor();
        rows = await new Promise((resolve, reject) => {
          const values = [];
          entries.onsuccess = () => {
            const cursor = entries.result;
            if (cursor) { values.push([cursor.key, cursor.value]); cursor.continue(); }
          };
          tx.oncomplete = () => resolve(values);
          tx.onabort = () => reject(tx.error);
        });
      } finally { db.close(); }
      const ledgers = await Promise.all(rows.map(async ([key, raw]) => {
        if (typeof key !== 'string' || typeof raw !== 'string') throw Error('Original ledger byte encoding differs');
        const bytes = encode(raw);
        return {key, bytes: bytes.byteLength, sha: await sha(bytes)};
      }));
      return {lifetime, ledgers};
    }
    const retired = [];
    for (const row of current.recordings) retired.push({recording: await recording(row), owners: await lifeLedgers(row.id)});
    const game = window.__mythwroughtTest, temporal = game.duplicativeStatus();
    const lifetime = temporal.player.id, actor = game.duplicativeActor(lifetime);
    return {current: await headProof(current), previous: previous ? await headProof(previous) : null, retired,
      active: {recording: await recording(current.state.active), owners: await lifeLedgers(lifetime)},
      actor: {quests: actor.quests, inventory: actor.inventory, equipment: actor.equipment},
      stock: temporal.inventory, legacy: legacyKeys.map(key => [key, localStorage.getItem(key)])};
  }, {seed, legacyKeys});
}
