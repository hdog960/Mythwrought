import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { createPack3LiveBridge } from '../src/builder-assets/pack3-live.mjs';
import { createManualFivePackLiveBuilder, savedPack5EditBlocker } from '../src/builder-assets/manual-five-pack-live.mjs';
import { MANUAL_FIVE_PACK_CATALOG } from '../src/builder-assets/manual-five-pack.mjs';
import { applyBlockAction } from '../src/blocks.mjs';
import { groundCell } from '../src/block-packs/pack-2/ground.mjs';
import { PACK3_RUNTIME_LIMIT } from '../src/builder-assets/pack3-runtime.mjs';
import { createManual14SavedBridge } from '../src/builder-assets/manual14-layer.mjs';
import { placeHouses } from '../src/civilization/hearth-materializer.mjs';
import { SettlementLayoutRefusal } from '../src/civilization/settlement-fit.mjs';
import { mountSettlementConstruction, originalModuleStaticPlacements, requireSettlementOverlayCapacity } from '../src/civilization/settlement-materializer.mjs';
import { villagePlacementWitnessKey, withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { readVillagePlacementSave, repairVillagePlacementSave, villagePlacementSaveKeys, writeReviewedVillageSave } from '../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, encodeVillagePlacementStage, inspectVillagePlacementStage, openVillagePlacementStage,
  openVillagePlacementStageForPlans, repairVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { prepareVillageBridgePlacement, prepareVillageRoadPlacement, writeStagedVillagePaving } from '../src/civilization/road-placement.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, collides } from '../src/voxel.mjs';
import { openVillageDraft, storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

test('the two original Desert lumberyards bind only their exact unmarked brick roles', () => {
  const [small, medium] = ['759d0d1f8b98a1e8ab17923785accdafffd4971d2aad53e8b78850ca28a9be38',
    '5dc35cbe81887462046d770f04bb05e517427a40a3c7dc1a2a3dab662b38d24e'];
  const original = {
    id: 'r3:lumberyard:desert:small:4', type: 'lumberyard', envelope: { width: 3, height: 3, depth: 3 },
    modules: [{ role: 'wall', cells: [[1, 1, 1, 'pack5:080']] },
      { role: 'source finished stock reserve', cells: [[2, 1, 1, 'pack5:080']] }],
  };
  const received = original.modules.map(({ role, cells: [[x, y, z, asset]] }) =>
    ({ at: [x, y, z], asset, orientation: 'north', variant: 'hearth-running-bond', role }));
  assert.deepEqual(originalModuleStaticPlacements(original, small), received);
  assert.deepEqual(originalModuleStaticPlacements({ ...original, id: 'r3:lumberyard:desert:medium:4' }, medium), received);
  const refusesUnverifiedBrick = /Original module cell needs a verified material and orientation: pack5:080/;
  assert.throws(() => originalModuleStaticPlacements(original, medium), refusesUnverifiedBrick);
  assert.throws(() => originalModuleStaticPlacements({ ...original, id: 'r3:lumberyard:desert:small:2' }, small), refusesUnverifiedBrick);
  assert.throws(() => originalModuleStaticPlacements({ ...original,
    modules: [{ role: 'floor', cells: original.modules[0].cells }],
  }, small), refusesUnverifiedBrick);
});

test('a mixed settlement witness owns its original Pack 3 bytes and recovers the interrupted native primary', async () => {
  const file = new URL('../docs/developer-checkpoints/evidence/2026-12-04/v309-snow-cottage-roof.json', import.meta.url);
  const { site, plan } = JSON.parse(await readFile(file, 'utf8'));
  const [, , seed] = site.id.split(':').map(Number);
  const generator = 'mythwrought-world-ascension-v45';
  const scope = { site: site.id, seed, generator };
  const keyOptions = { includePack3: true };
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const { storage, staged: draft, before } = await openVillageDraft(world, undefined, keyOptions);
  const { x, fromY, z } = plan.foundation[0];
  const roofRow = { at: [-1889, 22, 364], asset: 'pack3:023', orientation: 0 };

  function write(writes, candidate) {
    const pack3 = createPack3LiveBridge(candidate, writes);
    assert.deepEqual(pack3.placeMany([roofRow]), { ok: true, added: 1 });
    assert.ok(candidate.set(x, fromY, z, BLOCK.STONE));
    assert.ok(saveM2World(writes, candidate).ok);
  }
  write(storage, draft);
  const staged = readVillagePlacementSave(storage, seed, keyOptions);
  const record = encodeVillagePlacementStage({ ...scope, plans: [plan], before, staged });
  assert.equal(JSON.parse(record).version, 8);
  const duplicateService = ['01', '02'].map(number => ({ ...plan, canonicalId: 'r2:butcher:snow:small:' + number }));
  assert.throws(() => encodeVillagePlacementStage({ ...scope, plans: duplicateService, before, staged }),
    /Settlement repeats building type: butcher/);
  const { stage } = openVillagePlacementStage(record, scope);
  assert.deepEqual(stage.before, before);
  assert.deepEqual(stage.staged, staged);

  const options = { isolated: false, scope, verifyWriteAuthority: identity =>
    identity.seed === seed && identity.site === scope.site && identity.generator === generator };
  const { pack3: omittedBefore, ...legacyBefore } = before;
  const { pack3: omittedStaged, ...legacyStage } = staged;
  assert.deepEqual(omittedBefore, [null, null]);
  const oldRecord = encodeVillagePlacementStage({ ...scope, plans: [plan], before: legacyBefore, staged: legacyStage });
  assert.equal(JSON.parse(oldRecord).version, 1);
  const { stage: matched } = openVillagePlacementStageForPlans(oldRecord, scope, [plan]);
  assert.deepEqual(matched?.before, legacyBefore);
  assert.deepEqual(matched?.staged, legacyStage);
  const changedPlan = { ...plan, turns: (plan.turns + 1) % 4 };
  assert.deepEqual(openVillagePlacementStageForPlans(oldRecord, scope, [changedPlan]), { state: 'unmatched-stage' });
  assert.deepEqual(openVillagePlacementStageForPlans(oldRecord, { ...scope, seed: seed + 1 }, [plan]), { state: 'foreign-stage' });
  assert.deepEqual(openVillagePlacementStageForPlans(oldRecord + '{', scope, [plan]), { state: 'invalid-stage' });
  const oldStore = storageForVillageImage(seed, legacyBefore);
  const [roofKey] = villagePlacementSaveKeys(seed, keyOptions).pack3;
  await withVillagePlacementOwner({ ...options, storage: oldStore }, async owner => {
    assert.equal((await owner.prepare(oldRecord)).state, 'prior');
    await assert.rejects(owner.apply(writes => writes.setItem(roofKey, omittedStaged[0])), /outside the recorded save slot/);
    assert.equal(oldStore.getItem(roofKey), null);
  });

  const target = storageForVillageImage(seed, before);
  const witnessKey = villagePlacementWitnessKey(seed);
  const [primary] = villagePlacementSaveKeys(seed).base;
  const repaired = await withVillagePlacementOwner({ ...options, storage: target }, async owner => {
    assert.equal((await owner.prepare(record)).state, 'prior');
    assert.match(target.getItem(witnessKey), /^mythwrought-civ-witness-gzip-v1:/);
    assert.equal((await owner.apply(writes => {
      const { world: candidate } = openM2World(writes, planM2WorldChoice(String(seed)));
      write(writes, candidate);
    })).state, 'staged');
    target.setItem(primary, before.base[0]);
    assert.equal(owner.read().state, 'journal-recoverable');
    return owner.repair();
  });
  assert.deepEqual(repaired, { ok: true, state: 'staged', repaired: true });
  assert.deepEqual(readVillagePlacementSave(target, seed, keyOptions), staged);
  const { world: cold } = openM2World(target, planM2WorldChoice(String(seed)));
  assert.equal(createPack3LiveBridge(cold, target).runtime.serialize(), staged.pack3[0]);
});

test('multiple hearth roofs in one draft retain the previous committed roof image', async () => {
  const seed = 180;
  const generator = 'mythwrought-world-ascension-v45';
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const { storage, staged, layers } = await openVillageDraft(world, undefined, { includePack3: true });
  const at = [-1889, 22, 364], asset = 'pack3:025';
  assert.ok(layers.pack3.placeMany([{ at, asset, orientation: 0 }]).ok);
  const prior = storage.getItem(layers.pack3.key);
  const plots = [-1888, -1887].map(x => ({
    overlay: { staticPlacements: [{ at: [x, 22, 364], asset, orientation: 'none' }], doors: [] },
    plan: { foundation: [], foundationCells: 0, turns: 0 },
    at: cell => cell,
  }));
  placeHouses(staged, layers, plots);
  assert.equal(storage.getItem(layers.pack3.backupKey), prior);
  const entries = JSON.parse(storage.getItem(layers.pack3.key)).entries;
  assert.deepEqual(entries.map(row => row.at[0]), [-1889, -1888, -1887]);
  assert.ok(entries.every(row => row.asset === asset && row.orientation === 0));
});

test('the Hearth cohort checks retained Pack 3 capacity before writing any native shell', () => {
  const seed = 180;
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, 'mythwrought-world-ascension-v45'));
  base.legacyBlockAt = (_, y) => y < 10 ? BLOCK.STONE : BLOCK.AIR;
  base.naturalAndLandmarkBlock = base.legacyBlockAt;
  base.environmentWaterState = () => null;
  const world = new Pack2LiveWorld(base);
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key) };
  const pack3 = createPack3LiveBridge(world, storage);
  const asset = 'pack3:025';
  const retained = Array.from({ length: PACK3_RUNTIME_LIMIT - 2 }, (_, index) => ({
    at: [1600 + Math.floor(index / 16) * 16, 22, index % 16], asset, orientation: 0,
  }));
  assert.deepEqual(pack3.placeMany(retained), { ok: true, added: PACK3_RUNTIME_LIMIT - 2 });
  const previous = storage.getItem(pack3.key);
  const plots = [1, 2, 3].map(x => ({
    overlay: { staticPlacements: [{ at: [x, 22, 0], asset, orientation: 'north' }], doors: [] },
    plan: { foundation: [{ x, z: 0, fromY: 21, toYExclusive: 22 }], foundationCells: 1, turns: 0 },
    at: cell => cell, writePack5: false,
  }));
  assert.throws(() => placeHouses(world, { pack3 }, plots), error =>
    error instanceof SettlementLayoutRefusal && /Pack 3 seed overlay capacity/.test(error.message));
  assert.equal(world.edits.size, 0);
  assert.deepEqual([...values], [[pack3.key, previous]]);

  placeHouses(world, { pack3 }, plots.slice(0, 2));
  assert.equal(pack3.runtime.size(), PACK3_RUNTIME_LIMIT);
  assert.equal(world.edits.size, 2);
  assert.equal(storage.getItem(pack3.backupKey), previous);
});

