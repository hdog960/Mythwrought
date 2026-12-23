import { authoredTerrainSlotKey, saveConstructionPair } from '../persistence.mjs';
import { MANUAL14_STORAGE_PREFIX } from './manual14-layer.mjs';
import {
  decodeManual14ExpandedDocument, encodeManual14ConstructionFence, encodeManual14ExpandedDocument,
  MANUAL14_EXPANDED_FORMAT, manual14ExpandedScope, prepareManual14LegacyPages, readManual14ConstructionFence,
  verifyManual14ExpandedDocument,
} from './manual14-expanded-documents.mjs';

export { fingerprintManual14Rows, readManual14ConstructionFence } from './manual14-expanded-documents.mjs';
const storagePorts = ['getItem', 'setItem', 'removeItem'];
const stale = 'Expanded Manual 1/4 authority changed. Reopen the world before editing.';

export function manual14ExpandedKeys(seed) {
  if (!Number.isSafeInteger(seed) || seed !== (seed | 0)) throw TypeError('Invalid expanded Manual 1/4 seed');
  const primary = MANUAL14_STORAGE_PREFIX + seed;
  return Object.freeze({ fence: authoredTerrainSlotKey(seed), primary, previousGood: primary + ':previous-good' });
}

export function hasManual14ExpandedImage(storage, seed) {
  const { primary, previousGood } = manual14ExpandedKeys(seed);
  const prefix = '{"state":{"format":"' + MANUAL14_EXPANDED_FORMAT + '"';
  return [primary, previousGood].some(key => storage.getItem(key)?.startsWith(prefix));
}

function verifyStorage(storage) {
  if (!storagePorts.every(method => typeof storage?.[method] === 'function'))
    throw TypeError('Expanded Manual 1/4 requires readback-capable storage');
}

const readImages = (storage, keys) => Object.freeze(Object.fromEntries(
  Object.entries(keys).map(([name, key]) => [name, storage.getItem(key)])));
const sameImages = (a, b) => a.fence === b.fence && a.primary === b.primary && a.previousGood === b.previousGood;

/** Prepare the legacy conversion without publishing any byte before the world receipt exists. */
export async function prepareManual14Expansion(storage, options) {
  verifyStorage(storage);
  const scope = manual14ExpandedScope(options), keys = manual14ExpandedKeys(scope.seed);
  const before = readImages(storage, keys);
  const { legacyAuthoredTerrain = null } = options;
  if (before.fence !== legacyAuthoredTerrain || readManual14ConstructionFence(before.fence, scope))
    throw Error('Original authored terrain changed before Manual 1/4 expansion');
  if (before.primary === null && before.previousGood !== null)
    throw Error('Missing legacy Manual 1/4 primary. Verify the previous-good image before expansion.');
  const pages = prepareManual14LegacyPages(before.primary, scope);
  prepareManual14LegacyPages(before.previousGood, scope);
  const primary = encodeManual14ExpandedDocument(scope, 0, { sources: [], pages });
  const view = await verifyManual14ExpandedDocument(primary, scope);
  const staged = Object.freeze({ fence: encodeManual14ConstructionFence(scope, legacyAuthoredTerrain),
    primary, previousGood: primary });
  if (!sameImages(readImages(storage, keys), before)) throw Error(stale);
  return Object.freeze({ keys, before, staged, view });
}

const refusal = (state, reason, fence = null, view = null) => Object.freeze({ state, reason, fence, view, writable: false });

