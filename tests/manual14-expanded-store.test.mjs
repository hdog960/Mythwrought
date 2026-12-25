import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {
  fingerprintManual14Rows, hasManual14ExpandedImage, manual14ExpandedKeys, openManual14ExpandedStore,
  prepareManual14Expansion, readManual14ConstructionFence,
} from '../src/builder-assets/manual14-expanded-store.mjs';
import { decodeManual14ExpandedDocument, encodeManual14ExpandedDocument } from '../src/builder-assets/manual14-expanded-documents.mjs';
import { createManual14ExpandedBridge, createManual14SavedBridge, MANUAL14_FORMAT, MANUAL14_EXPANDED_MAX_CELLS } from '../src/builder-assets/manual14-layer.mjs';
import { manual14ChunkKey } from '../src/builder-assets/manual14-mesh.mjs';
import { openManual14ConstructionWorldStorage } from '../src/civilization/manual14-construction-world-storage.mjs';
import { loadFourRegionWorld } from '../src/manual-biomes/profile-storage.mjs';
import { Pack2LiveWorld, savePack2LiveWorld } from '../src/pack2-world.mjs';
import { assertAuthoredTerrainSlot, authoredTerrainSlotRecord, saveFingerprint, saveWorldSafe } from '../src/persistence.mjs';
import { VoxelWorld } from '../src/voxel.mjs';

const scope = { seed: 1467945716, generator: 'mythwrought-world-ascension-v120' };
const keys = manual14ExpandedKeys(scope.seed);
const auth = { ...scope, hasWriteAuthority: () => true };
const row = (at, extra = {}) => ({ asset: 'pack1:002', numericId: 10, at, orientation: 0, variant: 'lower', ...extra });
const loose = row([20, 25, 30]);
const crateAt = [-5, 22, -20];
const originalCrate = { asset: 'pack4:057', numericId: 170, at: crateAt, orientation: 0 };
const recipeBytes = readFileSync(new URL('./fixtures/manual14-carpenter-pilot-source.json', import.meta.url));
const recipe = JSON.parse(recipeBytes);
const recipeRows = recipe.pages.flatMap(({ runs, crate }) => [
  ...runs.flatMap(([x, z, length]) => Array.from({ length }, (_, i) => row([x, recipe.origin[1], z + i]))),
  ...(crate ? [originalCrate] : []),
]);
const originalBrick = recipeRows.find(({ numericId }) => numericId === 10).at;
const source = {
  canonicalId: recipe.canonicalId, sourceVersion: recipe.sourceVersion, origin: recipe.origin, turns: 0, count: recipe.count,
  recipeSha256: createHash('sha256').update(recipeBytes).digest('hex'), rowsSha256: await fingerprintManual14Rows(recipeRows),
};
assert.equal(source.recipeSha256, 'e750c56b0e9c5c52f2e88904f62af884d0140470eff410dbd714e5492eade639');

function memory() {
  const values = new Map();
  return {
    fault: null, getItem: key => values.get(key) ?? null,
    setItem(key, raw) { if (!this.fault?.(key, raw, values)) values.set(key, raw); },
    removeItem: key => values.delete(key), snapshot: () => [...values].sort(),
  };
}

function publishInitial(storage, staged) {
  for (const name of ['fence', 'previousGood', 'primary']) storage.setItem(keys[name], staged[name]);
}

async function migrated({ legacy = [loose], legacyAuthoredTerrain = null } = {}) {
  const storage = memory();
  if (legacyAuthoredTerrain !== null) storage.setItem(keys.fence, legacyAuthoredTerrain);
  storage.setItem(keys.primary, JSON.stringify({ format: MANUAL14_FORMAT, seed: scope.seed, entries: legacy }));
  const plan = await prepareManual14Expansion(storage, { ...scope, legacyAuthoredTerrain });
  publishInitial(storage, plan.staged);
  return storage;
}

function edits(...rows) {
  const pages = new Map();
  for (const [at, row] of rows) {
    const key = manual14ChunkKey(at);
    if (!pages.has(key)) pages.set(key, { key, changes: [] });
    pages.get(key).changes.push({ at, row });
  }
  return [...pages.values()];
}