test('reviewed extension resumes an interrupted previous-good write without accepting a reversed or foreign slot', async () => {
  const fixture = new URL('../docs/developer-checkpoints/evidence/2026-12-04/v309-snow-cottage-roof.json', import.meta.url);
  const { site, plan } = JSON.parse(await readFile(fixture, 'utf8'));
  const [, , seed] = site.id.split(':').map(Number);
  const generator = 'mythwrought-world-ascension-v45';
  const scope = { site: site.id, seed, generator };
  const keyOptions = { includePack3: true };
  const source = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const { storage, staged: draft, layers } = await openVillageDraft(source, undefined, keyOptions);
  const [roofKey, backupKey] = villagePlacementSaveKeys(seed, keyOptions).pack3;
  const original = { at: [-1889, 22, 364], asset: 'pack3:023', orientation: 0 };
  const adjacent = { ...original, at: [-1888, 22, 364] };
  assert.ok(layers.pack3.placeMany([original]).ok);
  const before = readVillagePlacementSave(storage, seed, keyOptions);
  assert.ok(layers.pack3.placeMany([adjacent]).ok);
  const { x, fromY, z } = plan.foundation[0];
  assert.ok(draft.set(x, fromY, z, BLOCK.STONE));
  assert.ok(saveM2World(storage, draft).ok);
  const staged = readVillagePlacementSave(storage, seed, keyOptions);
  const record = encodeVillagePlacementStage({ ...scope, plans: [plan], extension: 'roof-fixture', before, staged });
  const { stage } = openVillagePlacementStage(record, scope);
  const target = storageForVillageImage(seed, before);

  const verifyWriteAuthority = identity => identity.seed === seed && identity.site === scope.site && identity.generator === generator;
  await withVillagePlacementOwner({ storage: target, isolated: false, scope, verifyWriteAuthority }, async owner => {
    assert.equal((await owner.prepare(record)).state, 'prior');
    const resume = () => owner.apply(port => {
      assert.ok(writeReviewedVillageSave(port, stage));
    }, { resumeReviewed: true });
    target.setItem(roofKey, staged.pack3[0]);
    assert.equal((await resume()).state, 'unknown-bytes');
    assert.equal(target.getItem(backupKey), before.pack3[1]);
    target.setItem(roofKey, before.pack3[0]);
    target.setItem(backupKey, 'foreign-previous-good-bytes');
    assert.equal((await resume()).state, 'unknown-bytes');
    assert.equal(target.getItem(backupKey), 'foreign-previous-good-bytes');
    target.removeItem(backupKey);

    await assert.rejects(owner.apply(port => {
      port.setItem(backupKey, staged.pack3[1]);
      throw Error('Interrupted before primary');
    }), /Interrupted before primary/);
    assert.equal(owner.read().state, 'partial');
    assert.equal((await resume()).state, 'staged');
  });
  assert.deepEqual(readVillagePlacementSave(target, seed, keyOptions), staged);
  const { world: recovered } = openM2World(target, planM2WorldChoice(String(seed)));
  assert.equal(createPack3LiveBridge(recovered, target).runtime.serialize(), staged.pack3[0]);
});

