import { saveM2World } from '../manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { authoredTerrainSlotKey, authoredTerrainSlotRecord } from '../persistence.mjs';
import { withReviewedSettlementStartup, withVillagePlacementOwner, reviewedSettlementReservationKey } from './placement-owner.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave, writeReviewedVillageSave } from './placement-save-repair.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { prepareReviewedAuthoredConstruction } from './reviewed-authored-construction.mjs';
import { commitReviewedAuthoredReceipts } from './reviewed-authored-receipts.mjs';
import { openReviewedAuthoredReadback, openReviewedAuthoredSource, reviewedAuthoredReceiptPins,
  reviewedAuthoredReservationValue } from './reviewed-authored-source.mjs';
import { readReviewedAuthoredStage } from './reviewed-authored-terrain.mjs';
import { mountSettlementConstruction } from './settlement-materializer.mjs';
import { readCombinedVillagePlacementReceipt } from './service-placement.mjs';

const saveOptions = Object.freeze({ includePack3: true });

async function prepareNativeSave(authoredTerrain, sources) {
  const { seed, generator } = authoredTerrain;
  const { site, placement, placementSha256 } = sources[0];
  const original = await readReviewedAuthoredStage({ seed, generator, site, record: placement, sha256: placementSha256 });
  if (!original) return null;
  const before = { ...original.before, pack3: [null, null] };
  const draft = draftVillagePlacementStorage(seed, before);
  const descriptor = authoredTerrainSlotRecord(authoredTerrain);
  draft.setItem(authoredTerrainSlotKey(seed), descriptor);
  const construction = await prepareReviewedAuthoredConstruction(authoredTerrain, sources);
  if (!construction) return null;
  const layers = mountSettlementConstruction(construction.world, draft);
  if (!layers.manual14.placeMany(construction.manual14.entries).ok) return null;
  layers.pack5.layer.restore(construction.pack5);
  layers.pack5.save();
  if (!saveM2World(draft, construction.world, { select: false }).ok) return null;
  return { before, staged: readVillagePlacementSave(draft, seed, saveOptions), descriptor };
}

function writeReservedSave(storage, seed, draft, isCurrent) {
  const key = authoredTerrainSlotKey(seed);
  const { before, staged, descriptor } = draft;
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
  const pairs = await Promise.all(sources.map(async ({ site, sha256, placementSha256 }) => {
    const scope = { seed, generator, site };
    const references = [villagePlacementReceiptReference(scope, placementSha256, 'placement'),
      villagePlacementReceiptReference(scope, sha256, 'road')];
    const results = await Promise.all(references.map(reference => readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent })));
    if (!results.every((result, index) => result?.ok && result.replayed && result.receipt.revision === index + 1)) return null;
    return { scope, placement: results[0].receipt, paving: results[1].receipt };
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
  const expected = reviewedAuthoredReservationValue(seed, generator);
  const storage = mountainV8Storage(raw), key = reviewedSettlementReservationKey(seed);
  const current = () => verifyCurrent() === true && storage.getItem(key) === reservation;
  if (!expected || reservation !== expected || !current()) return { ok: false, state: 'startup-changed' };
  return withReviewedSettlementStartup(seed, async () => {
    if (!current()) return { ok: false, state: 'startup-changed' };
    const input = await openReviewedAuthoredSource(seed, generator);
    const draft = await prepareNativeSave(input.authoredTerrain, input.sources);
    if (!draft) return { ok: false, state: 'unverified-authored-source' };
    const verifyWriteAuthority = identity => current() && identity.seed === seed && identity.generator === generator &&
      (identity.site === undefined || input.sources.some(({ site }) => site === identity.site));
    const world = { storage: raw, scope: { seed, generator }, isolated: true, verifyWriteAuthority, locks };
    const written = await withVillagePlacementOwner(world, owner => {
      const isCurrent = () => owner.isCurrent() && owner.read().state === 'empty';
      return { ok: isCurrent() && writeReservedSave(storage, seed, draft, isCurrent), state: 'authored-save-conflict' };
    });
    if (!written.ok) return written;
    const receipts = await commitReviewedAuthoredReceipts({ ...input, storage: raw, indexedDB, verifyWriteAuthority, locks });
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
export async function openReadyReviewedAuthoredSlot({ storage: raw, indexedDB, seed, generator, isCurrent }) {
  const storage = mountainV8Storage(raw);
  const key = authoredTerrainSlotKey(seed), descriptor = storage.getItem(key);
  if (descriptor === null || !isCurrent()) return null;
  const input = await openReviewedAuthoredReadback(seed, generator);
  if (!input || descriptor !== authoredTerrainSlotRecord(input.authoredTerrain)) return null;
  const current = () => isCurrent() && storage.getItem(key) === descriptor &&
    storage.getItem(reviewedSettlementReservationKey(seed)) === null;
  const pairs = await readReceiptPairs({ ...input, indexedDB, isCurrent: current });
  return pairs && current() ? { authoredTerrain: input.authoredTerrain, pairs } : null;
}
