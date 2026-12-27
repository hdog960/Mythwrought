export async function readOrdinaryServiceLedger(page, identity, ownerGeneration) {
  return page.evaluate(async ({ identity, ownerGeneration }) => {
    const [{ combinedVillagePlacementScope }, { GAMEPLAY_DB, GAMEPLAY_STORE }, { V8_STORAGE_PREFIX }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    ]);
    const { worldId, profileId, generation } = ownerGeneration ?
      { worldId: 'world:' + identity.seed, profileId: identity.generator, generation: ownerGeneration } :
      combinedVillagePlacementScope(identity);
    return new Promise((resolve, reject) => {
      const opened = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
      opened.onerror = () => reject(opened.error);
      opened.onsuccess = () => {
        const database = opened.result;
        const transaction = database.transaction(GAMEPLAY_STORE);
        const read = transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
        transaction.oncomplete = () => { database.close(); resolve(read.result); };
        transaction.onabort = () => { database.close(); reject(transaction.error); };
      };
    });
  }, { identity, ownerGeneration });
}

export function readOrdinaryPlacementReceipts(page, identity) {
  return page.evaluate(async identity => {
    const [{ inspectCombinedVillagePlacement }, { readVillageCohortPlacements }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/placement-stage.mjs'),
    ]);
    const { receipt, placementSha256, pavedStageSha256 } = await inspectCombinedVillagePlacement({
      indexedDB, identity, isCurrent: () => true, includePaving: true,
    });
    return { placementSha256, pavedStageSha256, plots: readVillageCohortPlacements(receipt.request.evidence, receipt.outcome) };
  }, identity);
}
