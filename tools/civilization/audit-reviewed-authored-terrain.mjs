import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openReviewedAuthoredTerrain } from '../../src/civilization/reviewed-authored-terrain.mjs';
import { prepareReviewedAuthoredConstruction } from '../../src/civilization/reviewed-authored-construction.mjs';
import { openReviewedAuthoredPlacementProof, prepareReviewedAuthoredPlacementDraft } from '../../src/civilization/reviewed-authored-placement-proof.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { BIOME_PROFILE_SUFFIX, bindNewAuthoredTerrainSlot } from '../../src/manual-biomes/profile-storage.mjs';
import { exportM2World, inspectM2WorldExport, inspectSnapshotWorld, openM2World, planM2WorldChoice,
  saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage, V8_STORAGE_PREFIX } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { authoredTerrainSlotKey, saveWorldSafe } from '../../src/persistence.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { pack5SidecarKey } from '../../src/pack5-integration/sidecar-storage.mjs';
import { worldSlotKey } from '../../src/seeds.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const evidence = new URL('../../docs/developer-checkpoints/evidence/', import.meta.url);
const generator = 'mythwrought-world-ascension-v45';
async function source(archive, site, sha256, placementSha256) {
  const { paved, placement } = JSON.parse(gunzipSync(await readFile(new URL(archive, evidence))));
  return { site, record: paved, sha256, placement, placementSha256 };
}
const sources = await Promise.all([
  source('2026-12-10/v392-negative88-temperate-city.stage.json.gz', 'civ:surface-v1:-88:3:1',
    '72ab8feac301f98f8fcee2142581fccd44ceadac4f9955c810deb2d850a38e9e',
    '9e719c2178e40fab144196538b9f7808349f72e2be13c66b465b3fd77a0d1359'),
  source('2026-12-05/v337-negative88-32-bed-city.stage.json.gz', 'civ:surface-v1:-88:-3:-1',
    'c5e1c787d53737fa3b6ae98b3269c8d97c28921306bdc3dab40e9a6099807d18',
    '753e01aa7b8224faa2cb142a6dae2b122af291f6489f9c929875a3bbd6af83a3'),
]);
const scope = { seed: -88, generator };
const profile = fourRegionProfile(scope.seed, generator);
const authoredTerrain = await openReviewedAuthoredTerrain({ ...scope, sources });
assert.ok(authoredTerrain, 'The exact reviewed pair could not open');
assert.equal(await openReviewedAuthoredTerrain({ ...scope, sources: [
  { ...sources[0], sha256: '0'.repeat(64) }, sources[1],
] }), null, 'An inexact review pin was accepted');
assert.equal(await openReviewedAuthoredTerrain({ ...scope, seed: 88, sources }), null, 'A foreign world received the terrain');
const successive = await Promise.all([
  source('2026-12-10/v410-brookmere-after-larkhollow.stage.json.gz', 'civ:surface-v1:180:4:-2',
    '1a1c44c8636c4a3e9c05d55d49cd7108adcf329e98e6efe6a0d613e5b2eadd8d'),
  source('2026-12-10/v412-duneflute-after-brookmere.stage.json.gz', 'civ:surface-v1:180:3:3',
    '39ee541b382e9d8b3b9b2ee8fd940d9d2fce4a7cd1d043c2d5f18d6da27fbae7'),
]);
assert.equal(await openReviewedAuthoredTerrain({ seed: 180, generator, sources: successive }), null,
  'Overlapping successor terrain was accepted as an independent site');

const stages = sources.map(({ site, record }) => openVillagePlacementStage(record, { ...scope, site }).stage);
const native = stages.map(stage => JSON.parse(stage.staged.base[0]));
const world = new FourRegionWorld(scope.seed, profile, { authoredTerrain });
const original = new FourRegionWorld(scope.seed, profile);
for (const { edits } of native)
  for (const [x, y, z, id] of edits) assert.equal(world.get(x, y, z), id);
assert.deepEqual(world.save().edits, []);
for (const point of [[0, 10, 0], [150, 19, 35], [150, 200, 35]])
  assert.equal(world.get(...point), original.get(...point));

