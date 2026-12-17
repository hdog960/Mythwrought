import { MANUAL14_STORAGE_PREFIX } from '../builder-assets/manual14-layer.mjs';
import { createPack3LiveBridge, matchesPack3OverlayGeneration, pack3OverlayKey,
  PACK3_OVERLAY_PREVIOUS_GOOD_SUFFIX } from '../builder-assets/pack3-live.mjs';
import { openM2World, planM2WorldChoice } from '../manual-biomes/m2-runtime-bridge.mjs';
import { BIOME_PROFILE_SUFFIX } from '../manual-biomes/profile-storage.mjs';
import { pack2StorageKey, savePack2LiveWorld } from '../pack2-world.mjs';
import { pack5SidecarKey } from '../pack5-integration/sidecar-storage.mjs';
import { authoredTerrainSlotKey, authoredTerrainSlotRecord, isSettlementEarthworksSlot, settlementEarthworksPlanKey,
  SAVE_BACKUP_SUFFIX, SAVE_JOURNAL_SUFFIX, saveWorldSafe } from '../persistence.mjs';
import { readManual14ConstructionFence } from '../builder-assets/manual14-expanded-store.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../seeds.mjs';
import { openManual14ConstructionWorldStorage } from './manual14-construction-world-storage.mjs';
import { classifyVillagePlacementRecovery, fencedVillageWriteOrder } from './placement-recovery.mjs';

function baseKeys(seed) {
  const primary = worldSlotKey(seed);
  return [primary, primary + SAVE_JOURNAL_SUFFIX, primary + SAVE_BACKUP_SUFFIX];
}

function pack3SaveKeys(seed) {
  const key = pack3OverlayKey(seed);
  return [key, key + PACK3_OVERLAY_PREVIOUS_GOOD_SUFFIX];
}

export function bindVillagePack3Save(storage, seed, recorded) {
  const keys = pack3SaveKeys(seed);
  const bytes = recorded ?? keys.map(key => storage.getItem(key));
  return { bytes, matches: saves => keys.every((key, index) => saves.getItem(key) === bytes[index]) };
}

export function isVillagePavingStage({ road, extension }) {
  return Array.isArray(road) || /^street--?\d+--?\d+--?\d+$/.test(extension ?? '');
}

export function villagePlacementSaveKeys(seed, { includePack3 = false, includeConstructionFence = false } = {}) {
  const base = baseKeys(seed);
  const profile = base[0] + BIOME_PROFILE_SUFFIX;
  const pack2 = pack2StorageKey(seed);
  const manual14 = MANUAL14_STORAGE_PREFIX + seed;
  const pack5 = pack5SidecarKey(seed);
  return {
    base,
    profile: [profile, profile + '-journal'],
    pack2: [pack2, pack2 + '-journal', pack2 + '-backup'],
    manual14: [manual14, manual14 + ':previous-good'],
    pack5: [pack5, pack5 + '.journal', pack5 + '.backup'],
    ...(includePack3 ? { pack3: pack3SaveKeys(seed) } : {}),
    ...(includeConstructionFence ? { constructionFence: [authoredTerrainSlotKey(seed)] } : {}),
  };
}

export function readVillagePlacementSave(storage, seed, options) {
  return Object.fromEntries(Object.entries(villagePlacementSaveKeys(seed, options)).map(([owner, keys]) =>
    [owner, keys.map(key => storage.getItem(key))]));
}

export function draftVillagePlacementStorage(seed, snapshot, authoredTerrain) {
  const bytes = new Map([[SELECTED_SEED_KEY, String(seed)]]);
  for (const [owner, keys] of Object.entries(villagePlacementSaveKeys(seed, placementKeyOptions(snapshot)))) {
    keys.forEach((key, index) => {
      const value = snapshot[owner][index];
      if (value !== null) bytes.set(key, value);
    });
  }
  if (authoredTerrain?.kind === 'settlement-earthworks-preview') {
    bytes.set(authoredTerrainSlotKey(seed), authoredTerrainSlotRecord(authoredTerrain));
    if (authoredTerrain.planBytes !== undefined) bytes.set(settlementEarthworksPlanKey(seed), authoredTerrain.planBytes);
  }
  return { getItem: key => bytes.get(key) ?? null, setItem: (key, value) => bytes.set(key, value),
    removeItem: key => bytes.delete(key) };
}