/** Mount only a complete, authenticated image and retain read-only previous-good under corruption. */
export async function openManual14ExpandedStore(storage, options) {
  verifyStorage(storage);
  const scope = manual14ExpandedScope(options), keys = manual14ExpandedKeys(scope.seed);
  const { resolveSource, hasWriteAuthority } = options;
  let image;
  let fence;
  try {
    image = readImages(storage, keys);
    fence = readManual14ConstructionFence(image.fence, scope);
    if (!fence) {
      if (image.primary === null && image.previousGood !== null) throw Error('Missing Manual 1/4 legacy primary');
      prepareManual14LegacyPages(image.primary, scope);
      prepareManual14LegacyPages(image.previousGood, scope);
      return refusal('legacy', 'This world uses the original Manual 1/4 store');
    }
  } catch (error) {
    return refusal('refused', error.message);
  }

  let view;
  try {
    view = await verifyManual14ExpandedDocument(image.primary, scope, resolveSource);
  } catch (error) {
    try {
      const previous = await verifyManual14ExpandedDocument(image.previousGood, scope, resolveSource);
      if (!sameImages(readImages(storage, keys), image)) return refusal('refused', stale, fence);
      return refusal('previous-good', error.message, fence, previous);
    } catch {
      return refusal('refused', error.message, fence);
    }
  }
  try {
    if (!sameImages(readImages(storage, keys), image)) return refusal('refused', stale, fence);
  } catch (error) {
    return refusal('refused', error.message, fence);
  }
  try {
    const backup = decodeManual14ExpandedDocument(image.previousGood, scope);
    if (image.previousGood !== image.primary && backup.revision !== view.revision - 1)
      throw Error('Expanded Manual 1/4 previous-good generation differs');
  } catch (error) {
    return refusal('current-read-only', error.message, fence, view);
  }

  let protectedReason = null;
  let publishing = false;
  const candidates = new WeakMap();
  const owned = () => typeof hasWriteAuthority === 'function' && hasWriteAuthority() === true;

  function assertCurrent() {
    if (protectedReason) throw Error(protectedReason);
    try {
      if (!owned() || !sameImages(readImages(storage, keys), image)) throw Error(stale);
    } catch (error) {
      protectedReason = error.message;
      throw error;
    }
  }
  function remember(candidate, previous) {
    assertCurrent();
    if (view !== previous) throw Error(stale);
    candidates.set(candidate, previous);
    return candidate;
  }
  function prepareEdits(pages) {
    assertCurrent();
    return remember(view.prepareEdits(pages), view);
  }
  async function prepare(document) {
    assertCurrent();
    const previous = view;
    const raw = encodeManual14ExpandedDocument(scope, previous.revision + 1, document);
    return remember(await verifyManual14ExpandedDocument(raw, scope, resolveSource), previous);
  }

  function publish(candidate, { afterWrite } = {}) {
    if (publishing || candidates.get(candidate) !== view) return { ok: false, reason: stale };
    publishing = true;
    try {
      assertCurrent();
      const previous = image;
      candidates.delete(candidate);
      let firstBackupRead = true;
      const gate = () => {
        if (!owned() || storage.getItem(keys.fence) !== previous.fence) throw Error(stale);
      };
      const checkedStorage = {
        getItem(key) {
          const raw = storage.getItem(key);
          if (key === keys.previousGood && firstBackupRead) {
            firstBackupRead = false;
            if (raw !== previous.previousGood) throw Error(stale);
          }
          return raw;
        },
        setItem(key, raw) { gate(); storage.setItem(key, raw); },
        removeItem(key) { gate(); storage.removeItem(key); },
      };
      saveConstructionPair(checkedStorage, { key: keys.primary, backupKey: keys.previousGood,
        previous: previous.primary, next: candidate.raw, allowWritePrefix: true,
        staleSave: stale, backupMismatch: 'Expanded Manual 1/4 previous-good readback failed',
        primaryMismatch: 'Expanded Manual 1/4 primary readback failed',
        rollbackUnverified: 'Expanded Manual 1/4 rollback could not be verified. Reopen the world.',
        afterWrite() {
          gate();
          const result = afterWrite?.(candidate);
          if (result && typeof result.then === 'function') throw Error('Expanded Manual 1/4 publication must be synchronous');
          gate();
        },
      });
      image = Object.freeze({ fence: previous.fence, primary: candidate.raw, previousGood: previous.primary });
      view = candidate;
      return { ok: true, revision: view.revision, count: view.count };
    } catch (error) {
      try {
        if (error.rollbackVerified === false || !owned() || !sameImages(readImages(storage, keys), image))
          protectedReason = error.message;
      } catch { protectedReason = error.message; }
      return { ok: false, reason: error.message, ...(protectedReason && { reopenRequired: true }) };
    } finally { publishing = false; }
  }

  return Object.freeze({
    get state() { return protectedReason ? 'current-read-only' : 'current'; },
    get reason() { return protectedReason; },
    get writable() { return !protectedReason && owned(); },
    fence, get view() { return view; }, get revision() { return view.revision; },
    currentImages: () => image,
    get directory() { return view.directory; },
    readRows: key => view.readRows(key), readRow: at => view.readRow(at), readSourceRow: at => view.readSourceRow(at),
    prepareEdits, prepare, publish,
  });
}
