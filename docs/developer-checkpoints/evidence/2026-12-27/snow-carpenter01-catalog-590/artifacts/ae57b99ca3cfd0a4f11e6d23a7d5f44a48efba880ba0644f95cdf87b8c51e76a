import { mountainV8Storage, V8_STORAGE_PREFIX } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { isWorldAscensionGenerator } from '../environment-ground.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../seeds.mjs';
import { isSettlementEarthworksSlot } from '../persistence.mjs';
import { villagePlacementSaveKeys } from './placement-save-repair.mjs';
import { fencedVillageWriteOrder } from './placement-recovery.mjs';
import { consecutiveVillageRoadStages, inspectVillagePlacementStage, isDerivedVillageRoadStage, MAX_VILLAGE_PLACEMENT_STAGE_LENGTH,
  openVillagePlacementStage, repairVillagePlacementStage, villagePlacementIncludesConstructionFence,
  villageCohortPlacementOutcome, villageExtensionPlacementOutcome,
  villagePlacementIncludesPack3, villagePlacementReceiptReference, villagePlacementReceiptRoute, villagePlacementStageExtension,
  villagePlacementStageScope, villageServicePlacementOutcome } from './placement-stage.mjs';

export const villagePlacementWitnessKey = seed => worldSlotKey(seed) + '-civ-placement-v1';
export const reviewedSettlementReservationKey = seed => worldSlotKey(seed) + '-civ-new-city-v1';
const placementLockName = (seed, isolated) =>
  'mythwrought-village-placement:' + (isolated ? V8_STORAGE_PREFIX : '') + worldSlotKey(seed);

// The pending startup can contain several site transactions. Serialize that
// sequence across tabs while each site still takes its own placement lock.
export function withReviewedSettlementStartup(seed, prepare, locks = globalThis.navigator?.locks) {
  if (!Number.isInteger(seed) || seed !== (seed | 0) || typeof locks?.request !== 'function')
    throw Error('World settlement startup lock unavailable');
  const name = 'mythwrought-settlement-startup:' + V8_STORAGE_PREFIX + worldSlotKey(seed);
  return locks.request(name, { mode: 'exclusive' }, lock => {
    if (lock?.name !== name || lock.mode !== 'exclusive') throw Error('World settlement startup lock unavailable');
    return prepare();
  });
}

// Keep the normal combined terrain session open under the same slot lock
// as the exclusive settlement writer. Existing stock tabs may share it.
export async function openCombinedVillagePlayLease({ storage, seed, exclusive = false, locks = globalThis.navigator?.locks }) {
  if (!Number.isInteger(seed) || seed !== (seed | 0) || typeof locks?.request !== 'function')
    throw Error('World save lock unavailable');
  const scope = mountainV8Storage(storage);
  const name = placementLockName(seed, true);
  const mode = exclusive ? 'exclusive' : 'shared';
  let close, ready, rejectReady, current = false;
  const opened = new Promise((resolve, reject) => { ready = resolve; rejectReady = reject; });
  const retired = new Promise(resolve => { close = resolve; });
  locks.request(name, { mode, ifAvailable: true }, async lock => {
    if (lock === null) throw Error('World placement is busy in another tab. Try again when it finishes.');
    if (lock.name !== name || lock.mode !== mode) throw Error('World save lock unavailable');
    if (scope.getItem(villagePlacementWitnessKey(seed)) !== null)
      throw Error('World settlement recovery is pending. Preserve this save until recovery completes.');
    if (scope.getItem(reviewedSettlementReservationKey(seed)) !== null)
      throw Error('New settlement preparation is pending. Reload to finish opening this world.');
    current = true;
    ready(Object.freeze({ seed, isCurrent: () => current, close() { current = false; close(); } }));
    await retired;
  }).catch(rejectReady);
  return opened;
}
const stageOutcomes = { cohort: villageCohortPlacementOutcome, service: villageServicePlacementOutcome,
  extension: villageExtensionPlacementOutcome };
const packedWitnessPrefix = 'mythwrought-civ-witness-gzip-v1:';
const pairedWitnessPrefix = 'mythwrought-civ-witness-pair-v1:';

function readWitnessPair(stored) {
  if (!stored?.startsWith(pairedWitnessPrefix)) return null;
  try {
    const pair = JSON.parse(stored.slice(pairedWitnessPrefix.length));
    return Object.keys(pair).length === 3 && ['placement', 'paving'].includes(pair.active) &&
      typeof pair.placement === 'string' && typeof pair.paving === 'string' ? pair : null;
  } catch { return null; }
}