test('reviewed Yarrowbrook paving recovers when a native Pack 2 write stopped before its primary', async t => {
  const file = new URL('../docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-neg1777979795-v1226-production-stage.json.gz', import.meta.url);
  const { placement, paving } = JSON.parse(gunzipSync(await readFile(file)));
  const scope = villagePlacementStageScope(paving);
  assert.deepEqual(scope, {
    site: 'civ:surface-v1:-1777979795:-2:0', seed: -1777979795, generator: 'mythwrought-world-ascension-v120',
  });
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const { stage } = openVillagePlacementStage(paving, scope);
  assert.equal(stage.road.length, 678);
  const { before, staged } = stage;
  const keyOptions = { includePack3: Object.hasOwn(before, 'pack3') };
  const groups = villagePlacementSaveKeys(scope.seed, keyOptions);
  const [primary, journal] = groups.pack2;
  const verifyWriteAuthority = ({ seed, generator, site }) => seed === scope.seed && generator === scope.generator && site === scope.site;

  for (const [phase, stopAt, writtenSlots] of [['backup', journal, 1], ['journal', primary, 2]]) {
    await t.test(`after the Pack 2 ${phase} write`, async () => {
      const storage = storageForVillageImage(scope.seed, before);
      await withVillagePlacementOwner({ storage, isolated: false, scope, verifyWriteAuthority }, async owner => {
        assert.equal((await owner.prepare(paving)).state, 'prior');
        const writes = [];
        await assert.rejects(owner.apply(port => writeStagedVillagePaving({
          ...port,
          setItem(key, bytes) {
            if (key === stopAt) throw Error('Interrupted original paving');
            port.setItem(key, bytes);
            writes.push(key);
          },
        }, scope, paving)), /exact village paving could not be applied/);
        assert.equal(writes.length, writtenSlots);
        const interrupted = owner.read();
        assert.equal(interrupted.state, 'partial');
        assert.equal(interrupted.ownerStates.pack2, 'staged-prefix');
        assert.equal(interrupted.ownerStates.base, 'prior');
        const repairedKeys = [], write = storage.setItem;
        storage.setItem = (key, bytes) => {
          write(key, bytes);
          repairedKeys.push(key);
        };
        assert.deepEqual(owner.repair(), { ok: true, state: 'staged', repaired: true });
        assert.ok(repairedKeys.includes(primary));
        assert.ok(repairedKeys.includes(groups.base[0]));
        assert.ok(repairedKeys.indexOf(primary) < repairedKeys.indexOf(groups.base[0]));
      });
      assert.deepEqual(readVillagePlacementSave(storage, scope.seed, keyOptions), staged);
      const { source, world } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
      assert.equal(source, 'primary');
      for (const { at, state } of stage.road) assert.deepEqual(world.getPack2State(...at), state);
    });
  }
});

test('hearth Pack 1 construction preserves its resolved variant and transformed explicit support', async () => {
  const seed = 180;
  const generator = 'mythwrought-world-ascension-v45';
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const { storage, staged, layers } = await openVillageDraft(world);
  const at = ([x, y, z]) => [500 - z, 24 + y, 500 + x];
  const foliage = { at: [2, 0, 0], asset: 'pack1:052', numericId: 27, orientation: 'north' };
  const cornice = { at: [0, 0, 0], asset: 'pack1:005', orientation: 'north' };
  const supportAt = [2, 0, 1];
  const plan = { foundation: [], foundationCells: 0, turns: 1 };
  assert.ok(staged.set(...at(supportAt), BLOCK.STONE));
  const overlay = { staticPlacements: [cornice, foliage], doors: [] };
  assert.throws(() => placeHouses(staged, layers, [{ overlay, plan, at }]), /explicit adjacent wall support/);
  assert.equal(layers.manual14.layer.size(), 0);
  placeHouses(staged, layers, [{ overlay: { ...overlay, staticPlacements: [cornice, { ...foliage, supportAt }] }, plan, at }]);
  assert.ok(saveM2World(storage, staged).ok);

  const { world: cold } = openM2World(storage, planM2WorldChoice(String(seed)));
  const { layer, blocked } = createManual14SavedBridge(cold, storage);
  assert.equal(blocked, null);
  const savedCornice = layer.get(at(cornice.at));
  assert.deepEqual([savedCornice.numericId, savedCornice.orientation, savedCornice.variant], [13, 1, 'lower']);
  const savedFoliage = layer.get(at(foliage.at));
  assert.equal(savedFoliage.numericId, foliage.numericId);
  assert.deepEqual(savedFoliage.supportAt, at(supportAt));
});

