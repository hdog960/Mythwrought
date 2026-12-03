import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { WATER_CANDIDATE_ID, waterCell } from '../../src/block-packs/pack-2/water.mjs';
import { createManual14SavedBridge } from '../../src/builder-assets/manual14-layer.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { classifyVillagePlacementRecovery } from '../../src/civilization/placement-recovery.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMountainV8IsolatedWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { BIOME_PROFILE_SUFFIX } from '../../src/manual-biomes/profile-storage.mjs';
import { pack2StorageKey } from '../../src/pack2-world.mjs';
import { createPack5LiveAdapter } from '../../src/pack5-integration/live-adapter.mjs';
import { pack5SidecarKey } from '../../src/pack5-integration/sidecar-storage.mjs';
import { SAVE_BACKUP_SUFFIX, SAVE_JOURNAL_SUFFIX } from '../../src/persistence.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { worldSlotKey } from '../../src/seeds.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';

const liveIds = { 'live:stone': BLOCK.STONE, 'live:wood': BLOCK.WOOD, 'live:crystal': BLOCK.CRYSTAL };
const sha256 = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function mountConstruction(world, storage) {
  const manual14 = createManual14SavedBridge(world, storage);
  assert.equal(manual14.blocked, null);
  world.manual14Layer = manual14.layer;
  world.manual14Collision = manual14.collision;
  const pack5 = createPack5LiveAdapter(world, { storage });
  world.pack5Layer = pack5.layer;
  world.pack5Collision = pack5.collision;
  return { manual14, pack5 };
}

function placeHouse(world, { manual14, pack5 }, overlay, plan, at) {
  for (const { x, z, fromY, toYExclusive } of plan.foundation) {
    for (let y = fromY; y < toYExclusive; y++) {
      assert.equal(world.get(x, y, z), BLOCK.AIR);
      assert.equal(world.set(x, y, z, BLOCK.STONE), true);
    }
  }
  assert.equal(world.save().edits.length, plan.foundationCells);
  for (const cell of overlay.staticPlacements.filter(cell => Object.hasOwn(liveIds, cell.asset))) {
    const position = at(cell.at);
    assert.equal(world.get(...position), BLOCK.AIR);
    assert.equal(world.set(...position, liveIds[cell.asset]), true);
  }
  const manualRows = [];
  for (const cell of overlay.staticPlacements.filter(cell => !Object.hasOwn(liveIds, cell.asset))) {
    const shape = resolveManualFivePackAsset(cell.asset, { orientation: cell.orientation, variant: cell.variant });
    const orientation = (shape.orientation + plan.turns) % 4;
    const position = at(cell.at);
    if (shape.sourcePack === 2) {
      const rotation = cell.asset === 'pack2:022' ? 0 : orientation;
      assert.equal(world.placePack2(...position, shape.numericId, { rotation }), true);
    } else if (shape.sourcePack === 4) {
      manualRows.push({ at: position, asset: cell.asset, numericId: shape.numericId, orientation });
    } else {
      assert.equal(shape.sourcePack, 5);
      const result = pack5.layer.place(cell.asset, position, orientation, shape.variant);
      assert.equal(result.ok, true, result.reason);
    }
  }
  const manual = manual14.placeMany(manualRows);
  assert.equal(manual.ok, true, manual.reason);
  for (const door of overlay.doors) {
    const rotation = (door.yaw + plan.turns) % 4;
    const state = { rotation, open: true };
    const shape = resolveManualFivePackAsset(door.asset, { orientation: rotation, state });
    for (const cell of door.cells) {
      assert.equal(world.placePack2(...at(cell), shape.numericId, state), true);
    }
  }
  pack5.save();
}

