import { mountainV8Storage, V8_STORAGE_PREFIX } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { isWorldAscensionGenerator } from '../environment-ground.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../seeds.mjs';
import { villagePlacementSaveKeys } from './placement-save-repair.mjs';
import { inspectVillagePlacementStage, repairVillagePlacementStage, villageCohortPlacementOutcome, villageExtensionPlacementOutcome,
  villagePlacementReceiptReference, villagePlacementReceiptRoute, villagePlacementStageExtension, villageServicePlacementOutcome,
  villagePlacementStageScope } from './placement-stage.mjs';

export const villagePlacementWitnessKey = seed => worldSlotKey(seed) + '-civ-placement-v1';
const stageOutcomes = { cohort: villageCohortPlacementOutcome, service: villageServicePlacementOutcome,
  extension: villageExtensionPlacementOutcome };

// Scope the lock to the save slot, independently of the site and generator.
// The host attests ownership of any writer that cannot join this lock.
export async function withVillagePlacementOwner({ storage: raw, isolated, scope, verifyWriteAuthority,
  locks = globalThis.navigator?.locks } = {}, run) {
  const { seed, site, generator } = scope ?? {};
  if (!Number.isInteger(seed) || seed !== (seed | 0) || typeof isolated !== 'boolean' || !isWorldAscensionGenerator(generator) ||
      !raw || !['getItem', 'setItem', 'removeItem'].every(method => typeof raw[method] === 'function') ||
      typeof locks?.request !== 'function' || typeof verifyWriteAuthority !== 'function' || typeof run !== 'function')
    throw TypeError('Village placement owner requires a scoped host and exclusive writer');
  const storage = isolated ? mountainV8Storage(raw) : raw;
  const name = 'mythwrought-village-placement:' + (isolated ? V8_STORAGE_PREFIX : '') + worldSlotKey(seed);
  const witnessKey = villagePlacementWitnessKey(seed);
  const { base, manual14, pack2, pack5 } = villagePlacementSaveKeys(seed);
  const keys = new Set([...base, ...manual14, ...pack2, ...pack5]);
  return locks.request(name, { mode: 'exclusive', ifAvailable: true }, async lock => {
    if (lock === null) return { ok: false, state: 'busy' };
    if (lock?.name !== name || lock.mode !== 'exclusive') throw Error('Invalid village writer lock');
    let activeSite = site;
    if (activeSite === undefined) {
      const pending = storage.getItem(witnessKey);
      if (pending !== null) {
        const discovered = villagePlacementStageScope(pending);
        if (!discovered) return { ok: false, state: 'invalid-stage' };
        if (discovered.seed !== seed || discovered.generator !== generator) return { ok: false, state: 'foreign-stage' };
        activeSite = discovered.site;
      }
    }
    const identity = Object.freeze({ seed, site: activeSite, generator, isolated });
    let held = true, writing = false, live = false;
    const current = () => {
      if (held && verifyWriteAuthority(identity) !== true) held = false;
      return held;
    };
    const inspect = (record, options) => inspectVillagePlacementStage(storage, record, identity, options);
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
        if (live) return { state: 'busy' };
        const existing = storage.getItem(witnessKey);
        if (existing !== null) return existing === record ? read() : { state: 'witness-conflict' };
        const status = inspect(record, { preparing: true });
        if (status.state !== 'prior') return status;
        requireCurrent();
        storage.setItem(witnessKey, record);
        if (storage.getItem(witnessKey) !== record) throw Error('Village witness readback failed');
        return read();
      },
      async apply(writeNative) {
        if (typeof writeNative !== 'function') throw TypeError('Expected native placement writer');
        if (writing || live) return { state: 'busy' };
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
        if (writing || live) return { ok: false, state: 'busy' };
        const { state, record } = read();
        if (record === undefined) return { ok: false, state };
        return repairVillagePlacementStage(storage, record, identity,
          () => current() && storage.getItem(witnessKey) === record, { resumePartial: true });
      },
      async finalize(readCommittedReceipt) {
        if (typeof readCommittedReceipt !== 'function') throw TypeError('Expected the canonical UNI receipt owner');
        if (writing || live) return { ok: false, state: 'busy' };
        const { state, record } = read();
        if (state !== 'staged') return { ok: false, state };
        const verified = repairVillagePlacementStage(storage, record, identity, current);
        if (!verified.ok) return verified;
        writing = true;
        try {
          const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(record));
          const digest = [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
          const { kind, service, extension } = villagePlacementStageExtension(record);
          const reference = villagePlacementReceiptReference(identity, digest, kind, extension ?? service);
          const { source, claim } = villagePlacementReceiptRoute(reference);
          requireCurrent();
          const result = await readCommittedReceipt(reference);
          const { receipt } = result ?? {};
          const request = receipt?.request;
          const outcomeMatches = typeof receipt?.outcome === 'string' && (receipt.outcome === reference ||
            receipt.outcome === stageOutcomes[kind ?? 'cohort']?.(reference, record));
          if (result?.ok !== true || result.replayed !== true || receipt?.claim !== claim ||
              request?.source !== source || request?.attemptId !== claim ||
              request?.evidence !== reference || !outcomeMatches ||
              !Number.isSafeInteger(receipt.revision) || receipt.revision < 1 ||
              !Number.isSafeInteger(request.expectedRevision) || request.expectedRevision < 0 ||
              receipt.revision !== request.expectedRevision + 1) return { ok: false, state: 'receipt-unverified' };
          const latest = read();
          if (latest.state !== 'staged' || latest.record !== record) return { ok: false, state: 'stale-finalization' };
          requireCurrent();
          storage.removeItem(witnessKey);
          if (storage.getItem(witnessKey) !== null) throw Error('Village witness finalization could not be verified');
          return { ok: true, state: 'finalized', revision: receipt.revision };
        } finally {
          writing = false;
        }
      },
      startLiveWorld(result, start) {
        requireCurrent();
        if (writing || live || storage.getItem(witnessKey) !== null)
          return { ok: false, state: 'startup-conflict' };
        // Only the selected world may be edited through this port. Original
        // native writers keep their primary, journal, backup and rollback.
        const requireLive = () => {
          requireCurrent();
          if (!live || storage.getItem(witnessKey) !== null)
            throw Error('Village live save is unavailable');
        };
        const write = key => {
          requireLive();
          if (!keys.has(key)) throw Error('Village live save is outside the recorded save slot');
        };
        const saves = Object.freeze({
          isCurrent: () => live && current() && storage.getItem(witnessKey) === null,
          getItem: key => storage.getItem(key),
          setItem(key, value) {
            if (key === SELECTED_SEED_KEY) {
              requireLive();
              if (value === String(seed) && storage.getItem(key) === value) return;
            }
            write(key);
            storage.setItem(key, value);
          },
          removeItem(key) { write(key); storage.removeItem(key); },
        });
        live = true;
        return start(result, saves);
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

// Run game startup while the host holds the same save-slot lock as placement.
// Recovering the physical save is sufficient only once UNI returns its receipt.
export async function withReconciledVillageWorld({ seed, generator, readCommittedReceipt, ...options }, start) {
  if (typeof readCommittedReceipt !== 'function' || typeof start !== 'function')
    throw TypeError('Expected the canonical receipt owner and a world startup callback');
  return withVillagePlacementOwner({ ...options, scope: { seed, generator } }, async owner => {
    const { state } = owner.read();
    if (state === 'empty') return owner.startLiveWorld({ ok: true, state }, start);
    const reopened = owner.repair();
    if (!reopened.ok) return reopened;
    const resolved = await owner.finalize(readCommittedReceipt);
    if (!resolved.ok) return resolved;
    return owner.startLiveWorld(resolved, start);
  });
}