test('native paving and its cold repair keep the exact mounted Pack 3 v1 generation', async () => {
  const fixture = new URL('../docs/developer-checkpoints/evidence/2026-12-04/v309-snow-cottage-roof.json', import.meta.url);
  const { site, plan } = JSON.parse(await readFile(fixture, 'utf8'));
  const seed = 180, generator = 'mythwrought-world-ascension-v45', chooser = planM2WorldChoice(String(seed));
  const scope = { site: site.id, seed, generator };
  const keyOptions = { includePack3: true };
  const source = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const { storage, layers } = await openVillageDraft(source, undefined, keyOptions);
  const roof = { at: [-1889, 22, 364], asset: 'pack3:023', orientation: 'north' };
  assert.ok(layers.pack3.placeMany([roof]).ok);
  const [roofKey] = villagePlacementSaveKeys(seed, keyOptions).pack3;
  const { worldId, format } = JSON.parse(storage.getItem(roofKey));
  const mountedRaw = JSON.stringify({ entries: [roof], worldId, seed, format }, null, 2);
  storage.setItem(roofKey, mountedRaw);

  const { world } = openM2World(storage, chooser);
  const mounted = createPack3LiveBridge(world, storage);
  assert.equal(mounted.getAt(...roof.at)?.asset, roof.asset);
  const route = [[-1985, 13, 345], [-1984, 14, 345], [-1983, 14, 345]];
  const prepare = () => prepareVillageRoadPlacement({ getWorld: () => world, storage, site, route,
    plots: [plan], reserved: () => false, verifyNavigation: true });
  const paved = prepare();
  assert.ok(paved.ok, JSON.stringify(paved));
  const { stage } = openVillagePlacementStage(paved.record, scope);
  assert.deepEqual(stage.before.pack3, [mountedRaw, null]);
  assert.deepEqual(stage.staged.pack3, stage.before.pack3);
  assert.deepEqual(stage.road.map(cell => cell.at), [[-1984, 13, 345]]);

  const target = storageForVillageImage(seed, stage.staged);
  const [basePrimary] = villagePlacementSaveKeys(seed, keyOptions).base;
  target.setItem(basePrimary, stage.before.base[0]);
  assert.deepEqual(repairVillagePlacementSave(target, { seed, before: stage.before, staged: stage.staged,
    hasWriteAuthority: value => value === seed }), { ok: true, state: 'staged', repaired: true });
  assert.deepEqual(readVillagePlacementSave(target, seed, keyOptions), stage.staged);
  const { world: cold } = openM2World(target, chooser);
  assert.deepEqual(cold.getPack2State(...stage.road[0].at), stage.road[0].state);
  assert.equal(createPack3LiveBridge(cold, target).getAt(...roof.at)?.asset, roof.asset);

  // A different byte image is stale even when it explains exactly the same cells.
  storage.setItem(roofKey, JSON.stringify(JSON.parse(mountedRaw)));
  assert.deepEqual(prepare(), { ok: false, state: 'unsaved-source' });
  storage.setItem(roofKey, mountedRaw);
  assert.ok(mounted.runtime.placeMany([{ ...roof, at: [-1888, 22, 364] }]));
  assert.deepEqual(prepare(), { ok: false, state: 'unsaved-source' });
  assert.equal(storage.getItem(roofKey), mountedRaw);
});

test('the native oasis bridge protects a Pack 3 save from another tab and binds the mounted generation', async () => {
  const original = new URL('../docs/developer-checkpoints/evidence/2026-12-04/v294-natural-oasis-village-native.json', import.meta.url);
  const crossing = new URL('../docs/developer-checkpoints/evidence/2026-12-04/v308-oasis-bridge-native.json', import.meta.url);
  const { scope, plotted } = JSON.parse(await readFile(original, 'utf8'));
  const { start, end, deck } = JSON.parse(await readFile(crossing, 'utf8'));
  const { seed, generator } = scope, chooser = planM2WorldChoice(String(seed));
  const site = { id: scope.site, classification: 'village', biome: 'desert' };
  const plots = plotted.map(({ id: canonicalId, version: sourceVersion, origin, turns }) =>
    ({ canonicalId, sourceVersion, origin, turns }));
  const initial = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const { storage, staged: world } = await openVillageDraft(initial);
  assert.ok(world.set(2007, 8, -525, BLOCK.AIR));
  assert.ok(world.placePack2(2007, 8, -525, 71, groundCell(71, 1)));
  assert.ok(saveM2World(storage, world).ok);
  const keyOptions = { includePack3: true };
  const before = readVillagePlacementSave(storage, seed, keyOptions);
  const prepare = source => prepareVillageBridgePlacement({ getWorld: () => source, storage, site, start, end, plots, reserved: () => false });
  const authority = { storage, isolated: false, scope, verifyWriteAuthority: ({ seed: actual }) => seed === actual };
  const candidate = prepare(world);
  assert.ok(candidate.ok, JSON.stringify(candidate));
  const { stage: legacy } = openVillagePlacementStage(candidate.record, scope);
  assert.equal(Object.hasOwn(legacy.before, 'pack3'), false);

  const external = createPack3LiveBridge(openM2World(storage, chooser).world, storage);
  const at = deck[0], asset = 'pack3:025';
  assert.ok(external.placeMany([{ at, asset, orientation: 0 }]).ok);
  assert.deepEqual(await candidate.place({ ...authority, record: candidate.record }), { ok: false, state: 'stale-bridge' });
  assert.equal(storage.getItem(villagePlacementWitnessKey(seed)), null);
  const after = readVillagePlacementSave(storage, seed, keyOptions);
  assert.deepEqual(after.base, before.base);
  assert.deepEqual(after.pack3, [external.lastSeenRaw, null]);
  // The old witness can still exist after a base writer stopped at its journal.
  const paused = storageForVillageImage(seed, legacy.before);
  const [baseKey, journal, backup] = villagePlacementSaveKeys(seed, keyOptions).base;
  paused.setItem(journal, legacy.staged.base[1]);
  paused.setItem(backup, legacy.staged.base[2]);
  paused.setItem(external.key, external.lastSeenRaw);
  assert.deepEqual(repairVillagePlacementSave(paused, { seed, before: legacy.before, staged: legacy.staged,
    hasWriteAuthority: value => value === seed }), { ok: false, state: 'owner-verification-failed' });
  assert.equal(paused.getItem(baseKey), legacy.before.base[0]);
  assert.equal(paused.getItem(external.key), external.lastSeenRaw);

  const initialCold = openM2World(storage, chooser).world;
  assert.equal(initialCold.get(...at), BLOCK.AIR);
  const saved = createPack3LiveBridge(initialCold, storage);
  assert.equal(saved.getAt(...at)?.asset, asset);
  assert.ok(saved.mutate({ mode: 'mine', cell: at, rebuild() {} }).ok);
  const upper = [at[0], 22, at[2]];
  assert.ok(saved.placeMany([{ at: upper, asset, orientation: 0 }]).ok);
  paused.setItem(saved.key, saved.lastSeenRaw);
  assert.deepEqual(repairVillagePlacementSave(paused, { seed, before: legacy.before, staged: legacy.staged,
    hasWriteAuthority: value => value === seed }), { ok: true, state: 'staged', repaired: true });
  assert.equal(paused.getItem(saved.key), saved.lastSeenRaw);
  const valid = prepare(initialCold);
  assert.ok(valid.ok, JSON.stringify(valid));
  const { stage } = openVillagePlacementStage(valid.record, scope);
  const roofs = [saved.lastSeenRaw, storage.getItem(saved.backupKey)];
  assert.deepEqual(stage.before.pack3, roofs);
  assert.deepEqual(stage.staged.pack3, roofs);
  assert.equal((await valid.place({ ...authority, record: valid.record })).state, 'staged');
  const cold = openM2World(storage, chooser).world;
  assert.ok(deck.every(cell => cold.get(...cell) === BLOCK.WOOD));
  assert.deepEqual(readVillagePlacementSave(storage, seed, keyOptions).pack3, roofs);
  assert.equal(createPack3LiveBridge(cold, storage).getAt(...upper)?.asset, asset);
});

