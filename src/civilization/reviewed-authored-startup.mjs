import { saveM2World } from '../manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { authoredTerrainSlotKey, authoredTerrainSlotRecord } from '../persistence.mjs';
import { readManual14ConstructionFence } from '../builder-assets/manual14-expanded-documents.mjs';
import { withReviewedSettlementStartup, withVillagePlacementOwner, reviewedSettlementReservationKey } from './placement-owner.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave, writeReviewedVillageSave } from './placement-save-repair.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { prepareReviewedAuthoredPlacementDraft } from './reviewed-authored-placement-proof.mjs';
import { commitReviewedAuthoredReceipts } from './reviewed-authored-receipts.mjs';
import { openReviewedAuthoredReadback, openReviewedAuthoredSource, reviewedAuthoredDescriptorVersion,
  reviewedAuthoredReceiptPins, reviewedAuthoredReservationVersion } from './reviewed-authored-source.mjs';
import { mountSettlementConstruction } from './settlement-materializer.mjs';
import { readCombinedVillagePlacementReceipt } from './service-placement.mjs';

const saveOptions = Object.freeze({ includePack3: true });

function prepareNativeSave(authoredTerrain, prepared) {
  const { seed } = authoredTerrain;
  const { construction } = prepared;
  if (construction.expandedSave) return { before: prepared.before, staged: construction.expandedSave };
  const before = { ...prepared.before, pack3: [null, null] };
  const draft = draftVillagePlacementStorage(seed, before);
  const descriptor = authoredTerrainSlotRecord(authoredTerrain);
  draft.setItem(authoredTerrainSlotKey(seed), descriptor);
  const layers = mountSettlementConstruction(construction.world, draft);
  if (!layers.manual14.placeMany(construction.manual14.entries).ok) return null;
  layers.pack5.layer.restore(construction.pack5);
  layers.pack5.save();
  if (!saveM2World(draft, construction.world, { select: false }).ok) return null;
  return { before, staged: readVillagePlacementSave(draft, seed, saveOptions), descriptor };
}

function writeReservedSave(storage, { seed, generator }, draft, isCurrent) {
  const key = authoredTerrainSlotKey(seed);
  const { before, staged, descriptor } = draft;
  if (Object.hasOwn(staged, 'constructionFence'))
    return writeReviewedVillageSave(storage, { seed, generator, before, staged }, { hasWriteAuthority: isCurrent });
  const current = storage.getItem(key);
  const observed = readVillagePlacementSave(storage, seed, saveOptions);
  // Only the pristine baseline may acquire the authored identity. One of its
  // two exact images must explain every key when resuming a staged write.
  if (current !== null && current !== descriptor || Object.entries(observed).some(([owner, records]) =>
    records.some((bytes, index) => bytes !== before[owner][index] && (current === null || bytes !== staged[owner][index]))))
    return false;
  const writer = {
    getItem: storage.getItem,
    setItem(name, bytes) {
      if (!isCurrent()) throw Error('Reviewed authored save authority expired');
      storage.setItem(name, bytes);
    },
    removeItem(name) {
      if (!isCurrent()) throw Error('Reviewed authored save authority expired');
      storage.removeItem(name);
    },
  };
  if (current === null) writer.setItem(key, descriptor);
  return isCurrent() && storage.getItem(key) === descriptor && writeReviewedVillageSave(writer, { seed, before, staged });
}

async function readReceiptPairs({ indexedDB, authoredTerrain, sources, isCurrent }) {
  const { seed, generator } = authoredTerrain;
  const pairs = await Promise.all(sources.map(async ({ site, sha256, placementSha256, roadSha256 = sha256, extensionPins = [] }) => {
    const scope = { seed, generator, site };
    const references = [villagePlacementReceiptReference(scope, placementSha256, 'placement'),
      villagePlacementReceiptReference(scope, roadSha256, 'road'),
      ...extensionPins.map(({ extension, sha256 }) => villagePlacementReceiptReference(scope, sha256, 'extension', extension))];
    const results = await Promise.all(references.map(reference => readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent })));
    if (!results.every((result, index) => result?.ok && result.replayed && result.receipt.revision === index + 1)) return null;
    const [placement, paving, ...extensions] = results.map(result => result.receipt);
    return { scope, placement, paving, extensions };
  }));
  return isCurrent() && pairs.every(Boolean) ? pairs : null;
}