function walkExterior(world, approach, [doorX, doorY, doorZ], crossingZ) {
  const [x, feet, z] = approach.at(-1);
  assert.ok(approach.every(cell => cell[2] === doorZ));
  const p = { x: x + .5, feet, z: crossingZ, yaw: Math.PI / 2,
    vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
  assert.equal(z, Math.floor(crossingZ));
  assert.equal(collides(world, p.x, p.feet, p.z), false);
  const inside = doorX + 1;
  let frames = 0, stepUps = 0;
  for (; frames < 180 && p.x < inside; frames++) {
    const action = stepPlayer(world, p, { forward: 1 }, 1 / 60);
    assert.equal(action.hitWall, false, 'Native approach blocked at ' + JSON.stringify(p));
    if (action.stepped) stepUps++;
  }
  assert.ok(p.x >= inside && Math.abs(p.feet - doorY) < .01 && p.onGround);
  assert.equal(collides(world, p.x, p.feet, p.z), false);
  return { frames, stepUps, from: [x + .5, feet, crossingZ], to: [p.x, p.feet, p.z] };
}

async function stageVillagePlot({ world, overlay, plan }) {
  const { seed, generationProfile: { generator } } = world.base;
  const entries = new Map();
  const raw = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: key => entries.delete(key),
    key: index => [...entries.keys()][index] ?? null,
    get length() { return entries.size; },
  };
  const factory = { databases: async () => [], open: () => assert.fail('Unexpected database access') };
  const disposable = await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator, storage: raw, factory });
  const storage = mountainV8Storage(raw);
  const staged = disposable.world;
  assert.deepEqual(staged.save(), world.save());
  assert.deepEqual(staged.pack2Snapshot(), world.pack2Snapshot());
  const [x, y, z] = plan.origin;
  const { width } = overlay.original.footprint;
  // The adapter's only fixture uses the pinned west-facing quarter-turn.
  assert.equal(plan.turns, 3);
  assert.equal(plan.entrances[0].facing, 'west');
  const at = ([dx, dy, dz]) => [x + dz, y + dy, z + width - 1 - dx];
  const playerAt = ([dx, dy, dz]) => [x + dz, y + dy, z + width - dx];
  const layers = mountConstruction(staged, storage);
  const before = ownerBytes(storage, seed, layers.manual14.key);
  placeHouse(staged, layers, overlay, plan, at);
  return { storage, staged, layers, at, playerAt, before };
}