test('native paving refuses an unrecorded Pack 3 obstruction during live use and legacy recovery', async () => {
  const fixture = new URL('../docs/developer-checkpoints/evidence/2026-12-04/v309-snow-cottage-roof.json', import.meta.url);
  const { site, plan } = JSON.parse(await readFile(fixture, 'utf8'));
  const seed = 180, generator = 'mythwrought-world-ascension-v45', chooser = planM2WorldChoice(String(seed));
  const scope = { site: site.id, seed, generator };
  const source = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const { storage, staged: world } = await openVillageDraft(source);
  const route = [[-1985, 13, 345], [-1984, 14, 345], [-1983, 14, 345]];
  const prepare = (disk, mounted) => prepareVillageRoadPlacement({ getWorld: () => mounted, storage: disk, site, route,
    plots: [plan], reserved: () => false, verifyNavigation: true });
  const candidate = prepare(storage, world);
  assert.ok(candidate.ok, JSON.stringify(candidate));
  const { stage } = openVillagePlacementStage(candidate.record, scope);
  assert.equal(Object.hasOwn(stage.before, 'pack3'), false);
  assert.equal(Object.hasOwn(stage.staged, 'pack3'), false);
  assert.equal(createHash('sha256').update(candidate.record).digest('hex'),
    '54c19ac0e5407bde63ce82b7648be77c80e1a660848255545a2733e7bc1aa5d1');
  const authority = { storage, isolated: false, scope, verifyWriteAuthority: ({ seed: actual }) => seed === actual };
  const otherOwner = createPack3LiveBridge(openM2World(storage, chooser).world, storage);
  const obstructed = route[1];
  assert.ok(otherOwner.placeMany([{ at: obstructed, asset: 'pack3:025', orientation: 0 }]).ok);
  const roofBytes = otherOwner.lastSeenRaw;
  const keyOptions = { includePack3: true };
  const expectedBefore = { ...stage.before, pack3: [roofBytes, null] };

  const result = await candidate.place({ ...authority, record: candidate.record });
  assert.equal(result.state, 'stale-road');
  assert.equal(storage.getItem(villagePlacementWitnessKey(seed)), null);
  assert.deepEqual(readVillagePlacementSave(storage, seed, keyOptions), expectedBefore);
  assert.throws(() => writeStagedVillagePaving(storage, scope, candidate.record), /exact village paving could not be applied/);
  const extension = 'street-' + route.at(-1).join('-');
  const street = encodeVillagePlacementStage({ ...scope, plans: [plan],
    before: stage.before, staged: stage.staged, extension });
  assert.equal(writeReviewedVillageSave(storage, openVillagePlacementStage(street, scope).stage), false);
  assert.equal(inspectVillagePlacementStage(storage, candidate.record, scope, { preparing: true }).state, 'unknown-bytes');
  assert.deepEqual(readVillagePlacementSave(storage, seed, keyOptions), expectedBefore);

  const base = villagePlacementSaveKeys(seed).base;
  const interrupted = storageForVillageImage(seed, stage.staged);
  interrupted.setItem(base[0], stage.before.base[0]);
  interrupted.setItem(otherOwner.key, roofBytes);
  const paused = readVillagePlacementSave(interrupted, seed, keyOptions);
  assert.deepEqual(repairVillagePlacementStage(interrupted, candidate.record, scope, value => value === seed),
    { ok: false, state: 'unknown-bytes' });
  assert.deepEqual(readVillagePlacementSave(interrupted, seed, keyOptions), paused);

  // A historically staged road is still recognized. Reconstruct its physical
  // prior false success to verify the competing roof obstructs both walks.
  const blockedDisk = storageForVillageImage(seed, { ...stage.staged, pack3: [roofBytes, null] });
  const { world: blocked } = openM2World(blockedDisk, chooser);
  assert.equal(createPack3LiveBridge(blocked, blockedDisk).getAt(...obstructed)?.asset, 'pack3:025');
  const blockedRoutes = verifyPavedVillageConnections(blocked, [route]);
  for (const direction of ['forward', 'reverse']) {
    assert.equal(blockedRoutes[direction].reason, 'TARGET_NOT_REACHED');
    assert.deepEqual(blockedRoutes[direction].blockedAt, { x: obstructed[0], feet: obstructed[1], z: obstructed[2] });
  }
  assert.equal(inspectVillagePlacementStage(blockedDisk, candidate.record, scope).state, 'staged');

  const clean = storageForVillageImage(seed, stage.before);
  const { world: cleanWorld } = openM2World(clean, chooser);
  const accepted = prepare(clean, cleanWorld);
  assert.equal(accepted.record, candidate.record);
  assert.equal((await accepted.place({ ...authority, storage: clean, record: accepted.record })).state, 'staged');
  assert.deepEqual(readVillagePlacementSave(clean, seed), stage.staged);
  const { world: reopened } = openM2World(clean, chooser);
  assert.deepEqual(verifyPavedVillageConnections(reopened, [route]), { ok: true });
});