export async function hasReviewedAuthoredReceiptPairs({ indexedDB, seed, generator, isCurrent }) {
  const sources = reviewedAuthoredReceiptPins(seed, generator);
  if (!sources || !isCurrent()) return false;
  return (await readReceiptPairs({ indexedDB, authoredTerrain: { seed, generator }, sources, isCurrent })) !== null;
}

/** Called before gameplay acquires its shared slot lock. */
export async function finishReviewedAuthoredStartup({ storage: raw, indexedDB, seed, generator, reservation, verifyCurrent, locks }) {
  const version = reviewedAuthoredReservationVersion(seed, generator, reservation);
  const storage = mountainV8Storage(raw), key = reviewedSettlementReservationKey(seed);
  const current = () => verifyCurrent() === true && storage.getItem(key) === reservation;
  if (!version || !current()) return { ok: false, state: 'startup-changed' };
  return withReviewedSettlementStartup(seed, async () => {
    if (!current()) return { ok: false, state: 'startup-changed' };
    const input = await openReviewedAuthoredSource(seed, generator, version);
    const prepared = await prepareReviewedAuthoredPlacementDraft({ ...input, isCurrent: current });
    const draft = prepared && prepareNativeSave(input.authoredTerrain, prepared);
    if (!draft) return { ok: false, state: 'unverified-authored-source' };
    const verifyWriteAuthority = identity => current() && identity.seed === seed && identity.generator === generator &&
      (identity.site === undefined || input.sources.some(({ site }) => site === identity.site));
    const world = { storage: raw, scope: { seed, generator }, isolated: true, verifyWriteAuthority, locks };
    const written = await withVillagePlacementOwner(world, owner => {
      const isCurrent = () => owner.isCurrent() && owner.read().state === 'empty';
      return { ok: isCurrent() && writeReservedSave(storage, input.authoredTerrain, draft, isCurrent), state: 'authored-save-conflict' };
    });
    if (!written.ok) return written;
    const receipts = await commitReviewedAuthoredReceipts({ ...input, storage: raw, indexedDB, verifyWriteAuthority, locks, prepared });
    if (!receipts.ok) return receipts;
    return withVillagePlacementOwner(world, async owner => {
      const isCurrent = () => owner.isCurrent() && owner.read().state === 'empty';
      const pairs = await readReceiptPairs({ ...input, indexedDB, isCurrent });
      if (!pairs || !isCurrent()) return { ok: false, state: 'authored-receipts-unverified' };
      storage.removeItem(key);
      if (storage.getItem(key) !== null) return { ok: false, state: 'startup-reservation-retained' };
      return { ok: true, state: 'complete', authoredTerrain: input.authoredTerrain };
    });
  }, locks);
}

/** Resolve a bound slot on cold startup without ever replaying physical writes. */
export async function openReadyReviewedAuthoredSlot({ storage: raw, indexedDB, seed, generator, isCurrent,
  worldStorage = mountainV8Storage(raw) }) {
  const storage = worldStorage;
  const key = authoredTerrainSlotKey(seed), descriptor = storage.getItem(key);
  if (descriptor === null || !isCurrent()) return null;
  const version = reviewedAuthoredDescriptorVersion(seed, generator, descriptor);
  if (!version) return null;
  const input = await openReviewedAuthoredReadback(seed, generator, version);
  if (!input || descriptor !== authoredTerrainSlotRecord(input.authoredTerrain)) return null;
  if (input.expandedConstruction &&
      readManual14ConstructionFence(mountainV8Storage(raw).getItem(key), { seed, generator })?.legacyAuthoredTerrain !== descriptor)
    return null;
  const current = () => isCurrent() && storage.getItem(key) === descriptor &&
    storage.getItem(reviewedSettlementReservationKey(seed)) === null;
  const pairs = await readReceiptPairs({ ...input, indexedDB, isCurrent: current });
  return pairs && current() ? { authoredTerrain: input.authoredTerrain, pairs } : null;
}