test('a compact overflow page preserves exact rows, supports, tombstones and previous-good bytes', async () => {
  const rows = Array.from({ length: 4050 }, (_, index) => {
    const at = [-40_000_000 + index % 72, 25, -10_000_000 + Math.floor(index / 72)];
    return [at, row(at, index === 0 ? { asset: 'pack1:007', numericId: 15, variant: 'upper', orientation: 3,
      supportAt: [-40_000_000, 24, -10_000_000] } : {})];
  });
  const sources = [source];
  const pages = edits(...rows, [originalBrick, null]);
  const raw = encodeManual14ExpandedDocument(scope, 1, { sources, pages });
  const wire = JSON.parse(raw).state;
  assert.equal(wire.pageEncoding, 'cells-v1');
  assert.ok(raw.length < 500_000);
  assert.ok(wire.pages.some(page => page.changes.some(cell => cell.length === 9)));
  assert.ok(wire.pages.some(page => page.changes.some(cell => cell.length === 3)));
  const decoded = decodeManual14ExpandedDocument(raw, scope);
  assert.equal(decoded.pages.reduce((count, page) => count + page.changes.length, 0), rows.length + 1);
  assert.deepEqual(decoded.sources, sources);

  const storage = memory();
  const initial = await prepareManual14Expansion(storage, scope);
  publishInitial(storage, { ...initial.staged, primary: raw });
  const verify = { ...auth, resolveSource: () => ({ recipeBytes, rows: recipeRows }) };
  const store = await openManual14ExpandedStore(storage, verify);
  assert.ok(store.writable && hasManual14ExpandedImage(storage, scope.seed));
  assert.equal(store.view.count, rows.length + recipeRows.length - 1);
  assert.deepEqual(store.view.readRow(rows[0][0]), rows[0][1]);
  assert.deepEqual(store.view.readRow(rows.at(-1)[0]), rows.at(-1)[1]);
  assert.equal(store.view.readRow(originalBrick), null);
  assert.ok(store.publish(store.prepareEdits(store.view.pages)).ok);
  assert.equal(storage.getItem(keys.previousGood), raw);
  const current = await openManual14ExpandedStore(storage, verify);
  assert.equal(current.revision, 2);

  const damaged = JSON.parse(current.view.raw);
  const wrong = damaged.state.pages.flatMap(page => page.changes).find(cell => cell.length === 9);
  wrong[3] = -1;
  damaged.checksum = saveFingerprint(JSON.stringify(damaged.state));
  storage.setItem(keys.primary, JSON.stringify(damaged));
  const fallback = await openManual14ExpandedStore(storage, verify);
  assert.equal(fallback.state, 'previous-good');
  assert.equal(fallback.view.raw, raw);
  assert.equal(fallback.writable, false);
});