test('deferred Pack 5 hydration protects the exact Yarrowbrook quilt from every construction writer', async () => {
  const file = new URL('../docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-neg1777979795-v1226-production-stage.json.gz', import.meta.url);
  const { paving } = JSON.parse(gunzipSync(await readFile(file)));
  const scope = villagePlacementStageScope(paving);
  assert.deepEqual(scope, { site: 'civ:surface-v1:-1777979795:-2:0', seed: -1777979795, generator: 'mythwrought-world-ascension-v120' });
  const { stage } = openVillagePlacementStage(paving, scope);
  const { seed } = scope, chooser = planM2WorldChoice(String(seed)), keyOptions = { includePack3: true };
  const storage = storageForVillageImage(seed, stage.staged);
  const { world } = openM2World(storage, chooser);
  let pack3 = createPack3LiveBridge(world, storage), manual14 = createManual14SavedBridge(world, storage), pack5;
  world.manual14Layer = manual14.layer;
  assert.equal(pack3.runtime.size(), 240);
  assert.equal(manual14.layer.size(), 89);
  const furniture = JSON.parse(stage.staged.pack5[0]);
  const quilt = [-1172, 10, 258], [x, , z] = quilt;
  assert.equal(furniture.entries.length, 14);
  assert.ok(furniture.entries.some(row => JSON.stringify(row) === JSON.stringify([...quilt, 'pack5:082', 0, 'wanderer-quilt'])));
  assert.equal(world.get(...quilt), BLOCK.AIR);

  const player = { x: 100, feet: 20, z: 100 };
  const blocker = options => savedPack5EditBlocker(storage, world, options);
  const builder = createManualFivePackLiveBuilder({ getWorld: () => world, getManual14: () => manual14,
    getPack3: () => pack3, getPack5: () => pack5, getPlayer: () => player, storage, canEdit: () => true,
    getEditBlocker: () => blocker()?.reason, rebuildPack2() {}, rebuildPack3() {} });
  const roof = { asset: 'pack3:069', at: quilt, orientation: 1 };
  const trim = { asset: 'pack1:001', at: [x, 48, z], variant: 'lower' };
  const post = { asset: MANUAL_FIVE_PACK_CATALOG.find(row => row.numericId === 59).symbol, at: [x + 2, 48, z] };
  assert.equal(blocker()?.state, 'pending');
  assert.equal(blocker({ loading: true })?.state, 'loading');
  assert.equal(blocker({ failure: 'player-overlap' })?.state, 'retry');
  assert.equal(blocker({ failure: 'unavailable' })?.state, 'protected');
  for (const entry of [roof, trim, post]) assert.deepEqual(await builder.place(entry), { ok: false, reason: blocker().reason });
  assert.deepEqual(builder.placeManual14Batch([trim]), { ok: false, reason: blocker().reason });
  assert.deepEqual(readVillagePlacementSave(storage, seed, keyOptions), stage.staged);
  assert.equal(JSON.stringify(world.save()), stage.staged.base[0]);

  ({ pack3, manual14, pack5 } = mountSettlementConstruction(world, storage, keyOptions));
  assert.equal(blocker(), null);
  assert.equal(pack5.layer.cell(quilt)?.variant, 'wanderer-quilt');
  assert.deepEqual(pack5.snapshot(), furniture);
  assert.deepEqual(readVillagePlacementSave(storage, seed, keyOptions), stage.staged);
  assert.match((await builder.place(roof)).reason, /overlaps live terrain or another physical pack/);
  assert.equal(world.set(...quilt, BLOCK.STONE), false);
  assert.ok(builder.placeManual14Batch([trim]).ok);
  assert.ok((await builder.place(post)).ok);
  const terrain = [x + 4, 48, z];
  assert.ok(world.set(...terrain, BLOCK.STONE));
  const ordinary = applyBlockAction(world, [terrain[0] + .5, 51, z + .5], [0, -1, 0],
    'place', BLOCK.WOOD, player, () => {});
  assert.ok(ordinary.ok, JSON.stringify(ordinary));
  assert.deepEqual(ordinary.cell, [terrain[0], terrain[1] + 1, terrain[2]]);
  assert.equal(world.get(...ordinary.cell), BLOCK.WOOD);
  assert.deepEqual(pack5.snapshot(), furniture);
  assert.deepEqual(readVillagePlacementSave(storage, seed, keyOptions).pack5, stage.staged.pack5);
});

test('ordinary same-seed City and Town refuse aggregate Manual 1/4 capacity before a draft write', async () => {
  const [city, town] = await Promise.all([
    ['ordinary-sunford-city-v1188-native-construction-and-paving.json.gz',
      '1c863e7252a15a6b12a6fbf79d53e5ac6b8936642387b0d4a0c2bd05c5519350'],
    ['ordinary-second-desert-town-v1108-native-stages.json.gz',
      '6dd11b16235c4e902f6bf45274f871afb1081cfce2f9ab077a2d469c6bcd5f9e'],
  ].map(async ([name, digest]) => {
    const file = new URL('../docs/developer-checkpoints/evidence/2026-12-14/' + name, import.meta.url);
    const { placement, paving } = JSON.parse(gunzipSync(await readFile(file)));
    const scope = villagePlacementStageScope(paving);
    assert.equal(createHash('sha256').update(paving).digest('hex'), digest);
    assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
    return openVillagePlacementStage(paving, scope).stage;
  }));
  assert.equal(city.seed, 1775983142);
  assert.equal(town.seed, city.seed);
  assert.equal(town.generator, city.generator);
  assert.deepEqual([city.plots.length, town.plots.length], [20, 14]);
  const from = stage => JSON.parse(stage.staged.manual14[0]).entries;
  const cityRows = from(city), townRows = from(town);
  assert.deepEqual([cityRows.length, townRows.length], [1148, 987]);
  assert.equal(new Set([...cityRows, ...townRows].map(({ at }) => at.join(','))).size, 2135);

  const storage = storageForVillageImage(town.seed, town.staged);
  const { world } = openM2World(storage, planM2WorldChoice(String(town.seed)));
  const layers = mountSettlementConstruction(world, storage, { allowCompactPack1: true });
  const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const cells = rows => rows.map(row => row.at.join(',')).sort();
  assert.equal(layers.manual14.layer.size(), 987);
  const mounted = layers.manual14.snapshot();
  assert.equal(digest(cells(mounted.entries)), digest(cells(townRows)));
  const keyOptions = { includePack3: true };
  const before = digest(readVillagePlacementSave(storage, town.seed, keyOptions));
  const draft = { overlay: { staticPlacements: cityRows } };
  assert.throws(() => requireSettlementOverlayCapacity(layers, [draft]),
    error => error instanceof SettlementLayoutRefusal && error.message === 'Manual 1/4 seed overlay capacity: 2135 cells exceed 2048');
  assert.equal(digest(readVillagePlacementSave(storage, town.seed, keyOptions)), before);
  assert.equal(digest(layers.manual14.snapshot()), digest(mounted));
});

