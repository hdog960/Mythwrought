import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { VoxelWorld, BLOCK } from '../src/voxel.mjs';
import { createManual14Layer, createManual14SavedBridge } from '../src/builder-assets/manual14-layer.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { loadWorldSafe, saveWorldSafe } from '../src/persistence.mjs';
import { FourRegionWorld } from '../src/manual-biomes/profile-world.mjs';
import { loadPack2LiveWorld, Pack2LiveWorld, savePack2LiveWorld } from '../src/pack2-world.mjs';
import { UPPER_GPU_OWNERS, UPPER_SECTION_BYTES, UPPER_STAGE_BYTES } from '../src/world-height-budget.mjs';
import { manual14PilotKey, openManual14CarpenterPilot } from '../tools/civilization/manual14-carpenter-pilot.mjs';

const seed = 179, second = [-32, 20, -55], crate = [-5, 22, -20], bearing = [-5, 21, -20];
const key = manual14PilotKey(seed), backup = key + ':previous-good';
const oldCell = [-48, 20, -64], otherOld = [1, 24, 1];
const sameCell = (a, b) => a.every((v, axis) => v === b[axis]);

function storageFor(image = []) {
  const bytes = new Map(image);
  return { bytes, getItem: key => bytes.get(key) ?? null,
    setItem(key, raw) { bytes.set(key, raw); }, removeItem: key => bytes.delete(key) };
}

function legacyFixture() {
  const storage = storageFor(), base = new VoxelWorld(seed), world = new Pack2LiveWorld(base);
  assert.ok(world.placePack2(...bearing, 59, { rotation: 0 }), 'Exact original Pack 2 plank below the crate');
  assert.ok(base.set(3, 18, 3, BLOCK.STONE));
  assert.ok(saveWorldSafe(storage, base).ok);
  assert.ok(savePack2LiveWorld(storage, world).ok);
  const legacy = createManual14SavedBridge(world, storage, { allowCompactPack1: true });
  world.manual14Layer = legacy.layer;
  for (const at of [oldCell, otherOld])
    assert.ok(legacy.placeMany([{ at, asset: 'pack1:002', numericId: 10, orientation: 0, variant: 'lower' }]).ok);
  return storage;
}

function reopenLegacy(storage) {
  const { world: base } = loadWorldSafe(storage, seed);
  const { world } = loadPack2LiveWorld(storage, base);
  world.manual14Layer = createManual14SavedBridge(world, storage, { allowCompactPack1: true }).layer;
  return world;
}

const originalSlots = storage => new Map([...storage.bytes].filter(([name]) => name !== key && name !== backup));