test('the prepared pair fences an unsupported complete world before writing Manual 1/4', async () => {
  const storage = memory();
  const terrainSource = Object.freeze({ ...scope, version: 1, sites: Object.freeze([
    Object.freeze({ site: 'civ:surface-v1:' + scope.seed + ':3:-1', sha256: 'a'.repeat(64) }),
    Object.freeze({ site: 'civ:surface-v1:' + scope.seed + ':3:-2', sha256: 'b'.repeat(64) }),
  ]) });
  const legacyAuthoredTerrain = authoredTerrainSlotRecord(terrainSource);
  const raw = JSON.stringify({ format: MANUAL14_FORMAT, seed: scope.seed, entries: [loose] });
  storage.setItem(keys.fence, legacyAuthoredTerrain);
  storage.setItem(keys.primary, raw);
  storage.setItem(keys.previousGood, raw);
  assert.equal(hasManual14ExpandedImage(storage, scope.seed), false);
  const legacyStorage = storage.snapshot();
  const terrain = new VoxelWorld(scope.seed), old = createManual14SavedBridge(terrain, storage);
  assert.doesNotThrow(() => assertAuthoredTerrainSlot(storage, scope.seed, terrainSource));
  assert.equal((await openManual14ExpandedStore(storage, auth)).state, 'legacy');
  const conversion = await prepareManual14Expansion(storage, { ...scope, legacyAuthoredTerrain });
  assert.deepEqual(storage.snapshot(), legacyStorage);
  assert.deepEqual(conversion.before, { fence: legacyAuthoredTerrain, primary: raw, previousGood: raw });
  storage.setItem(keys.fence, conversion.staged.fence);
  assert.deepEqual(readManual14ConstructionFence(storage.getItem(keys.fence), scope),
    { ...scope, legacyAuthoredTerrain });
  const guardedLegacyBytes = storage.snapshot();
  assert.equal((await openManual14ExpandedStore(storage, auth)).state, 'refused');
  assert.throws(() => assertAuthoredTerrainSlot(storage, scope.seed, terrainSource), /Authored terrain source does not match/);
  assert.equal(saveWorldSafe(storage, terrain).ok, false);
  assert.equal(savePack2LiveWorld(storage, new Pack2LiveWorld(terrain)).ok, false);
  assert.deepEqual(storage.snapshot(), guardedLegacyBytes);

  publishInitial(storage, conversion.staged);
  const oldBlocked = createManual14SavedBridge(terrain, storage);
  assert.match(oldBlocked.blocked, /oversized manual 1\/4 sidecar/);
  assert.equal(old.remove(loose.at).ok, false);
  const expanded = await openManual14ExpandedStore(storage, auth);
  assert.equal(expanded.state, 'current');
  assert.deepEqual(expanded.readRow(loose.at), loose);
  assert.throws(() => readManual14ConstructionFence(conversion.staged.fence, { ...scope, seed: 123 }), /different world/);
  storage.removeItem(keys.fence);
  assert.equal(hasManual14ExpandedImage(storage, scope.seed), true);
  storage.removeItem(keys.primary);
  assert.equal(hasManual14ExpandedImage(storage, scope.seed), true);
  assert.equal((await openManual14ExpandedStore(storage, auth)).state, 'refused');
});

test('an ordinary v1 world can load before fencing and the old loader cannot reopen afterward', async () => {
  const storage = memory(), terrain = new VoxelWorld(scope.seed);
  assert.equal(loadFourRegionWorld(storage, scope.seed).mode, 'legacy');
  assert.equal(saveWorldSafe(storage, terrain).ok, true);
  const conversion = await prepareManual14Expansion(storage, scope);
  publishInitial(storage, conversion.staged);
  const before = storage.snapshot();
  assert.throws(() => loadFourRegionWorld(storage, scope.seed), /Authored terrain source does not match/);
  assert.equal(saveWorldSafe(storage, terrain).ok, false);
  assert.equal(savePack2LiveWorld(storage, new Pack2LiveWorld(terrain)).ok, false);
  assert.deepEqual(storage.snapshot(), before);
});

test('only the verified expanded world port can reopen and update its base save', async () => {
  const storage = memory(), terrain = new VoxelWorld(scope.seed);
  assert.ok(saveWorldSafe(storage, terrain).ok);
  const conversion = await prepareManual14Expansion(storage, scope);
  publishInitial(storage, conversion.staged);
  const { fence, primary, previousGood } = conversion.staged;
  const draft = { ...scope, constructionFence: fence, manual14: [primary, previousGood] };
  const readonly = openManual14ConstructionWorldStorage(storage, draft);
  assert.equal(loadFourRegionWorld(readonly, scope.seed).source, 'primary');
  assert.throws(() => readonly.setItem('other', 'data'), /does not own/);
  let current = true;
  const active = openManual14ConstructionWorldStorage(storage, { ...draft, hasWriteAuthority: () => current });
  assert.ok(terrain.set(16, 22, 16, 3));
  assert.ok(saveWorldSafe(active, terrain).ok);
  assert.throws(() => active.removeItem(keys.primary), /does not own/);
  current = false;
  const after = storage.snapshot();
  assert.equal(saveWorldSafe(active, terrain).ok, false);
  assert.equal(saveWorldSafe(storage, terrain).ok, false);
  assert.deepEqual(storage.snapshot(), after);
  storage.setItem(keys.previousGood, 'foreign');
  assert.throws(() => loadFourRegionWorld(active, scope.seed), /world changed/);
});