test('a cold original Yarrowbrook journal can receive the next stock furnishing edit', async () => {
  const file = new URL('../docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-neg1777979795-v1226-production-stage.json.gz', import.meta.url);
  const { paving } = JSON.parse(gunzipSync(await readFile(file)));
  assert.equal(createHash('sha256').update(paving).digest('hex'), '28467aec7f12c180be77dbb805040f097ccc3364061e4b3a8bd9b404bf8e104e');
  const scope = villagePlacementStageScope(paving);
  const { stage } = openVillagePlacementStage(paving, scope);
  const { seed } = scope, choice = planM2WorldChoice(String(seed));
  const owners = { includePack3: true };
  const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const [primary, journal, backup] = villagePlacementSaveKeys(seed, owners).pack5;
  const source = storageForVillageImage(seed, stage.staged);
  const image = storage => readVillagePlacementSave(storage, seed, owners);
  function mount(storage) {
    const { world } = openM2World(storage, choice);
    return { world, pack5: mountSettlementConstruction(world, storage, owners).pack5 };
  }
  function aimAtQuilt(world, adapter, stance, cell) {
    const [x, feet, z] = stance;
    assert.equal(collides(world, x, feet, z), false);
    assert.equal(collides(world, x, feet - .05, z), true);
    const eye = [x, feet + 1.55, z], vector = cell.map((value, axis) => value + .5 - eye[axis]);
    const length = Math.hypot(...vector), direction = vector.map(value => value / length);
    const target = adapter.inspect(eye, direction);
    assert.deepEqual(target.shape.cell, cell);
    assert.ok(target.legacy && target.shape.distance < target.legacy.distance);
    return [eye, direction];
  }
  let interrupted;
  const capture = { ...source, setItem(key, bytes) {
    source.setItem(key, bytes);
    if (key === journal) interrupted = image(source);
  } };
  const { world: initialWorld, pack5: first } = mount(capture);
  const firstQuilt = [-1172, 10, 258], secondQuilt = [-1157, 10, 264];
  const firstStance = [-1171.5, 10.01, 257.5], secondStance = [-1156.5, 10.01, 263.5];
  assert.equal(first.layer.count(), 14);
  assert.ok(first.removeFacing(...aimAtQuilt(initialWorld, first, firstStance, firstQuilt)).ok);
  assert.equal(first.layer.count(), 13);
  assert.equal(interrupted.pack5[0], stage.staged.pack5[0]);
  const acceptedRaw = JSON.parse(interrupted.pack5[1]).raw;
  assert.equal(acceptedRaw, JSON.stringify(first.snapshot()));

  const retained = storageForVillageImage(seed, interrupted);
  let refuse;
  const writable = { ...retained, setItem(key, bytes) {
    retained.setItem(key, bytes);
    if (key === refuse) {
      refuse = null;
      throw Error('Interrupted continuation write');
    }
  } };
  const { world: resumedWorld, pack5: resumed } = mount(writable);
  assert.deepEqual(resumed.load, { source: 'journal', recovered: true, count: 13 });
  assert.equal(JSON.stringify(resumed.snapshot()), acceptedRaw);
  assert.equal(resumed.layer.cell(firstQuilt), null);
  const secondAim = aimAtQuilt(resumedWorld, resumed, secondStance, secondQuilt);

  for (const key of [backup, journal, primary]) {
    refuse = key;
    const rejected = resumed.removeFacing(...secondAim);
    assert.equal(refuse, null);
    assert.equal(rejected.ok, false);
    assert.match(rejected.reason, /placement rolled back/);
    assert.equal(digest(image(retained)), digest(interrupted));
    assert.equal(JSON.stringify(resumed.snapshot()), acceptedRaw);
  }

  assert.ok(resumed.removeFacing(...secondAim).ok);
  const saved = image(retained);
  assert.equal(saved.pack5[2], acceptedRaw);
  assert.equal(JSON.parse(saved.pack5[1]).raw, saved.pack5[0]);
  for (const owner of Object.keys(saved)) {
    if (owner !== 'pack5') assert.equal(digest(saved[owner]), digest(interrupted[owner]));
  }
  const { pack5: cold } = mount(retained);
  const expected = JSON.parse(acceptedRaw);
  expected.entries = expected.entries.filter(row => row.slice(0, 3).join(',') !== secondQuilt.join(','));
  assert.equal(expected.entries.length, 12);
  assert.deepEqual(cold.snapshot(), expected);
});