test('the isolated original carpenter projects every authenticated row in bounded native sections', async () => {
  const storage = legacyFixture(), before = new Map(storage.bytes), world = reopenLegacy(storage);
  const pilot = await openManual14CarpenterPilot(world, storage);
  assert.equal(pilot.source, 'new');
  assert.equal(pilot.sectionKeys.length, 12);
  pilot.initialize();
  assert.deepEqual(originalSlots(storage), before);
  const pages = pilot.sectionKeys.map(section => pilot.readSection(...section.split(',').map(Number)));
  for (const page of pages) {
    assert.ok(page.entries.length <= 256);
    assert.ok(page.gpu.owners <= UPPER_GPU_OWNERS);
    assert.ok(page.gpu.staged <= UPPER_STAGE_BYTES && page.gpu.staged <= UPPER_SECTION_BYTES);
  }
  const legacy = pages.flatMap(page => page.entries).filter(({ at }) => sameCell(at, oldCell));
  assert.equal(legacy.length, 1);
  const rows = pages.flatMap(page => page.entries).filter(({ at }) => !sameCell(at, oldCell));
  assert.equal(rows.length, 2055);
  assert.equal(rows.filter(row => row.numericId === 10).length, 2054);
  assert.equal(new Set(rows.map(row => row.at.join(','))).size, rows.length);
  const geometry = rows.map(({ at, numericId, orientation, variant }) => [at, numericId, orientation, variant ?? null])
    .sort(([a], [b]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  assert.equal(createHash('sha256').update(JSON.stringify(geometry)).digest('hex'),
    '646d2292e0e882758f5d216f7c9244f5668e394485a5d1ba3394464061914da1');
  assert.throws(() => createManual14Layer(world).placeMany(rows), /Invalid manual 1\/4 blueprint batch/);
  const foreignProfile = new Pack2LiveWorld(new FourRegionWorld(seed));
  await assert.rejects(openManual14CarpenterPilot(foreignProfile, storage), /No verified prototype save generation/);
  assert.equal(pilot.snapshot().generator, 'legacy-schema-1');
  const fixture = pilot.readCell(crate);
  assert.equal(fixture.asset, 'pack4:057');
  assert.equal(fixture.orientation, 0);
  assert.ok(fixture.selection.length && fixture.collision.length);
  assert.equal(pilot.readSection(20, 20, 1), null);
  assert.deepEqual(originalSlots(storage), before);

  const withoutBearing = reopenLegacy(storage);
  assert.ok(withoutBearing.set(...bearing, BLOCK.AIR));
  const unsupported = await openManual14CarpenterPilot(withoutBearing, storage);
  assert.throws(() => unsupported.readCell(crate), /Missing certified structural mount/);
  const residentChunks = new Map(Array.from({ length: UPPER_GPU_OWNERS }, (_, i) =>
    ['busy:' + i, { section: 1, count: 3, waterCount: 0 }]));
  const full = await openManual14CarpenterPilot(world, storage, { residentChunks });
  assert.throws(() => full.readCell(crate), /Upper aggregate GPU budget exceeded/);
  assert.deepEqual(originalSlots(storage), before);
});

test('the prototype persists exact sparse edits and cold-recovers both legitimate interrupted prefixes', async () => {
  const storage = legacyFixture(), before = new Map(storage.bytes);
  const world = reopenLegacy(storage), pilot = await openManual14CarpenterPilot(world, storage);
  pilot.initialize();
  const initial = storage.getItem(key);
  assert.equal(Buffer.byteLength(initial), 445);
  assert.throws(() => pilot.edit(crate, 'rotate-east', { playerBody: [-4.7, 22.05, -19.7, -4.3, 22.15, -19.3] }),
    /intersects the player/);
  assert.equal(storage.getItem(key), initial);
  assert.ok(pilot.edit(crate, 'rotate-east'));
  assert.equal(Buffer.byteLength(storage.getItem(key)), 482);
  assert.ok(pilot.edit(second, 'remove'));
  const accepted = pilot.snapshot();
  assert.deepEqual(accepted.edits, [{ at: second, op: 'remove' }, { at: crate, op: 'rotate-east' }]);
  assert.equal(accepted.generation, 2);
  assert.equal(accepted.generator, 'legacy-schema-1');
  assert.equal(Buffer.byteLength(storage.getItem(key)), 516);
  assert.equal(Buffer.byteLength(storage.getItem(backup)), 482);
  const cold = await openManual14CarpenterPilot(reopenLegacy(storage), storage);
  assert.deepEqual(cold.snapshot(), accepted);
  const rotated = cold.readCell(crate), authoredTurn = resolveManualFivePackAsset('pack4:057', { numericId: 170, orientation: 1 });
  assert.deepEqual(rotated.at, crate);
  assert.equal(rotated.orientation, 1);
  assert.deepEqual(rotated.collision, authoredTurn.collisionBoxes);
  assert.deepEqual(rotated.selection, authoredTurn.selectionBoxes);
  assert.equal(cold.readCell(second), null);
  assert.equal(cold.readCell(crate).numericId, 170);
  assert.deepEqual(originalSlots(storage), before);

  const kept = new Map(storage.bytes);
  const normalSet = storage.setItem;
  let inject = true;
  storage.setItem = (slot, bytes) => {
    if (slot === key && inject) {
      inject = false;
      normalSet(slot, bytes.slice(0, -4));
      throw Error('Interrupted prototype primary');
    }
    normalSet(slot, bytes);
  };
  assert.throws(() => cold.edit(crate, 'restore'), /Interrupted prototype primary/);
  assert.deepEqual(storage.bytes, kept);
  assert.deepEqual(cold.snapshot(), accepted);

  let betweenWrites, tornPrimary;
  storage.setItem = (slot, raw) => {
    normalSet(slot, raw);
    if (slot === backup) betweenWrites = new Map(storage.bytes);
    if (slot === key) {
      tornPrimary = new Map(storage.bytes);
      tornPrimary.set(key, raw.slice(0, -4));
    }
  };
  assert.ok(cold.edit(crate, 'restore'));
  assert.equal(cold.readCell(crate).orientation, 0);
  const latest = new Map(storage.bytes);
  assert.throws(() => pilot.edit(second, 'restore'), /generation changed/);
  assert.deepEqual(storage.bytes, latest);

  for (const [image, source] of [[betweenWrites, 'primary'], [tornPrimary, 'previous-good']]) {
    const interrupted = storageFor(image);
    const recovered = await openManual14CarpenterPilot(reopenLegacy(interrupted), interrupted);
    assert.equal(recovered.source, source);
    assert.deepEqual(recovered.snapshot(), accepted);
    assert.equal(recovered.readCell(crate).orientation, 1);
    assert.equal(recovered.readCell(second), null);
    assert.deepEqual(interrupted.bytes, image);
    if (source === 'previous-good') assert.throws(() => recovered.edit(crate, 'restore'), /read-only/);
    assert.deepEqual(originalSlots(interrupted), before);
  }
  assert.deepEqual(originalSlots(storage), before);
});

test('the prototype requires a cold reopen after a competing primary defeats rollback', async () => {
  const storage = legacyFixture(), legacy = new Map(storage.bytes);
  const pilot = await openManual14CarpenterPilot(reopenLegacy(storage), storage);
  pilot.initialize();
  assert.ok(pilot.edit(crate, 'rotate-east'));
  const prior = new Map(storage.bytes);

  const competitorStorage = storageFor(prior);
  const competitor = await openManual14CarpenterPilot(reopenLegacy(competitorStorage), competitorStorage);
  assert.ok(competitor.edit(crate, 'restore'));
  const winner = new Map(competitorStorage.bytes);
  const normalSet = storage.setItem;
  let competed = false;
  storage.setItem = (slot, raw) => {
    if (slot === key && !competed) {
      competed = true;
      assert.equal(storage.getItem(backup), prior.get(key), 'The old primary is durable before the contested write');
      assert.notEqual(raw, winner.get(key));
      normalSet(backup, winner.get(backup));
      normalSet(key, winner.get(key));
      return;
    }
    normalSet(slot, raw);
  };

  assert.throws(() => pilot.edit(second, 'remove'), error =>
    error.rollbackVerified === false && /Prototype rollback could not be verified/.test(error.message));
  assert.deepEqual(storage.bytes, winner);
  assert.deepEqual(originalSlots(storage), legacy);

  const coldWinner = await openManual14CarpenterPilot(reopenLegacy(storage), storage);
  assert.deepEqual(coldWinner.snapshot(), competitor.snapshot());
  assert.equal(coldWinner.readCell(crate).orientation, 0);
  assert.ok(coldWinner.readCell(second));

  // Recovery can later restore the old, valid pair exactly. The live handle
  // that lost the write must still require a fresh open.
  storage.setItem = normalSet;
  normalSet(key, prior.get(key));
  normalSet(backup, prior.get(backup));
  assert.throws(() => pilot.edit(second, 'remove'), /Reopen the prototype after an unverified rollback/);
  assert.deepEqual(storage.bytes, prior);

  const recovered = await openManual14CarpenterPilot(reopenLegacy(storage), storage);
  assert.equal(recovered.readCell(crate).orientation, 1);
  assert.ok(recovered.edit(second, 'remove'));
  const cold = await openManual14CarpenterPilot(reopenLegacy(storage), storage);
  assert.equal(cold.readCell(second), null);
  assert.equal(cold.readCell(crate).orientation, 1);
  assert.deepEqual(originalSlots(storage), legacy);
});