/** Native terrain and sidecar replay in a disposable store. */
export async function replayVillagePlot({ world, overlay, plan, approach, doorCrossing }) {
  const { storage, staged, layers, at, playerAt } = await stageVillagePlot({ world, overlay, plan });
  const { seed } = staged;
  const saved = saveM2World(storage, staged);
  assert.equal(saved.ok, true, saved.reason);

  const reopened = openM2World(storage, planM2WorldChoice(String(seed)));
  assert.equal(reopened.recovered, false);
  assert.equal(reopened.source, 'primary');
  assert.deepEqual(reopened.base.generationProfile, world.base.generationProfile);
  const loaded = reopened.world;
  const reloaded = mountConstruction(loaded, storage);
  // Pack 5 prefers its journal even when a successful save wrote identical primary bytes.
  assert.equal(reloaded.pack5.load.source, 'journal');
  assert.equal(storage.getItem(pack5SidecarKey(seed)), JSON.stringify(reloaded.pack5.snapshot()));
  assert.deepEqual(loaded.save(), staged.save());
  assert.deepEqual(loaded.pack2Snapshot(), staged.pack2Snapshot());
  assert.deepEqual(reloaded.manual14.snapshot(), layers.manual14.snapshot());
  assert.deepEqual(reloaded.pack5.snapshot(), layers.pack5.snapshot());

  const doorsByCell = new Map(overlay.doors.map(door => [door.portalAt.join(','), door]));
  function center(door) {
    const [left, feet, front, right, , back] = doorCrossing(door);
    return playerAt([(left + right) / 2, feet, (front + back) / 2]);
  }
  for (const cell of overlay.original.walkable) {
    const door = doorsByCell.get(cell.join(','));
    const [a, b, c] = cell;
    const position = door ? center(door) : playerAt([a + .5, b, c + .5]);
    assert.equal(collides(loaded, ...position), false, 'Blocked source walk cell ' + cell);
  }
  const exterior = overlay.doors.find(door => door.from === 'outside');
  const walking = walkExterior(loaded, approach, plan.entrances[0].at, center(exterior)[2]);
  for (const door of overlay.doors) {
    const cells = door.cells.map(at);
    for (const position of cells) {
      const state = loaded.getPack2State(...position);
      assert.equal(state.open, true);
      assert.equal(loaded.updatePack2State(...position, { ...state, open: false }), true);
    }
    assert.equal(collides(loaded, ...center(door)), true);
    for (const position of cells) {
      assert.equal(loaded.updatePack2State(...position, { ...loaded.getPack2State(...position), open: true }), true);
    }
    assert.equal(collides(loaded, ...center(door)), false);
  }
  const snapshots = { base: loaded.save(), pack2: loaded.pack2Snapshot(),
    manual14: reloaded.manual14.snapshot(), pack5: reloaded.pack5.snapshot() };
  assert.deepEqual(snapshots.pack2, staged.pack2Snapshot());
  return {
    schema: snapshots.base.schema, baseEdits: snapshots.base.edits.length,
    pack2Cells: snapshots.pack2.cells.length, manual14Cells: snapshots.manual14.entries.length,
    pack5Instances: snapshots.pack5.entries.length, pack5ReplaySource: reloaded.pack5.load.source,
    walkableCellsChecked: overlay.original.walkable.length,
    doorPairsChecked: overlay.doors.length, exteriorWalk: walking, snapshotSha256: sha256(snapshots),
  };
}

function ownerBytes(storage, seed, manual14) {
  const base = worldSlotKey(seed);
  const profile = base + BIOME_PROFILE_SUFFIX;
  const pack2 = pack2StorageKey(seed);
  const pack5 = pack5SidecarKey(seed);
  const read = (...keys) => keys.map(key => storage.getItem(key));
  return {
    base: read(base, base + SAVE_JOURNAL_SUFFIX, base + SAVE_BACKUP_SUFFIX),
    profile: read(profile, profile + '-journal'),
    pack2: read(pack2, pack2 + '-journal', pack2 + '-backup'),
    manual14: read(manual14, manual14 + ':previous-good'),
    pack5: read(pack5, pack5 + '.journal', pack5 + '.backup'),
  };
}