test('a controlled original Duneclasp terrain cut reopens from the exact v11 write prefixes', async t => {
  const archive = new URL('../docs/developer-checkpoints/evidence/2026-12-11/v495-duneclasp-gates.stage.json.gz', import.meta.url);
  const sha = raw => createHash('sha256').update(raw).digest('hex');
  const compressed = await readFile(archive);
  assert.equal(sha(compressed), '34974b303d368db65272719b3aa7e7edfbe596c620c2f082bb7f8642a101c050');
  const { record: original } = JSON.parse(gunzipSync(compressed));
  assert.equal(sha(original), '93c7b616b1f62667b663a140e35efb26e601270942a1cc8fec907f5590173199');
  const scope = villagePlacementStageScope(original);
  assert.deepEqual(scope, { site: 'civ:surface-v1:-88:-9:10', seed: -88, generator: 'mythwrought-world-ascension-v45' });
  const { stage: originalStage } = openVillagePlacementStage(original, scope);
  const { seed } = scope, before = originalStage.staged, choice = planM2WorldChoice(String(seed));
  assert.equal(JSON.parse(original).version, 11);
  assert.deepEqual(openVillagePlacementStageForPlans(original, scope, originalStage.plots), { state: 'unmatched-stage' });
  const cut = [-6597, 10, 8307], historic = [-6597, 10, 8308];
  const historicEdit = [...historic, BLOCK.STONE];
  const priorHistoric = JSON.parse(originalStage.before.base[0]).edits.find(row => row.slice(0, 3).join(',') === historic.join(','));
  assert.deepEqual(priorHistoric, historicEdit);

  // Generate a private native draft on the exact historical placement. This
  // check exercises the save path while the production terrain planner owns
  // placement, clearance and protection authorization separately.
  const draft = storageForVillageImage(seed, before);
  const source = openM2World(draft, choice);
  assert.equal(source.source, 'primary');
  assert.equal(JSON.stringify(source.base.save()) === before.base[0], true);
  assert.equal(source.world.get(...cut), 261);
  assert.equal(source.base.edits.has(cut.join(',')), false);
  assert.equal(source.world.get(cut[0], cut[1] + 1, cut[2]), BLOCK.AIR);
  assert.equal(source.base.edits.get(historic.join(',')), BLOCK.STONE);
  const neighbors = [[-6596, 10, 8307], [-6598, 10, 8307], historic, [-6597, 10, 8306], [-6597, 9, 8307]];
  const nearbyBefore = neighbors.map(at => source.world.get(...at));

  const expected = JSON.parse(before.base[0]);
  assert.equal(expected.schema, 1);
  expected.edits.push([...cut, BLOCK.AIR]);
  expected.edits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  assert.ok(source.world.set(...cut, BLOCK.AIR));
  assert.ok(saveM2World(draft, source.world).ok);
  const after = readVillagePlacementSave(draft, seed);
  assert.equal(after.base[0] === JSON.stringify(expected), true, 'The one AIR row is the only schema-1 primary difference');
  assert.equal(after.base[2] === before.base[0], true, 'The last exact primary is previous-good');
  assert.equal(sha(after.base[0]), 'acaf33125e1f0a4583554bb78a6f743f2edefe8fc8413c810a1cece051ea3746');
  const shapeDigests = image => Object.fromEntries(Object.entries(image).map(([owner, slots]) =>
    [owner, slots.map(raw => raw === null ? null : sha(raw))]));
  for (const owner of Object.keys(before)) {
    if (owner !== 'base') assert.deepEqual(shapeDigests(after)[owner], shapeDigests(before)[owner]);
  }

  const record = encodeVillagePlacementStage({ ...scope, plans: originalStage.plots, before, staged: after,
    extension: 'terrain-air-recovery-fixture' });
  const wrapper = JSON.parse(record);
  assert.equal(wrapper.version, 11);
  assert.deepEqual(JSON.parse(wrapper.raw).staged.base[0].delta, [[...cut, BLOCK.AIR]]);
  assert.equal(sha(record), 'd981384470b88beea3d6b0a2f5281c0f4d7e9910239235f992a60ed9b28013b4');
  const { stage } = openVillagePlacementStage(record, scope);
  assert.deepEqual(shapeDigests(stage.before), shapeDigests(before));
  assert.deepEqual(shapeDigests(stage.staged), shapeDigests(after));

  const [primary, journal, backup] = villagePlacementSaveKeys(seed).base;
  const witness = villagePlacementWitnessKey(seed);
  const verifyWriteAuthority = identity => identity.seed === seed &&
    identity.site === scope.site && identity.generator === scope.generator;
  const service = storage => ({ storage, scope, isolated: false, verifyWriteAuthority });
  const phases = [
    { label: 'ordinary staged apply', stopBefore: null, written: [backup, journal, primary], state: 'staged', base: 'staged' },
    { label: 'previous-good prefix', stopBefore: journal, written: [backup], state: 'partial', base: 'staged-backup' },
    { label: 'journal prefix', stopBefore: primary, written: [backup, journal], state: 'journal-recoverable', base: 'staged-journal' },
  ];
  for (const phase of phases) {
    await t.test(phase.label, async () => {
      const storage = storageForVillageImage(seed, before);
      let prefix;
      await withVillagePlacementOwner(service(storage), async owner => {
        assert.equal((await owner.prepare(record)).state, 'prior');
        assert.deepEqual(owner.repair(), { ok: false, state: 'prior' });
        assert.deepEqual(shapeDigests(readVillagePlacementSave(storage, seed)), shapeDigests(before));
        const written = [];
        const apply = () => owner.apply(port => {
          assert.ok(writeReviewedVillageSave({ ...port, setItem(key, bytes) {
            if (key === phase.stopBefore) throw Error('Controlled terrain write interruption');
            port.setItem(key, bytes);
            written.push(key);
          } }, stage));
        });
        if (phase.stopBefore) await assert.rejects(apply(), /Controlled terrain write interruption/);
        else assert.equal((await apply()).state, 'staged');
        assert.deepEqual(written, phase.written);
        const status = owner.read();
        assert.equal(status.state, phase.state);
        assert.equal(status.ownerStates.base, phase.base);
        prefix = readVillagePlacementSave(storage, seed);
      });

      // Reacquire the existing writer on a cold copy of only the stored bytes.
      const cold = storageForVillageImage(seed, prefix);
      cold.setItem(witness, storage.getItem(witness));
      if (phase.stopBefore) {
        assert.equal(prefix.base[0] === before.base[0], true);
        assert.equal(prefix.base[2] === after.base[2], true);
        const pending = openM2World(cold, choice);
        assert.equal(pending.source, phase.stopBefore === primary ? 'journal' : 'primary');
        assert.equal(pending.world.get(...cut), phase.stopBefore === primary ? BLOCK.AIR : 261);
        assert.deepEqual(shapeDigests(readVillagePlacementSave(cold, seed)), shapeDigests(prefix));
      }
      await withVillagePlacementOwner(service(cold), async owner => {
        assert.equal(owner.read().state, phase.state);
        assert.deepEqual(owner.repair(), { ok: true, state: 'staged', repaired: Boolean(phase.stopBefore) });
      });
      assert.deepEqual(shapeDigests(readVillagePlacementSave(cold, seed)), shapeDigests(after));
      const reopened = openM2World(cold, choice);
      assert.equal(reopened.source, 'primary');
      assert.equal(reopened.world.get(...cut), BLOCK.AIR);
      assert.equal(reopened.base.edits.get(cut.join(',')), BLOCK.AIR);
      assert.equal(reopened.base.edits.get(historic.join(',')), BLOCK.STONE);
      assert.deepEqual(neighbors.map(at => reopened.world.get(...at)), nearbyBefore);
      assert.equal(JSON.stringify(reopened.base.save()) === after.base[0], true);
    });
  }
});