function placementKeyOptions(snapshot) {
  return { includePack3: Object.hasOwn(snapshot, 'pack3'), includeConstructionFence: Object.hasOwn(snapshot, 'constructionFence') };
}

function sameSnapshot(observed, expected) {
  return Object.entries(expected).every(([owner, slots]) => slots.every((raw, index) => observed[owner][index] === raw));
}

function writeFencedVillageSave(storage, stage, hasWriteAuthority, paving = isVillagePavingStage(stage)) {
  const { seed, generator, before, staged } = stage, options = placementKeyOptions(staged);
  const keys = villagePlacementSaveKeys(seed, options);
  const current = () => typeof hasWriteAuthority === 'function' && hasWriteAuthority(seed) === true;
  const observed = readVillagePlacementSave(storage, seed, options);
  const { state } = classifyVillagePlacementRecovery(before, staged, observed);
  if (!['prior', 'partial', 'journal-recoverable', 'staged'].includes(state) ||
      !readManual14ConstructionFence(staged.constructionFence[0], { seed, generator }) || !current()) return false;
  // Pre-Pack 3 roads may retain an empty unrecorded owner, with the same
  // protection during a fenced replay as in the original writer.
  const roof = !options.includePack3 && paving ? bindVillagePack3Save(storage, seed, [null, null]) : null;
  let expectedFence = observed.constructionFence[0];
  const canWrite = () => current() && (!roof || roof.matches(storage)) &&
    storage.getItem(keys.constructionFence[0]) === expectedFence;
  for (const owner of fencedVillageWriteOrder(staged)) {
    const group = keys[owner];
    for (let index = group.length - 1; index >= 0; index--) {
      const key = group[index], bytes = staged[owner][index], prior = storage.getItem(key);
      if (prior !== observed[owner][index] || !canWrite()) return false;
      if (prior === bytes) continue;
      if (bytes === null) storage.removeItem(key);
      else storage.setItem(key, bytes);
      if (storage.getItem(key) !== bytes) throw Error('Fenced settlement save readback failed');
      if (owner === 'constructionFence') expectedFence = bytes;
    }
  }
  return canWrite() && sameSnapshot(readVillagePlacementSave(storage, seed, options), staged);
}

// Publish a native draft whose complete stage has already been matched to the
// reviewed source. Every interrupted key must still match one of its two images.
export function writeReviewedVillageSave(storage, stage, { hasWriteAuthority } = {}) {
  const { seed, before, staged } = stage;
  if (isSettlementEarthworksSlot(storage, seed)) return false;
  const options = placementKeyOptions(staged);
  if (options.includeConstructionFence)
    return writeFencedVillageSave(storage, stage, hasWriteAuthority ?? (() => storage.isCurrent?.() === true));
  if (readManual14ConstructionFence(storage.getItem(authoredTerrainSlotKey(seed)))) return false;
  const roof = !options.includePack3 && isVillagePavingStage(stage) ? bindVillagePack3Save(storage, seed, [null, null]) : null;
  const sameRoof = () => !roof || roof.matches(storage);
  if (!sameRoof()) return false;
  const observed = readVillagePlacementSave(storage, seed, options);
  if (Object.entries(observed).some(([owner, values]) => values.some((bytes, index) =>
    bytes !== before[owner][index] && bytes !== staged[owner][index]))) return false;
  const keys = villagePlacementSaveKeys(seed, options);
  // Keep the original previous-good and journal ordering before each primary.
  for (const [owner, group] of Object.entries(keys)) {
    if (owner === 'profile') continue;
    for (let index = group.length - 1; index >= 0; index--) {
      const key = group[index], bytes = staged[owner][index], prior = storage.getItem(key);
      if (prior === bytes) continue;
      if (prior !== observed[owner][index] || !sameRoof()) return false;
      if (bytes === null) storage.removeItem(key);
      else storage.setItem(key, bytes);
      if (storage.getItem(key) !== bytes) throw Error('Reviewed settlement save readback failed');
    }
  }
  return sameRoof();
}

