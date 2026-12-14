import assert from 'node:assert/strict';

export async function readCheckpointLifecycle(page, seed) {
  const observation = page.evaluate(async seed => {
    const [{ openCheckpointStore }, { persistWorldGameMode }, { openSelectedDuplicativeSlot, selectDuplicativeSeed }, { prefixedStorage }] =
      await Promise.all([import('/src/duplicative-rpg/checkpoint-store.mjs'), import('/src/duplicative-rpg/game-mode.mjs'),
        import('/src/duplicative-rpg/stock-world-slots.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
    const checkpointName = 'mythwrought-duplicative-rpg-checkpoints-v1';
    const fixtureName = 'mythwrought-qualification-temporal-blocked';
    const marker = 'original marker bytes';
    const names = () => indexedDB.databases().then(rows => rows.map(({name}) => name));
    const before = await names();
    if (before.includes(checkpointName) || before.includes(fixtureName))
      throw Error('Checkpoint lifecycle requires a disposable profile without preexisting temporal databases');

    const requestResult = request => new Promise((resolve, reject) => {
      request.addEventListener('success', () => resolve(request.result), { once: true });
      request.addEventListener('error', () => reject(request.error), { once: true });
    });
    const refused = operation => operation.then(() => null, error => error.message);
    const observedFactory = (events, open, onTerminal = () => {}) => ({open(name, version) {
      const request = open(name, version);
      request.addEventListener('blocked', ({oldVersion, newVersion}) => events.push(['blocked', oldVersion, newVersion]));
      request.addEventListener('upgradeneeded', ({oldVersion, newVersion}) => {
        events.push(['upgradeneeded', oldVersion, newVersion]);
        request.transaction.addEventListener('abort', () => events.push(['transaction-abort']), { once: true });
      });
      request.addEventListener('error', () => {
        events.push(['error', request.error.name]);
        onTerminal();
      });
      request.addEventListener('success', () => {
        events.push(['success', request.result.version]);
        onTerminal();
      });
      return request;
    }});

    // Select an absent Duplicative save through the real slot owner without
    // changing the live RPG world's selection, mode sidecar or local storage.
    const rawStorage = prefixedStorage(sessionStorage, 'mythwrought-qualification-temporal-absent:');
    persistWorldGameMode(rawStorage, seed, 'duplicative-rpg');
    selectDuplicativeSeed(rawStorage, seed);
    const coldEvents = [];
    const coldFactory = observedFactory(coldEvents, (name, version) => indexedDB.open(name, version));
    const cold = { error: await refused(openSelectedDuplicativeSlot({ rawStorage, indexedDB: coldFactory })),
      databasePresent: (await names()).includes(checkpointName), events: coldEvents };

    const initial = indexedDB.open(fixtureName, 1);
    initial.onupgradeneeded = () => initial.result.createObjectStore('original').add(marker, 'exact');
    const blocker = await requestResult(initial);
    const blockedEvents = [];
    let finish;
    const terminal = new Promise(resolve => { finish = resolve; });
    // The production database is schema 1. Request version 2 only on this
    // isolated fixture to trigger a genuine IndexedDB blocked upgrade.
    const blockedFactory = observedFactory(blockedEvents,
      (name, version) => indexedDB.open(name, version + 1), finish);
    let blockedError;
    try {
      blockedError = await refused(openCheckpointStore(blockedFactory, fixtureName));
    } finally { blocker.close(); }
    await terminal;
    const surviving = await requestResult(indexedDB.open(fixtureName));
    try {
      const storedMarker = await requestResult(surviving.transaction('original').objectStore('original').get('exact'));
      return { offline: !navigator.onLine, cold,
        blocked: { error: blockedError, events: blockedEvents, version: surviving.version,
          stores: [...surviving.objectStoreNames], markerPreserved: storedMarker === marker } };
    } finally { surviving.close(); }
  }, seed);
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error('Timed out waiting for browser IndexedDB checkpoint lifecycle')), 30000);
  });
  try { return await Promise.race([observation, timeout]); }
  finally { clearTimeout(timer); }
}

export function verifyCheckpointLifecycle(proof) {
  assert.equal(proof.offline, true);
  assert.deepEqual(proof.cold, { error: 'Saved lifetime checkpoint is unavailable', databasePresent: false,
    events: [['upgradeneeded', 0, 1], ['transaction-abort'], ['error', 'AbortError']] });
  assert.deepEqual(proof.blocked, { error: 'Temporal database open blocked', version: 1, stores: ['original'],
    markerPreserved: true, events: [['blocked', 1, 2], ['upgradeneeded', 1, 2], ['transaction-abort'], ['error', 'AbortError']] });
}