test('stock-shaped edits use the verified expanded read view before and after an exact cold reopen', async () => {
  const storage = await migrated();
  const options = { ...auth, async resolveSource() { return { recipeBytes, rows: recipeRows }; } };
  const store = await openManual14ExpandedStore(storage, options);
  assert.ok(store.publish(await store.prepare({ sources: [source], pages: store.view.pages })).ok);
  const makeWorld = () => {
    const world = new Pack2LiveWorld(new VoxelWorld(scope.seed));
    assert.ok(world.placePack2(-5, 21, -20, 59, { rotation: 0 }));
    return world;
  };
  let redraws = 0, failRedraw = true;
  const world = makeWorld();
  const bridge = createManual14ExpandedBridge(world, store, { allowCompactPack1: true, rebuild() {
    redraws++;
    if (failRedraw) {
      failRedraw = false;
      throw Error('Unable to replace resident mesh');
    }
  } });
  world.manual14Layer = bridge.layer;
  const before = storage.snapshot();
  assert.equal(bridge.layer.size(), 2056);
  assert.equal(bridge.remove(originalBrick).ok, false);
  assert.equal(redraws, 2);
  assert.deepEqual(storage.snapshot(), before);
  assert.equal(bridge.layer.get(originalBrick)?.numericId, 10);
  assert.ok(bridge.remove(originalBrick).ok);
  assert.ok(bridge.remove(loose.at).ok);
  assert.ok(bridge.remove(crateAt).ok);
  assert.ok(bridge.placeMany([{ ...originalCrate, orientation: 1 }]).ok);
  assert.equal(bridge.layer.get(crateAt)?.orientation, 1);
  assert.equal(bridge.placeMany([originalCrate]).ok, false);
  assert.ok(bridge.supportsLegacyCell([-5, 21, -20]));

  const recoveredStore = await openManual14ExpandedStore(storage, options);
  const recovered = createManual14ExpandedBridge(makeWorld(), recoveredStore, { allowCompactPack1: true });
  assert.equal(recovered.layer.size(), 2054);
  assert.equal(recovered.layer.get(loose.at), null);
  assert.equal(recovered.layer.get(originalBrick), null);
  assert.equal(recovered.layer.get(crateAt)?.orientation, 1);
  assert.deepEqual(recovered.layer.get(crateAt).shape, bridge.layer.get(crateAt).shape);
  assert.equal(recoveredStore.view.pages.flatMap(({ changes }) => changes).length, 2);
});