// The durable owner may also complete an interrupted Pack 2 or base journal
// when all construction sidecars already match the verified staging.
export function repairVillagePlacementSave(storage, { seed, generator, before, staged, hasWriteAuthority,
  resumePartial = false, paving = false, authoredTerrain } = {}) {
  if (!Number.isInteger(seed) || seed !== (seed | 0) || typeof hasWriteAuthority !== 'function')
    return { ok: false, state: 'invalid-request' };
  if (isSettlementEarthworksSlot(storage, seed)) return { ok: false, state: 'earthworks-preview-only' };

  const keyOptions = placementKeyOptions(staged ?? {});
  const { includePack3, includeConstructionFence } = keyOptions;
  const snapshot = () => readVillagePlacementSave(storage, seed, keyOptions);
  const inspect = () => classifyVillagePlacementRecovery(before, staged, snapshot()).state;
  const choice = planM2WorldChoice(String(seed));
  const roofKey = pack3OverlayKey(seed);
  function reopen(source, savedStorage, unrecordedRoof) {
    const readPort = includeConstructionFence ? openManual14ConstructionWorldStorage(savedStorage, {
      seed, generator, constructionFence: staged.constructionFence[0], manual14: staged.manual14,
    }) : savedStorage;
    const result = openM2World(readPort, choice, { authoredTerrain });
    if (result.source !== source || result.mode !== 'four-regions' ||
        JSON.stringify(result.base.save()) !== staged.base[0]) throw Error('Village base readback does not match staging');
    const pack2 = result.world.pack2Snapshot();
    if (staged.pack2[0] === null ? pack2.cells.length > 0 : JSON.stringify(pack2) !== staged.pack2[0])
      throw Error('Village Pack 2 readback does not match staging');
    if (includePack3 || unrecordedRoof !== null) {
      const expectedRoof = includePack3 ? staged.pack3[0] : unrecordedRoof;
      const readOnly = () => { throw Error('Village verification cannot write Pack 3'); };
      const roof = createPack3LiveBridge(result.world, {
        getItem: key => key === roofKey && !includePack3 ? unrecordedRoof : savedStorage.getItem(key),
        setItem: readOnly, removeItem: readOnly,
      });
      if (!matchesPack3OverlayGeneration(roof.runtime, expectedRoof))
        throw Error('Village Pack 3 readback does not match staging');
    }
    return result.world;
  }

  try {
    // Pre-Pack 3 witnesses remain byte-compatible. Check any since-placed
    // shaped construction against the candidate terrain before recovery.
    const unrecordedRoof = includePack3 ? null : storage.getItem(roofKey);
    const legacyPaving = paving && !includePack3 ? bindVillagePack3Save(storage, seed, [null, null]) : null;
    const roofStillCurrent = () => includePack3 || storage.getItem(roofKey) === unrecordedRoof &&
      (!legacyPaving || legacyPaving.matches(storage));
    const observed = snapshot();
    const { state, ownerStates } = classifyVillagePlacementRecovery(before, staged, observed);
    if (includeConstructionFence) {
      if (state === 'staged') {
        reopen('primary', storage, unrecordedRoof);
        return roofStillCurrent() && sameSnapshot(snapshot(), staged)
          ? { ok: true, state, repaired: false } : { ok: false, state: 'readback-conflict' };
      }
      if (!resumePartial || !['partial', 'journal-recoverable'].includes(state)) return { ok: false, state };
      if (hasWriteAuthority(seed) !== true) return { ok: false, state: 'write-authority' };
      const draft = draftVillagePlacementStorage(seed, staged);
      reopen('primary', { getItem: key => draft.getItem(key) }, unrecordedRoof);
      if (hasWriteAuthority(seed) !== true || !roofStillCurrent() || !sameSnapshot(snapshot(), observed))
        return { ok: false, state: 'stale-repair' };
      if (!writeFencedVillageSave(storage, { seed, generator, before, staged },
        seed => hasWriteAuthority(seed) && roofStillCurrent(), paving))
        return { ok: false, state: 'write-failed', observed: inspect() };
      reopen('primary', storage, unrecordedRoof);
      return roofStillCurrent() && sameSnapshot(snapshot(), staged)
        ? { ok: true, state: 'staged', repaired: true } : { ok: false, state: 'readback-conflict' };
    }
    if (readManual14ConstructionFence(storage.getItem(authoredTerrainSlotKey(seed)))) return { ok: false, state: 'unknown-bytes' };
    if (state === 'staged') {
      reopen('primary', storage, unrecordedRoof);
      return includePack3 || storage.getItem(roofKey) === unrecordedRoof
        ? { ok: true, state, repaired: false } : { ok: false, state: 'readback-conflict' };
    }
    // A completed legacy receipt can replay after later edits. A pending road
    // write still needs the source generation used when it was staged.
    if (legacyPaving && !legacyPaving.matches(storage)) return { ok: false, state: 'unknown-bytes' };
    const earlyInterrupt = resumePartial && state === 'partial' &&
      (ownerStates.base === 'prior' || ownerStates.base === 'staged-backup') &&
      (includePack3 ? ['manual14', 'pack5', 'pack3'] : ['manual14', 'pack5'])
        .every(owner => observed[owner].every((bytes, i) => bytes === staged[owner][i]));
    if (state !== 'journal-recoverable' && !earlyInterrupt) return { ok: false, state };
    if (hasWriteAuthority(seed) !== true) return { ok: false, state: 'write-authority' };
    const keyGroups = villagePlacementSaveKeys(seed, keyOptions);
    const expected = new Map(Object.entries(keyGroups).flatMap(([owner, keys]) =>
      keys.map((key, index) => [key, staged[owner][index]])));
    const world = earlyInterrupt ? reopen('primary', { getItem: key => expected.get(key) ?? null }, unrecordedRoof) :
      reopen('journal', storage, unrecordedRoof);
    if (hasWriteAuthority(seed) !== true || !roofStillCurrent() || JSON.stringify(snapshot()) !== JSON.stringify(observed))
      return { ok: false, state: 'stale-repair' };
    const keys = new Set(keyGroups.base);
    // The normal combined writer saves Pack 2 before base terrain. A known
    // backup or journal prefix must finish through that same Pack 2 writer.
    const resumePack2 = earlyInterrupt && ['prior', 'staged-prefix'].includes(ownerStates.pack2) &&
      observed.pack2.some((bytes, i) => bytes !== staged.pack2[i]);
    if (resumePack2) keyGroups.pack2.forEach(key => keys.add(key));
    const writer = {
      getItem: key => storage.getItem(key),
      setItem(key, bytes) {
        if (!keys.has(key) || expected.get(key) !== bytes || hasWriteAuthority(seed) !== true || !roofStillCurrent())
          throw Error('Village repair write is outside the verified staged owner bytes');
        storage.setItem(key, bytes);
      },
    };
    if (resumePack2 && !savePack2LiveWorld(writer, world).ok)
      return { ok: false, state: 'write-failed', observed: inspect() };
    const saved = saveWorldSafe(writer, world.base, { select: false });
    if (!saved.ok) return { ok: false, state: 'write-failed', observed: inspect() };
    if (!roofStillCurrent() || inspect() !== 'staged') return { ok: false, state: 'readback-conflict' };
    reopen('primary', storage, unrecordedRoof);
    return { ok: true, state: 'staged', repaired: true };
  } catch {
    return { ok: false, state: 'owner-verification-failed' };
  }
}
