import assert from 'node:assert/strict';

export function nativeJournalDatabases({abortPut = () => false, readPage = ({rows}) => rows} = {}) {
  // Model only IndexedDB requests and committed rows. The real stock owner,
  // checkpoint store, GI2 reducer and Adventure planner perform every write.
  const databases = new Map();
  const lookup = value => {
    const request = {result: structuredClone(value)};
    queueMicrotask(() => request.onsuccess?.());
    return request;
  };
  return {databases, indexedDB: {open(name) {
    if (!databases.has(name)) databases.set(name, new Map());
    const tables = databases.get(name);
    const request = {result: {close() {}, transaction(names, _mode, options) {
      const writes = [];
      let aborted = false;
      const tx = {durability: options?.durability, abort() {aborted = true;}, objectStore(storeName) {
        assert.ok([names].flat().includes(storeName));
        if (!tables.has(storeName)) tables.set(storeName, new Map());
        const store = tables.get(storeName);
        return {
          get: key => lookup(store.get(JSON.stringify(key))),
          put: (value, key) => {
            if (abortPut(name, storeName, key, value)) aborted = true;
            writes.push(() => store.set(JSON.stringify(key), structuredClone(value)));
          },
          add: (value, key) => writes.push(() => {
            const encoded = JSON.stringify(key);
            assert.equal(store.has(encoded), false);
            store.set(encoded, structuredClone(value));
          }),
          getAll: ({lower, upper}, count) => {
            const rows = [...store.entries()].flatMap(([key, value]) => {
              const [slot, id] = JSON.parse(key);
              return slot === lower[0] && id >= lower[1] && id <= upper[1] ? [value] : [];
            }).slice(0, count);
            return lookup(readPage({tx, mode: _mode, lower, upper, count, rows}));
          },
        };
      }};
      setImmediate(() => {
        if (aborted) {tx.onabort(); return;}
        for (const write of writes) write();
        tx.oncomplete();
      });
      return tx;
    }}};
    queueMicrotask(() => request.onsuccess());
    return request;
  }}};
}