test('the exact original Carpenter and 2,048 v1 rows read cold with sparse edit publication', async t => {
  const legacyRows = Array.from({ length: 2048 }, (_, i) => row([2000 + Math.floor(i / 16), 25, 2000 + i % 16]));
  const storage = await migrated({ legacy: legacyRows });
  let resolves = 0;
  const options = { ...auth, async resolveSource(request) {
    resolves++;
    assert.deepEqual(request, source);
    return { recipeBytes, rows: recipeRows };
  } };
  const owner = await openManual14ExpandedStore(storage, options);
  const before = owner.view;
  await assert.rejects(owner.prepare({ sources: [
    source, { ...source, origin: [0, 20, 0] }, { ...source, origin: [16, 20, 0] }, { ...source, origin: [32, 20, 0] },
  ], pages: before.pages }), /source directory row budget/i);
  const outOfPage = { key: '0,0,0', changes: [{ at: originalBrick, row: row(originalBrick) }] };
  assert.throws(() => owner.prepareEdits([outOfPage]), /outside its exact page/);
  assert.throws(() => owner.prepareEdits([{ ...outOfPage, changes: Array(1025).fill(outOfPage.changes[0]) }]),
    /invalid expanded manual 1\/4 page/i);
  assert.equal(resolves, 0);
  const candidate = await owner.prepare({ sources: [source], pages: before.pages });
  assert.equal(resolves, 1);
  assert.equal(before.count, 2048);
  assert.equal(candidate.count, 4103);
  assert.equal(candidate.directory.size, 20);
  assert.equal(Math.max(...Array.from(candidate.directory.values(), row => row.count)), 256);
  assert.deepEqual(candidate.readRow(originalBrick), row(originalBrick));
  assert.deepEqual(candidate.readSourceRow(originalBrick), row(originalBrick));
  assert.equal(candidate.readSourceRow(legacyRows[0].at), null);
  assert.equal(before.readRow(originalBrick), null);
  assert.deepEqual(owner.publish(candidate), { ok: true, revision: 1, count: 4103 });
  const eastCrate = { ...originalCrate, orientation: 1 };
  const edited = owner.prepareEdits([...before.pages, ...edits([crateAt, eastCrate], [originalBrick, null])]);
  assert.equal(resolves, 1);
  assert.equal(owner.readRow(crateAt).orientation, 0);
  assert.equal(edited.readRow(crateAt).orientation, 1);
  assert.equal(edited.readRow(originalBrick), null);
  assert.deepEqual(edited.readSourceRow(originalBrick), row(originalBrick));
  assert.throws(() => owner.prepareEdits(edits([legacyRows[0].at, null])), /tombstone has no original row/i);
  assert.deepEqual(owner.publish(edited), { ok: true, revision: 2, count: 4102 });
  const cold = await openManual14ExpandedStore(storage, options);
  assert.equal(resolves, 2);
  assert.equal(cold.revision, 2);
  assert.equal(cold.readRow(originalBrick), null);
  assert.deepEqual(cold.readRow(crateAt), eastCrate);
  for (const legacy of legacyRows) assert.deepEqual(cold.readRow(legacy.at), legacy);
  t.diagnostic(JSON.stringify({ exactLegacyRows: legacyRows.length, exactOriginalRows: recipeRows.length,
    authenticatedPages: candidate.directory.size, maxRowsPerPage: 256,
    initialV2Record: before.raw.length, primaryUnits: storage.getItem(keys.primary).length,
    previousGoodUnits: storage.getItem(keys.previousGood).length }));
  assert.deepEqual(cold.readRows('24,24,0'), []);
  assert.throws(() => cold.readRows('0,0,999999'), /section/i);
  const oldSource = await openManual14ExpandedStore(storage, { ...auth, resolveSource: () => ({
    recipeBytes, rows: recipeRows.filter(row => row.numericId !== 170),
  }) });
  assert.equal(oldSource.state, 'refused');

  let continueSource;
  const paused = openManual14ExpandedStore(storage, { ...auth, async resolveSource() {
    await new Promise(resolve => { continueSource = resolve; });
    return { recipeBytes, rows: recipeRows };
  } });
  storage.setItem(keys.previousGood, 'changed during source authentication');
  continueSource();
  assert.equal((await paused).state, 'refused');
});

test('exact pair CAS rejects stale writers and preserves either complete readable generation under failure', async () => {
  const storage = await migrated();
  const alpha = await openManual14ExpandedStore(storage, auth), stale = await openManual14ExpandedStore(storage, auth);
  const right = row([21, 25, 30]), left = row([19, 25, 30]);
  const staleCandidate = stale.prepareEdits(edits([left.at, left]));
  const rightCandidate = alpha.prepareEdits(edits([right.at, right]));
  const baseline = storage.snapshot();
  assert.equal(alpha.publish(rightCandidate, { afterWrite() { throw Error('Physical redraw refused'); } }).ok, false);
  assert.deepEqual(storage.snapshot(), baseline);
  assert.equal(alpha.readRow(loose.at).numericId, loose.numericId);
  storage.fault = (key, raw, values) => {
    if (key !== keys.primary || values.get(key) !== alpha.view.raw) return false;
    storage.fault = null;
    values.set(key, raw.slice(0, 44));
    throw Error('Torn storage write');
  };
  assert.equal(alpha.publish(alpha.prepareEdits(edits([right.at, right]))).ok, false);
  assert.deepEqual(storage.snapshot(), baseline);
  assert.equal(alpha.writable, true);
  storage.fault = (key, raw) => {
    if (key !== keys.primary || raw === alpha.view.raw) return false;
    storage.fault = null;
    throw new DOMException('Local construction storage is full', 'QuotaExceededError');
  };
  assert.equal(alpha.publish(alpha.prepareEdits(edits([right.at, right]))).ok, false);
  assert.deepEqual(storage.snapshot(), baseline);
  assert.equal(alpha.writable, true);
  assert.equal(alpha.publish(alpha.prepareEdits(edits([right.at, right]))).ok, true);
  const winner = storage.snapshot();
  assert.equal(stale.publish(staleCandidate).reopenRequired, true);
  assert.deepEqual(storage.snapshot(), winner);
  for (const damaged of [null, '{bad']) {
    if (damaged === null) storage.removeItem(keys.primary);
    else storage.setItem(keys.primary, damaged);
    const corrupted = storage.snapshot();
    const recovery = await openManual14ExpandedStore(storage, auth);
    assert.equal(recovery.state, 'previous-good');
    assert.equal(recovery.writable, false);
    assert.deepEqual(recovery.view.readRow(loose.at), loose);
    assert.deepEqual(storage.snapshot(), corrupted);
  }
  storage.setItem(keys.primary, alpha.view.raw);
  storage.removeItem(keys.previousGood);
  const primaryOnly = await openManual14ExpandedStore(storage, auth);
  assert.equal(primaryOnly.state, 'current-read-only');
  assert.equal(primaryOnly.writable, false);
  storage.removeItem(keys.fence);
  assert.equal((await openManual14ExpandedStore(storage, auth)).state, 'refused');
});