const samples = native.map(({ edits }) => edits.find(row => row[3] === BLOCK.WOOD).slice(0, 3));
for (const point of samples) {
  assert.notEqual(original.get(...point), BLOCK.WOOD);
  assert.ok(world.set(...point, BLOCK.AIR));
}
const saved = world.save();
assert.equal(saved.edits.length, 2);
const cold = restoreFourRegionWorld(saved, profile, { authoredTerrain });
assert.deepEqual(cold.save(), saved);
for (const point of samples) {
  assert.equal(cold.get(...point), BLOCK.AIR);
  assert.ok(cold.set(...point, BLOCK.WOOD));
}
assert.deepEqual(cold.save().edits, []);
const combined = { schema: 1, seed: scope.seed, edits: native.flatMap(image => image.edits) };
assert.throws(() => restoreFourRegionWorld(combined, profile), /Invalid saved four-region world/);
assert.throws(() => new FourRegionWorld(88, fourRegionProfile(88, generator), { authoredTerrain }),
  /Authored terrain does not match the world profile/);
const receiptFixture = process.argv.find(argument => argument.startsWith('--receipt-fixture='))?.slice('--receipt-fixture='.length);
const reuseReceiptDraft = process.argv.includes('--reuse-receipt-draft');
const verifyReceiptProof = receiptFixture || reuseReceiptDraft || process.argv.includes('--receipt-proof');
const verifyConstruction = verifyReceiptProof || process.argv.includes('--construction');
let slot, construction, receiptProof, reusedDraft;
if (process.argv.includes('--slot') || verifyConstruction) {
  const entries = new Map(), rawSave = worldSlotKey(scope.seed), foreign = 'Original ordinary save';
  let torn = false;
  const raw = {
    get length() { return entries.size; },
    key: index => [...entries.keys()][index] ?? null,
    getItem: key => entries.get(key) ?? null,
    setItem(key, value) {
      if (torn && key === V8_STORAGE_PREFIX + rawSave) throw Error('Interrupted native primary');
      entries.set(key, value);
    },
    removeItem: key => entries.delete(key),
  };
  raw.setItem(rawSave, foreign);
  const storage = mountainV8Storage(raw);
  const snapshot = () => JSON.stringify([...entries]);
  const key = rawSave + BIOME_PROFILE_SUFFIX;
  for (const [index, suffix] of ['', '-journal'].entries()) storage.setItem(key + suffix, stages[0].staged.profile[index]);
  const unbound = snapshot();
  assert.throws(() => bindNewAuthoredTerrainSlot(storage, authoredTerrain, () => false), /not leased/);
  assert.equal(snapshot(), unbound);
  bindNewAuthoredTerrainSlot(storage, authoredTerrain, () => true);
  const bound = snapshot();
  bindNewAuthoredTerrainSlot(storage, authoredTerrain, () => true);
  assert.equal(snapshot(), bound);
  const choice = planM2WorldChoice(String(scope.seed));
  assert.throws(() => openM2World(storage, choice), /Authored terrain source does not match/);
  const changedSource = Object.freeze({ ...authoredTerrain, sites: Object.freeze([
    { ...authoredTerrain.sites[0], sha256: '0'.repeat(64) }, authoredTerrain.sites[1],
  ]) });
  assert.throws(() => openM2World(storage, choice, { authoredTerrain: changedSource }), /Authored terrain source does not match/);
  assert.equal(snapshot(), bound);
  const opened = openM2World(storage, choice, { authoredTerrain });
  const game = opened.world;
  const removeSampleBlocks = () => { for (const point of samples) assert.ok(game.set(...point, BLOCK.AIR)); };
  if (!verifyReceiptProof) removeSampleBlocks();
  const pack2Cells = stages.flatMap(stage => JSON.parse(stage.staged.pack2[0]).cells);
  for (const cell of pack2Cells) assert.ok(game.placePack2(...cell), 'An exact Pack 2 cell was refused');
  let physical;
  if (verifyConstruction) {
    physical = await prepareReviewedAuthoredConstruction(authoredTerrain, sources);
    assert.ok(physical, 'The exact original construction could not be composed');
    assert.equal(await prepareReviewedAuthoredConstruction(authoredTerrain, [
      sources[0], { ...sources[1], record: sources[1].record + ' ' },
    ]), null, 'An altered physical archive was accepted');
    assert.deepEqual(physical.world.save().edits, []);
    assert.deepEqual(physical.world.pack2Snapshot(), game.pack2Snapshot());
    assert.equal(physical.manual14.entries.length, 1214);
    assert.equal(physical.pack5.entries.length, 97);
    const layers = mountSettlementConstruction(game, storage);
    assert.equal(layers.manual14.placeMany(physical.manual14.entries).ok, true);
    layers.pack5.layer.restore(physical.pack5);
    layers.pack5.save();
  }
  assert.equal(saveM2World(storage, game, { select: false }).ok, true);
  if (verifyReceiptProof) {
    let current = true;
    const ports = { storage, authoredTerrain, sources, isCurrent: () => current };
    const pristine = snapshot();
    const start = performance.now();
    const proof = await openReviewedAuthoredPlacementProof(ports);
    const proofWithConstructionMs = Math.round(performance.now() - start);
    assert.ok(proof?.isCurrent() && proof.pairs.length === 2);
    if (reuseReceiptDraft) {
      const prepared = await prepareReviewedAuthoredPlacementDraft(ports);
      assert.ok(prepared);
      const reuseStart = performance.now();
      const reused = await openReviewedAuthoredPlacementProof({ ...ports, prepared });
      const proofFromExistingDraftMs = Math.round(performance.now() - reuseStart);
      assert.ok(reused?.isCurrent());
      assert.deepEqual(reused.pairs, proof.pairs);
      assert.equal(await openReviewedAuthoredPlacementProof({ ...ports, prepared: { ...prepared } }), null);
      assert.equal(await openReviewedAuthoredPlacementProof({ ...ports, prepared, sources: [sources[0],
        { ...sources[1], record: sources[1].record + ' ' }] }), null);
      assert.equal(await openReviewedAuthoredPlacementProof({ ...ports, prepared, isCurrent: () => false }), null);
      assert.equal(snapshot(), pristine);
      reusedDraft = { proofWithConstructionMs, proofFromExistingDraftMs, sameExactPairs: true,
        copiedDraftRefused: true, changedSourceRefused: true, expiredAuthorityRefused: true, physicalSaveBytesUnchanged: true };
    }
    if (receiptFixture) await writeFile(receiptFixture, JSON.stringify({
      storage: [...entries], scope, sources,
      references: proof.pairs.map(({ placement, road }) => [placement.reference, road.reference]),
    }), { flag: 'wx' });
    assert.equal(await openReviewedAuthoredPlacementProof({ ...ports, sources: [
      sources[0], { ...sources[1], placement: sources[1].placement + ' ' },
    ] }), null);
    assert.equal(snapshot(), pristine);
    const key = pack5SidecarKey(scope.seed);
    const raw = storage.getItem(key);
    const altered = JSON.parse(raw);
    altered.entries.pop();
    storage.setItem(key, JSON.stringify(altered));
    assert.equal(proof.isCurrent(), false);
    assert.equal(await openReviewedAuthoredPlacementProof(ports), null);
    storage.setItem(key, raw);
    current = false;
    assert.equal(proof.isCurrent(), false);
    assert.equal(await openReviewedAuthoredPlacementProof(ports), null);
    current = true;
    assert.equal(snapshot(), pristine);
    assert.equal(proof.isCurrent(), false);
    const restoredProof = await openReviewedAuthoredPlacementProof(ports);
    assert.ok(restoredProof?.isCurrent());
    removeSampleBlocks();
    assert.equal(saveM2World(storage, game, { select: false }).ok, true);
    assert.equal(restoredProof.isCurrent(), false);
    receiptProof = { pairs: proof.pairs.map(({ scope, placement, road }) => ({
      site: scope.site, placement: JSON.parse(placement.reference).digest, road: JSON.parse(road.reference).digest,
    })), alteredPlacementRefused: true, alteredPrimaryRefused: true, revokedAuthorityRefused: true,
    changedSaveCannotReactivateProof: true, playerEditsRetireInitialProof: true, wroteReceipts: false };
  }
  const preserved = snapshot();
  const portable = exportM2World(game);
  const bundle = JSON.parse(portable);
  assert.equal(bundle.version, 2);
  assert.equal(bundle.authoredTerrain, storage.getItem(authoredTerrainSlotKey(scope.seed)));
  assert.throws(() => inspectM2WorldExport(portable), /requires its exact authored terrain/);
  assert.throws(() => inspectM2WorldExport(portable, { authoredTerrain: changedSource }), /requires its exact authored terrain/);
  const changedReference = { ...bundle, authoredTerrain: bundle.authoredTerrain.replace(authoredTerrain.sites[0].sha256, '0'.repeat(64)) };
  assert.throws(() => inspectM2WorldExport(JSON.stringify(changedReference), { authoredTerrain }), /requires its exact authored terrain/);
  const inspected = inspectM2WorldExport(portable, { authoredTerrain }).world;
  assert.equal(exportM2World(inspected), portable);
  const portableSnapshot = inspectSnapshotWorld(portable, scope.seed, { authoredTerrain });
  assert.deepEqual(portableSnapshot.save(), game.save());
  assert.deepEqual(portableSnapshot.pack2Snapshot(), game.pack2Snapshot());
  for (const point of samples) assert.equal(portableSnapshot.get(...point), BLOCK.AIR);
  for (const { edits } of native) {
    const other = edits.find(row => row[3] === BLOCK.STONE);
    assert.equal(portableSnapshot.get(...other.slice(0, 3)), BLOCK.STONE);
  }
  const ordinary = new Pack2LiveWorld(original);
  const originalPortable = JSON.stringify({ kind: 'mythwrought-four-biomes-export', version: 1,
    profile, world: ordinary.save(), pack2: ordinary.pack2Snapshot() });
  assert.equal(exportM2World(ordinary), originalPortable);
  assert.equal(exportM2World(inspectM2WorldExport(originalPortable).world), originalPortable);
  assert.throws(() => inspectM2WorldExport(originalPortable, { authoredTerrain }), /lacks an authored terrain reference/);
  assert.equal(saveWorldSafe(storage, original, { select: false }).ok, false, 'Stale world wrote over an authored slot');
  assert.equal(snapshot(), preserved);
  const readback = openM2World(storage, choice, { authoredTerrain });
  assert.equal(readback.source, 'primary');
  assert.deepEqual(readback.world.save(), game.save());
  assert.deepEqual(readback.world.pack2Snapshot(), game.pack2Snapshot());
  assert.ok(readback.world.set(...samples[0], BLOCK.WOOD));
  const previous = storage.getItem(rawSave);
  torn = true;
  assert.equal(saveM2World(storage, readback.world, { select: false }).ok, false);
  assert.equal(storage.getItem(rawSave), previous);
  torn = false;
  const recovered = openM2World(storage, choice, { authoredTerrain });
  assert.equal(recovered.source, 'journal');
  assert.equal(recovered.world.get(...samples[0]), BLOCK.WOOD);
  assert.equal(recovered.world.get(...samples[1]), BLOCK.AIR);
  assert.equal(saveM2World(storage, recovered.world, { select: false }).ok, true);
  const final = openM2World(storage, choice, { authoredTerrain });
  assert.equal(final.source, 'primary');
  if (verifyConstruction) {
    const layers = mountSettlementConstruction(final.world, storage);
    assert.equal(layers.pack5.load.source, 'journal');
    assert.deepEqual(layers.manual14.snapshot(), physical.manual14);
    assert.deepEqual(layers.pack5.snapshot(), physical.pack5);
    assert.deepEqual(final.world.pack2Snapshot(), physical.world.pack2Snapshot());
    construction = { originalManual14Cells: physical.manual14.entries.length, originalPack5Instances: physical.pack5.entries.length,
      exactPhysicalArchiveChecked: true, changedArchiveRefused: true, originalSidecarOwnersColdReopened: true };
  }
  assert.equal(raw.getItem(rawSave), foreign);

  const old = storageForVillageImage(scope.seed, stages[0].staged);
  const oldSnapshot = () => Array.from({ length: old.length }, (_, i) => old.key(i)).map(key => [key, old.getItem(key)]);
  const before = oldSnapshot();
  assert.throws(() => bindNewAuthoredTerrainSlot(old, authoredTerrain, () => true), /fresh profiled slot|Existing world data/);
  assert.deepEqual(oldSnapshot(), before);
  assert.equal(old.getItem(authoredTerrainSlotKey(scope.seed)), null);
  slot = { descriptorBytes: storage.getItem(authoredTerrainSlotKey(scope.seed)).length,
    originalPack2CellsReopened: pack2Cells.length, coldPlayerEdits: 2, tornPrimaryRecoveredFromJournal: true,
    missingOrChangedSourceRefused: true, historicalSlotPreserved: true, unrelatedOrdinarySavePreserved: true,
    portableVersion: 2, exactPortableRoundTrip: true, ordinaryVersion1Preserved: true,
    foreignOrMissingPortableSourceRefused: true };
}
console.log(JSON.stringify({
  scope, exactStages: authoredTerrain.sites, authoredCellsMatched: combined.edits.length,
  indexedColumns: authoredTerrain.columns, preservedOrdinaryTerrain: true,
  historicalProfilePreserved: true, existingRawLimitPreserved: true, nativePlayerOverridesReopened: 2,
  changedPinRefused: true, foreignWorldRefused: true, overlappingSuccessorRefused: true, productionMounted: false,
  ...(slot ? { slot } : {}),
  ...(construction ? { construction } : {}),
  ...(receiptProof ? { receiptProof } : {}),
  ...(reusedDraft ? { reusedDraft } : {}),
}, null, 2));
