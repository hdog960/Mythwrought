import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

export const settlementLedger = (page, identity) => page.evaluate(async identity => {
  const [{ combinedVillagePlacementScope }, { GAMEPLAY_DB, GAMEPLAY_STORE }, { V8_STORAGE_PREFIX }] = await Promise.all([
    import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const { worldId, profileId, generation } = combinedVillagePlacementScope(identity);
  return new Promise((resolve, reject) => {
    const opened = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
    opened.onupgradeneeded = () => opened.transaction.abort();
    opened.onerror = () => reject(opened.error);
    opened.onsuccess = () => {
      const database = opened.result;
      const transaction = database.transaction(GAMEPLAY_STORE);
      const read = transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
      transaction.oncomplete = () => { database.close(); resolve(read.result); };
      transaction.onabort = () => { database.close(); reject(transaction.error); };
    };
  });
}, identity);

export async function paidVillageRecovery(page, identity, landmarks, knownLedger) {
  const ledger = knownLedger ?? await settlementLedger(page, identity);
  const {revision, receipts} = JSON.parse(ledger);
  const markers = await page.evaluate(async ({seed, landmarks}) => {
    const [{mountainV8Storage}, {NAVIGATION_LANDMARK_STORAGE_PREFIX}, {loadExploration}] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      import('/src/navigation00/navigation-observation-catalog.mjs'),
      import('/src/exploration-map.mjs'),
    ]);
    const storage = mountainV8Storage(localStorage);
    const saved = JSON.parse(storage.getItem(NAVIGATION_LANDMARK_STORAGE_PREFIX + seed));
    const map = loadExploration(storage, seed);
    if (saved?.version !== 1 || saved.seed !== seed || map.readOnly) throw Error('Village map save unavailable');
    return landmarks.map(id => {
      const marker = saved.marks.find(row => row.id === id && row.kind === 'institution');
      if (!marker || !map.has(marker.x, marker.z)) throw Error('Village map has no discovered landmark ' + id);
      return marker;
    });
  }, {seed: identity.seed, landmarks});
  return {ledgerSha256: createHash('sha256').update(ledger).digest('hex'), revision, markers,
    serviceReceipts: receipts.filter(({request}) => request.source === 'civ:commerce:action' ||
      request.source === 'civ:commerce:restock')};
}