test('a lost rollback disables the obsolete mount even if its exact pair later reappears', async () => {
  const storage = await migrated();
  const owner = await openManual14ExpandedStore(storage, auth);
  const right = row([21, 25, 30]), left = row([19, 25, 30]);
  const superseding = owner.prepareEdits(edits([right.at, right]));
  const obsolete = owner.prepareEdits(edits([left.at, left]));
  const before = storage.snapshot();
  storage.fault = (key, raw, values) => {
    if (key !== keys.primary || raw !== obsolete.raw) return false;
    storage.fault = null;
    values.set(key, superseding.raw);
    throw Error('Another owner completed after submission');
  };
  assert.equal(owner.publish(obsolete).reopenRequired, true);
  const winner = await openManual14ExpandedStore(storage, auth);
  assert.deepEqual(winner.readRow(right.at), right);
  for (const [key, raw] of before) storage.setItem(key, raw);
  assert.throws(() => owner.prepareEdits(edits([right.at, right])), /rollback could not be verified/i);
  assert.equal(owner.writable, false);
  assert.equal((await openManual14ExpandedStore(storage, auth)).writable, true);
});

test('the expanded directory boundary accepts a lawful replacement and refuses a new logical row', async t => {
  const storage = await migrated({ legacy: [] });
  const diagnosticRows = Array.from({ length: MANUAL14_EXPANDED_MAX_CELLS }, (_, i) => row([3200 + Math.floor(i / 16), 25, 3200 + i % 16]));
  const diagnosticRecipe = new TextEncoder().encode('Native Manual 1/4 directory size control');
  const source = { canonicalId: 'r3:probe:directory-limit', sourceVersion: '1'.repeat(64),
    origin: diagnosticRows[0].at, turns: 0, count: diagnosticRows.length,
    recipeSha256: createHash('sha256').update(diagnosticRecipe).digest('hex'),
    rowsSha256: await fingerprintManual14Rows(diagnosticRows) };
  const store = await openManual14ExpandedStore(storage, { ...auth,
    resolveSource: () => ({ recipeBytes: diagnosticRecipe, rows: diagnosticRows }) });
  const full = await store.prepare({ sources: [source], pages: [] });
  assert.equal(full.count, MANUAL14_EXPANDED_MAX_CELLS);
  assert.deepEqual(store.publish(full), { ok: true, revision: 1, count: MANUAL14_EXPANDED_MAX_CELLS });
  assert.throws(() => store.prepareEdits(edits([loose.at, loose])), /logical row budget exceeded/);
  const replacement = store.prepareEdits(edits([diagnosticRows[0].at, null], [loose.at, loose]));
  assert.deepEqual(store.publish(replacement), { ok: true, revision: 2, count: MANUAL14_EXPANDED_MAX_CELLS });
  assert.deepEqual(store.readRow(loose.at), loose);
  t.diagnostic(JSON.stringify({ logicalRows: store.view.count, pages: store.directory.size,
    primaryUnits: storage.getItem(keys.primary).length, previousGoodUnits: storage.getItem(keys.previousGood).length }));
});
