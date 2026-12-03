import { mountainV8Storage, V8_STORAGE_PREFIX } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../seeds.mjs';
import { villagePlacementSaveKeys } from './placement-save-repair.mjs';
import { inspectVillagePlacementStage, repairVillagePlacementStage } from './placement-stage.mjs';

export const villagePlacementWitnessKey = seed => worldSlotKey(seed) + '-civ-placement-v1';

// Scope the lock to the save slot, independently of the site and generator.
// The host attests ownership of any writer that cannot join this lock.
export async function withVillagePlacementOwner({ storage: raw, isolated, scope, verifyWriteAuthority,
  locks = globalThis.navigator?.locks } = {}, run) {
  const { seed, site, generator } = scope ?? {};
  if (!Number.isInteger(seed) || seed !== (seed | 0) || typeof isolated !== 'boolean' ||
      !raw || !['getItem', 'setItem', 'removeItem'].every(method => typeof raw[method] === 'function') ||
      typeof locks?.request !== 'function' || typeof verifyWriteAuthority !== 'function' || typeof run !== 'function')
    throw TypeError('Village placement owner requires a scoped host and exclusive writer');
  const identity = Object.freeze({ seed, site, generator, isolated });
  const storage = isolated ? mountainV8Storage(raw) : raw;
  const name = 'mythwrought-village-placement:' + (isolated ? V8_STORAGE_PREFIX : '') + worldSlotKey(seed);
  const witnessKey = villagePlacementWitnessKey(seed);
  const { base, manual14, pack2, pack5 } = villagePlacementSaveKeys(seed);
  const keys = new Set([...base, ...manual14, ...pack2, ...pack5]);
  return locks.request(name, { mode: 'exclusive', ifAvailable: true }, async lock => {
    if (lock === null) return { ok: false, state: 'busy' };
    if (lock?.name !== name || lock.mode !== 'exclusive') throw Error('Invalid village writer lock');
    let held = true, writing = false;
    const current = () => {
      if (held && verifyWriteAuthority(identity) !== true) held = false;
      return held;
    };
    const inspect = record => inspectVillagePlacementStage(storage, record, identity);
    const requireCurrent = () => {
      if (!current()) throw Error('Village placement authority expired');
    };
    const read = () => {
      requireCurrent();
      const record = storage.getItem(witnessKey);
      return record === null ? { state: 'empty' } : { ...inspect(record), record };
    };
    const api = Object.freeze({
      read,
      prepare(record) {
        requireCurrent();
        const existing = storage.getItem(witnessKey);
        if (existing !== null) return existing === record ? read() : { state: 'witness-conflict' };
        const status = inspect(record);
        if (status.state !== 'prior') return status;
        requireCurrent();
        storage.setItem(witnessKey, record);
        if (storage.getItem(witnessKey) !== record) throw Error('Village witness readback failed');
        return read();
      },
      async apply(writeNative) {
        if (typeof writeNative !== 'function') throw TypeError('Expected native placement writer');
        if (writing) return { state: 'busy' };
        const staged = read();
        if (staged.state !== 'prior') return staged;
        let activeWriter = true;
        const assertWriter = () => {
          requireCurrent();
          if (!activeWriter || storage.getItem(witnessKey) !== staged.record)
            throw Error('Village placement writer is no longer active');
        };
        const assertKey = key => {
          if (!keys.has(key))
            throw Error('Village placement write is outside the recorded save slot');
        };
        const owner = Object.freeze({
          getItem: key => storage.getItem(key),
          setItem(key, value) {
            assertWriter();
            // The normal save acknowledges the already-selected world.
            if (key === SELECTED_SEED_KEY && value === String(seed) && storage.getItem(key) === value) return;
            assertKey(key);
            storage.setItem(key, value);
          },
          removeItem(key) { assertWriter(); assertKey(key); storage.removeItem(key); },
        });
        writing = true;
        try {
          await writeNative(owner);
          return read();
        } finally {
          activeWriter = false;
          writing = false;
        }
      },
      repair() {
        if (writing) return { ok: false, state: 'busy' };
        const { state, record } = read();
        if (record === undefined) return { ok: false, state };
        return repairVillagePlacementStage(storage, record, identity,
          () => current() && storage.getItem(witnessKey) === record, { resumePartial: true });
      },
    });
    try {
      if (!current()) return { ok: false, state: 'write-authority' };
      return await run(api);
    } finally {
      held = false;
    }
  });
}
