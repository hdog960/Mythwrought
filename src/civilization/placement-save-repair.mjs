import { MANUAL14_STORAGE_PREFIX } from '../builder-assets/manual14-layer.mjs';
import { openM2World, planM2WorldChoice } from '../manual-biomes/m2-runtime-bridge.mjs';
import { BIOME_PROFILE_SUFFIX } from '../manual-biomes/profile-storage.mjs';
import { pack2StorageKey } from '../pack2-world.mjs';
import { pack5SidecarKey } from '../pack5-integration/sidecar-storage.mjs';
import { SAVE_BACKUP_SUFFIX, SAVE_JOURNAL_SUFFIX, saveWorldSafe } from '../persistence.mjs';
import { worldSlotKey } from '../seeds.mjs';
import { classifyVillagePlacementRecovery } from './placement-recovery.mjs';

function baseKeys(seed) {
  const primary = worldSlotKey(seed);
  return [primary, primary + SAVE_JOURNAL_SUFFIX, primary + SAVE_BACKUP_SUFFIX];
}

export function villagePlacementSaveKeys(seed) {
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
  };
}

export function readVillagePlacementSave(storage, seed) {
  return Object.fromEntries(Object.entries(villagePlacementSaveKeys(seed)).map(([owner, keys]) =>
    [owner, keys.map(key => storage.getItem(key))]));
}

// This repair handles the exact known base-journal interruption only. The
// caller must hold the authenticated lease for every writer in this scope.
// The existing owner does the canonical writes and no seed selection is made.
export function repairVillagePlacementSave(storage, { seed, before, staged, hasWriteAuthority } = {}) {
  if (!Number.isInteger(seed) || seed !== (seed | 0) || typeof hasWriteAuthority !== 'function')
    return { ok: false, state: 'invalid-request' };

  const inspect = () => classifyVillagePlacementRecovery(before, staged, readVillagePlacementSave(storage, seed)).state;
  const choice = planM2WorldChoice(String(seed));
  function reopen(source) {
    const result = openM2World(storage, choice);
    if (result.source !== source || result.mode !== 'four-regions' ||
        JSON.stringify(result.base.save()) !== staged.base[0]) throw Error('Village base readback does not match staging');
    const pack2 = result.world.pack2Snapshot();
    if (staged.pack2[0] === null ? pack2.cells.length > 0 : JSON.stringify(pack2) !== staged.pack2[0])
      throw Error('Village Pack 2 readback does not match staging');
    return result.base;
  }

  try {
    const state = inspect();
    if (state === 'staged') {
      reopen('primary');
      return { ok: true, state, repaired: false };
    }
    if (state !== 'journal-recoverable') return { ok: false, state };
    if (hasWriteAuthority(seed) !== true) return { ok: false, state: 'write-authority' };
    const base = reopen('journal');
    if (hasWriteAuthority(seed) !== true || inspect() !== 'journal-recoverable')
      return { ok: false, state: 'stale-repair' };
    const keys = baseKeys(seed);
    const writer = {
      getItem: key => storage.getItem(key),
      setItem(key, bytes) {
        const index = keys.indexOf(key);
        if (index < 0 || staged.base[index] !== bytes || hasWriteAuthority(seed) !== true)
          throw Error('Village repair write is outside the staged base owner');
        storage.setItem(key, bytes);
      },
    };
    const saved = saveWorldSafe(writer, base, { select: false });
    if (!saved.ok) return { ok: false, state: 'write-failed', observed: inspect() };
    if (inspect() !== 'staged') return { ok: false, state: 'readback-conflict' };
    reopen('primary');
    return { ok: true, state: 'staged', repaired: true };
  } catch {
    return { ok: false, state: 'owner-verification-failed' };
  }
}