const writeWitnessPair = pair => pairedWitnessPrefix + JSON.stringify(pair);
const uncompressWitness = bytes => bytes?.startsWith(packedWitnessPrefix) ? openPackedWitness(bytes) : bytes;

async function stageDigest(record) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(record));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function packWitness(record) {
  const compressed = new Blob([record]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(compressed).arrayBuffer());
  let encoded = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    encoded += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  const packed = packedWitnessPrefix + btoa(encoded);
  return packed.length < record.length ? packed : record;
}

async function openPackedWitness(stored) {
  try {
    if (stored.length > MAX_VILLAGE_PLACEMENT_STAGE_LENGTH) return stored;
    const bytes = Uint8Array.from(atob(stored.slice(packedWitnessPrefix.length)), character => character.charCodeAt(0));
    const decoded = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      .pipeThrough(new TextDecoderStream('utf-8', { fatal: true }));
    const reader = decoded.getReader();
    let record = '';
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return record;
      if (record.length + chunk.value.length > MAX_VILLAGE_PLACEMENT_STAGE_LENGTH) {
        await reader.cancel();
        return stored;
      }
      record += chunk.value;
    }
  } catch {
    return stored; // The normal stage verifier refuses malformed persisted records.
  }
}

// Scope the lock to the save slot, independently of the site and generator.
// The host attests ownership of any writer that cannot join this lock.
export async function withVillagePlacementOwner({ storage: raw, isolated, scope, verifyWriteAuthority,
  locks = globalThis.navigator?.locks, authoredTerrain } = {}, run) {
  const { seed, site, generator } = scope ?? {};
  if (!Number.isInteger(seed) || seed !== (seed | 0) || typeof isolated !== 'boolean' || !isWorldAscensionGenerator(generator) ||
      !raw || !['getItem', 'setItem', 'removeItem'].every(method => typeof raw[method] === 'function') ||
      typeof locks?.request !== 'function' || typeof verifyWriteAuthority !== 'function' || typeof run !== 'function')
    throw TypeError('Village placement owner requires a scoped host and exclusive writer');
  const storage = isolated ? mountainV8Storage(raw) : raw;
  if (isSettlementEarthworksSlot(storage, seed)) return { ok: false, state: 'earthworks-preview-only' };
  const name = placementLockName(seed, isolated);
  const witnessKey = villagePlacementWitnessKey(seed);
  const { base, manual14, pack2, pack3, pack5 } = villagePlacementSaveKeys(seed, { includePack3: true });
  const keys = new Set([...base, ...manual14, ...pack2, ...pack5]);
  const liveKeys = new Set([...keys, ...pack3]);
  const repairOptions = { authoredTerrain };
  return locks.request(name, { mode: 'exclusive', ifAvailable: true }, async lock => {
    if (lock === null) return { ok: false, state: 'busy' };
    if (lock?.name !== name || lock.mode !== 'exclusive') throw Error('Invalid village writer lock');
    let stored = storage.getItem(witnessKey);
    let pair = readWitnessPair(stored);
    let decoded = await uncompressWitness(pair ? pair[pair.active] : stored);
    const readWitness = () => {
      const bytes = storage.getItem(witnessKey);
      return bytes === stored ? decoded : bytes;
    };
    let activeSite = site;
    if (activeSite === undefined) {
      const pending = readWitness();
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
      const record = readWitness();
      return record === null ? { state: 'empty' } : { ...inspect(record), record };
    };
    const api = Object.freeze({
      isCurrent: current,
      read,
      async prepare(record, { pavingRecord } = {}) {
        requireCurrent();
        if (live) return { state: 'busy' };
        const existing = readWitness();
        const matchExisting = async existing => {
          if (existing !== record || pavingRecord !== undefined &&
              (pair?.active !== 'placement' || await uncompressWitness(pair.paving) !== pavingRecord))
            return { state: 'witness-conflict' };
          return read();
        };
        if (existing !== null) return matchExisting(existing);
        if (pavingRecord !== undefined && !consecutiveVillageRoadStages(record, pavingRecord, identity))
          return { state: 'unmatched-paving-stage' };
        const status = inspect(record, { preparing: true });
        if (status.state !== 'prior') return status;
        // Keep headroom for the native primary, backup and journal. The
        // original stage remains the receipt input and recovery authority.
        const pack = pavingRecord !== undefined || isDerivedVillageRoadStage(record) ||
          villagePlacementStageExtension(record).kind === 'extension' || villagePlacementIncludesPack3(record) ||
          villagePlacementIncludesConstructionFence(record);
        const packed = pack ? await packWitness(record) : record;
        if (await uncompressWitness(packed) !== record) throw Error('Village witness packing failed');
        let candidatePair = null;
        if (pavingRecord !== undefined) {
          const packedPaving = await packWitness(pavingRecord);
          if (await uncompressWitness(packedPaving) !== pavingRecord) throw Error('Village paving witness packing failed');
          candidatePair = { active: 'placement', placement: packed, paving: packedPaving };
        }
        const bytes = candidatePair ? writeWitnessPair(candidatePair) : packed;
        requireCurrent();
        if (live) return { state: 'busy' };
        const latest = readWitness();
        if (latest !== null) return matchExisting(latest);
        if (pack) {
          const refreshed = inspect(record, { preparing: true });
          if (refreshed.state !== 'prior') return refreshed;
        }
        storage.setItem(witnessKey, bytes);
        if (storage.getItem(witnessKey) !== bytes) throw Error('Village witness readback failed');
        stored = bytes;
        decoded = record;
        pair = candidatePair;
        return read();
      },
      async apply(writeNative, { resumeReviewed = false } = {}) {
        if (typeof writeNative !== 'function') throw TypeError('Expected native placement writer');
        if (writing || live) return { state: 'busy' };
        const staged = read();
        const fenced = staged.record && villagePlacementIncludesConstructionFence(staged.record);
        const exactPrefix = ['partial', 'journal-recoverable'].includes(staged.state);
        const pairedPlacement = pair?.active === 'placement' &&
          (exactPrefix || !fenced && staged.state === 'unknown-bytes');
        const reviewedExtension = !pair && staged.record && villagePlacementStageExtension(staged.record).kind === 'extension' &&
          exactPrefix;
        if (staged.state !== 'prior' && !(resumeReviewed && (pairedPlacement || reviewedExtension || fenced && exactPrefix))) return staged;
        const writerKeys = villagePlacementIncludesPack3(staged.record) ? liveKeys : keys;
        let fencedWrites, fencedIndex;
        if (fenced) {
          const { before, staged: target } = openVillagePlacementStage(staged.record, identity).stage;
          const groups = villagePlacementSaveKeys(seed, {
            includePack3: Object.hasOwn(target, 'pack3'), includeConstructionFence: true,
          });
          fencedWrites = fencedVillageWriteOrder(target).flatMap(owner => groups[owner].map((key, index) => ({
            key, prior: before[owner][index], next: target[owner][index],
          })).reverse()).filter(step => step.prior !== step.next);
          fencedIndex = fencedWrites.findIndex(step => storage.getItem(step.key) !== step.next);
        }
        const witnessBytes = storage.getItem(witnessKey);
        let activeWriter = true;
        const writerCurrent = () => activeWriter && storage.getItem(witnessKey) === witnessBytes && current();
        const assertWriter = () => {
          requireCurrent();
          if (!activeWriter || storage.getItem(witnessKey) !== witnessBytes)
            throw Error('Village placement writer is no longer active');
        };
        const assertWrite = (key, raw) => {
          if (fenced) {
            const step = fencedWrites[fencedIndex];
            if (!step || step.key !== key || raw !== step.next || storage.getItem(key) !== step.prior)
              throw Error('Fenced placement write is outside the exact staged prefix');
          } else if (!writerKeys.has(key))
            throw Error('Village placement write is outside the recorded save slot');
        };
        const acknowledgeWrite = (key, raw) => {
          if (!fenced) return;
          if (storage.getItem(key) !== raw) throw Error('Fenced placement writer readback differs');
          fencedIndex++;
        };
        const owner = Object.freeze({
          getItem: key => storage.getItem(key),
          ...(fenced && { isCurrent: writerCurrent }),
          setItem(key, value) {
            assertWriter();
            // The normal save acknowledges the already-selected world.
            if (key === SELECTED_SEED_KEY && value === String(seed) && storage.getItem(key) === value) return;
            assertWrite(key, value);
            storage.setItem(key, value);
            acknowledgeWrite(key, value);
          },
          removeItem(key) {
            assertWriter(); assertWrite(key, null); storage.removeItem(key); acknowledgeWrite(key, null);
          },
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
        const witnessBytes = storage.getItem(witnessKey);
        return repairVillagePlacementStage(storage, record, identity,
          () => current() && storage.getItem(witnessKey) === witnessBytes, { ...repairOptions, resumePartial: true });
      },
      async finalize(readCommittedReceipt, { repairWithReceipt = false } = {}) {
        if (typeof readCommittedReceipt !== 'function') throw TypeError('Expected the canonical UNI receipt owner');
        if (writing || live) return { ok: false, state: 'busy' };
        const { state, record } = read();
        const repairPending = repairWithReceipt && ['partial', 'journal-recoverable'].includes(state);
        if (state !== 'staged' && !repairPending) return { ok: false, state };
        const witnessBytes = storage.getItem(witnessKey);
        const stageCurrent = () => current() && storage.getItem(witnessKey) === witnessBytes;
        if (!repairPending) {
          const verified = repairVillagePlacementStage(storage, record, identity, stageCurrent, repairOptions);
          if (!verified.ok) return verified;
        }
        writing = true;
        try {
          const { kind, service, extension } = villagePlacementStageExtension(record);
          const reference = villagePlacementReceiptReference(identity, await stageDigest(record), kind, extension ?? service);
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
          if (!stageCurrent()) return { ok: false, state: 'stale-finalization' };
          if (repairPending) {
            const repaired = repairVillagePlacementStage(storage, record, identity, stageCurrent,
              { ...repairOptions, resumePartial: true });
            if (!repaired.ok) return repaired;
          }
          const latest = read();
          if (latest.state !== 'staged' || latest.record !== record) return { ok: false, state: 'stale-finalization' };
          requireCurrent();
          if (pair?.active === 'placement') {
            const pavingRecord = await uncompressWitness(pair.paving);
            if (!stageCurrent()) return { ok: false, state: 'stale-finalization' };
            if (!consecutiveVillageRoadStages(record, pavingRecord, identity) ||
                inspect(pavingRecord, { preparing: true }).state !== 'prior')
              return { ok: false, state: 'unmatched-paving-stage' };
            const nextPair = { ...pair, active: 'paving' };
            const bytes = writeWitnessPair(nextPair);
            storage.setItem(witnessKey, bytes);
            if (storage.getItem(witnessKey) !== bytes) throw Error('Village paving witness readback failed');
            stored = bytes;
            decoded = pavingRecord;
            pair = nextPair;
            return { ok: true, state: 'paving-pending', revision: receipt.revision };
          }
          storage.removeItem(witnessKey);
          if (storage.getItem(witnessKey) !== null) throw Error('Village witness finalization could not be verified');
          return { ok: true, state: 'finalized', revision: receipt.revision };
        } finally {
          writing = false;
        }
      },
      async pairedPlacement() {
        if (pair?.active !== 'placement') return null;
        const witness = stored, { record } = read();
        const pavingRecord = await uncompressWitness(pair.paving);
        if (!current() || storage.getItem(witnessKey) !== witness || !record ||
            !consecutiveVillageRoadStages(record, pavingRecord, identity)) return null;
        return { scope: { seed, generator, site: activeSite }, record, pavingRecord };
      },
      async pairedPaving() {
        if (pair?.active !== 'paving') return null;
        const road = read();
        if (!['prior', 'partial', 'journal-recoverable', 'staged'].includes(road.state)) return null;
        const witness = stored;
        const placement = await uncompressWitness(pair.placement);
        const reference = villagePlacementReceiptReference(identity, await stageDigest(placement), 'placement');
        if (!current() || storage.getItem(witnessKey) !== witness || read().state !== road.state)
          return { ok: false, state: 'stale-finalization' };
        if (!consecutiveVillageRoadStages(placement, road.record, identity))
          return { ok: false, state: 'unmatched-paving-stage' };
        return { ok: true, state: 'paving-pending', record: road.record, scope: { seed, generator, site: activeSite },
          precedingPlacementReference: reference };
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
          if (!liveKeys.has(key)) throw Error('Village live save is outside the recorded save slot');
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
export async function withReconciledVillageWorld({ seed, generator, readCommittedReceipt, repairWithReceipt = false,
  resumePairedPaving = false, ...options }, start) {
  if (typeof readCommittedReceipt !== 'function' || typeof start !== 'function')
    throw TypeError('Expected the canonical receipt owner and a world startup callback');
  return withVillagePlacementOwner({ ...options, scope: { seed, generator } }, async owner => {
    const { state } = owner.read();
    if (state === 'empty') return owner.startLiveWorld({ ok: true, state }, start);
    if (resumePairedPaving && state === 'prior') {
      const paving = await owner.pairedPaving();
      if (paving) return paving;
    }
    if (!repairWithReceipt) {
      const reopened = owner.repair();
      if (!reopened.ok) return reopened;
    }
    const resolved = await owner.finalize(readCommittedReceipt, { repairWithReceipt });
    if (!resolved.ok) {
      if (resumePairedPaving && resolved.state === 'receipt-unverified') return await owner.pairedPaving() ?? resolved;
      return resolved;
    }
    if (resumePairedPaving && resolved.state === 'paving-pending')
      return await owner.pairedPaving() ?? { ok: false, state: 'unmatched-paving-stage' };
    return owner.startLiveWorld(resolved, start);
  });
}
