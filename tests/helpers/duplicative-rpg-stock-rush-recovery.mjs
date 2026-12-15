export function armRushCheckpointAbort(page, seed, cell, revision) {
  return page.evaluate(({seed, cell, revision}) => {
    const nativePut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      const request = nativePut.call(this, value, key);
      if (this.name !== 'heads' || this.transaction.db.name !== 'mythwrought-duplicative-rpg-checkpoints-v1' ||
          key !== String(seed)) return request;
      const {current, previous} = value;
      const pending = previous?.runtime?.pending;
      if (previous?.revision !== revision + 1 || current?.revision !== revision + 2 || current.runtime?.pending !== null ||
          pending?.ledger !== 'gi2:frontier-gathering' || pending.request?.source !== 'harvest:foraging:gleamstep-rush')
        return request;
      const observed = JSON.parse(pending.request.evidence).activity?.cell;
      if (!observed || cell.some((value, axis) => value !== observed[axis])) return request;
      IDBObjectStore.prototype.put = nativePut;
      const transaction = this.transaction;
      const {data: stagedBytes, ...stagedActive} = previous.state.active;
      const {data: attemptedBytes, ...attemptedActive} = current.state.active;
      const observation = {pending, stagedRevision: previous.revision, attemptedRevision: current.revision,
        stagedActive, attemptedActive, stagedBytes, attemptedBytes, aborted: false};
      window.__stockRushCheckpointAbort = observation;
      transaction.addEventListener('abort', () => { observation.aborted = true; }, {once: true});
      request.addEventListener('success', () => transaction.abort(), {once: true});
      return request;
    };
  }, {seed, cell, revision});
}

export function readRushCheckpointAbort(page) {
  return page.evaluate(async () => {
    const {stagedBytes, attemptedBytes, ...abort} = window.__stockRushCheckpointAbort;
    const hash = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      byte => byte.toString(16).padStart(2, '0')).join('');
    return {...abort, stagedSha256: await hash(stagedBytes), attemptedSha256: await hash(attemptedBytes)};
  });
}

export function readStockRushCheckpoint(page, seed) {
  return page.evaluate(async seed => {
    const {openCheckpointStore} = await import('/src/duplicative-rpg/checkpoint-store.mjs');
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1', {existingOnly: true});
    if (!store) throw Error('Stock rush checkpoint database is unavailable');
    try {
      const {revision, state, runtime} = await store.load(String(seed));
      const {data, ...active} = state.active;
      const activeSha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)),
        byte => byte.toString(16).padStart(2, '0')).join('');
      return {revision, original: state.identity, clock: state.clock, pending: runtime.pending, active, activeSha256};
    } finally { store.close(); }
  }, seed);
}