/** Separate native owner saves under an injected failure in disposable storage. */
export async function auditVillageWriteFailures({ world, overlay, plan, observe }) {
  const results = [];
  for (const stage of ['journal', 'primary']) {
    const { storage, staged, layers, before } = await stageVillagePlot({ world, overlay, plan });
    const { seed } = staged;
    const failedKey = worldSlotKey(seed) + (stage === 'journal' ? SAVE_JOURNAL_SUFFIX : '');
    let failures = 0;
    const fault = {
      getItem: storage.getItem,
      setItem(key, value) {
        if (key === failedKey) {
          failures++;
          throw new Error('Injected base ' + stage + ' write failure');
        }
        storage.setItem(key, value);
      },
    };
    const saved = saveM2World(fault, staged);
    assert.equal(failures, 1);
    assert.equal(saved.ok, false);
    assert.equal(saved.stage, 'base');
    assert.equal(saved.partialCommit, true);
    assert.match(saved.reason, /Injected base/);

    const persisted = ownerBytes(storage, seed, layers.manual14.key);
    assert.deepEqual(persisted.profile, before.profile);
    assert.equal(persisted.base[0], before.base[0]);
    assert.equal(persisted.pack2[0], JSON.stringify(staged.pack2Snapshot()));
    assert.equal(persisted.manual14[0], JSON.stringify(layers.manual14.snapshot()));
    assert.equal(persisted.pack5[0], JSON.stringify(layers.pack5.snapshot()));
    const opened = openM2World(storage, planM2WorldChoice(String(seed)));
    assert.deepEqual(opened.world.pack2Snapshot(), staged.pack2Snapshot());
    let manual14Restored, pack5Restored;
    if (stage === 'journal') {
      assert.equal(opened.source, 'primary');
      assert.equal(opened.recovered, false);
      assert.equal(persisted.base[1], before.base[1]);
      assert.deepEqual(opened.world.save(), world.save());
      const manual14 = createManual14SavedBridge(opened.world, storage);
      assert.match(manual14.blocked, /Missing certified structural mount/);
      assert.throws(() => createPack5LiveAdapter(opened.world, { storage }), /Stored Pack 5 construction is damaged/);
      manual14Restored = false;
      pack5Restored = false;
    } else {
      assert.equal(opened.source, 'journal');
      assert.equal(opened.recovered, true);
      assert.equal(JSON.parse(persisted.base[1]).raw, JSON.stringify(staged.save()));
      assert.deepEqual(opened.world.save(), staged.save());
      const reloaded = mountConstruction(opened.world, storage);
      assert.deepEqual(reloaded.manual14.snapshot(), layers.manual14.snapshot());
      assert.deepEqual(reloaded.pack5.snapshot(), layers.pack5.snapshot());
      manual14Restored = true;
      pack5Restored = true;
    }
    assert.deepEqual(ownerBytes(storage, seed, layers.manual14.key), persisted);
    observe?.(stage, persisted);
    const ownerEvidence = Object.fromEntries(Object.entries(persisted).map(([owner, values]) => [owner, {
      before: sha256(before[owner]), after: sha256(values),
    }]));
    results.push({ failedBaseWrite: stage, partialCommit: saved.partialCommit, ownerEvidence,
      reload: { baseSource: opened.source, baseEdits: opened.world.save().edits.length,
        pack2Cells: opened.world.pack2Snapshot().cells.length, manual14Restored, pack5Restored,
        recovered: opened.recovered },
    });
  }
  return results;
}

export async function auditVillageRecovery({ world, overlay, plan }) {
  const { storage, staged, layers, before } = await stageVillagePlot({ world, overlay, plan });
  const { seed } = staged;
  const saved = saveM2World(storage, staged);
  assert.equal(saved.ok, true, saved.reason);
  const expected = ownerBytes(storage, seed, layers.manual14.key);
  const classify = observed => classifyVillagePlacementRecovery(before, expected, observed);
  const prior = classify(before), complete = classify(expected), writeFailures = {};
  assert.equal(prior.state, 'prior');
  assert.equal(complete.state, 'staged');
  let partialJournal;
  await auditVillageWriteFailures({ world, overlay, plan, observe(stage, observed) {
    writeFailures[stage] = classify(observed);
    if (stage === 'primary') partialJournal = observed;
  } });
  assert.equal(writeFailures.journal.state, 'partial');
  assert.equal(writeFailures.primary.state, 'journal-recoverable');

  const missingConstruction = classify({ ...partialJournal, manual14: before.manual14 });
  assert.equal(missingConstruction.state, 'partial');
  const [x, y, z] = plan.origin;
  assert.equal(staged.placePack2(x + 100, y + 20, z, WATER_CANDIDATE_ID, waterCell()), true);
  const intervening = saveM2World(storage, staged);
  assert.equal(intervening.ok, true, intervening.reason);
  const interveningOwnerWrite = classify(ownerBytes(storage, seed, layers.manual14.key));
  assert.equal(interveningOwnerWrite.state, 'unknown-bytes');
  assert.equal(interveningOwnerWrite.ownerStates.pack2, 'unknown');
  return { prior, complete, writeFailures, missingConstruction, interveningOwnerWrite };
}
