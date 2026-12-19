import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {openNeedlewalkRegister} from '../src/age-of-integration/needlewalk-register.mjs';
import {GAMEPLAY_DB, GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {duplicativeLifePorts} from '../src/duplicative-rpg/stock-world-slots.mjs';
import {needlewalkRegisterLedger, needlewalkRegisterOperation} from '../src/duplicative-rpg/needlewalk-register-projection.mjs';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK, collides, worldKey} from '../src/voxel.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';

test('the exact original Register panel survives the final checkpoint failure and historical replay', async () => {
  const source = new URL('../docs/developer-checkpoints/evidence/2026-12-12/v734-native-needlewatch-ending.json', import.meta.url);
  const {seed, generator, registerReceipts, exactCold, solvedWithoutInspectionDenied, closedChamberDenied} =
    JSON.parse(await readFile(source, 'utf8'));
  assert.ok(exactCold && solvedWithoutInspectionDenied && closedChamberDenied);
  const reveal = registerReceipts.at(-1), outcome = JSON.parse(reveal.outcome);
  const {remove, layoutDigest} = outcome;
  assert.equal(registerReceipts.length, 8);
  assert.equal(remove.length, 9);

  let armAbort = false, aborted = 0, rejectedCell;
  const {indexedDB, databases} = nativeJournalDatabases({abortPut(database, table, key, value) {
    if (!armAbort || database !== 'mythwrought-duplicative-rpg-checkpoints-v1' || table !== 'heads' ||
        key !== String(seed) || value.current.runtime.pending !== null) return false;
    armAbort = false;
    aborted++;
    return true;
  }});
  const saved = new Map();
  const rawStorage = {get length() {return saved.size;}, key: index => [...saved.keys()][index] ?? null,
    getItem: key => saved.get(key) ?? null, setItem: (key, raw) => saved.set(key, raw), removeItem: key => saved.delete(key)};
  const originalKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  const changed = [];
  const stock = {indexedDB, seed, changed: (dimension, cell) => changed.push([dimension, cell]),
    openNative() {
      const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
      const set = world.set.bind(world);
      world.set = (x, y, z, id, rotation) => {
        if (id === BLOCK.AIR && rejectedCell && [x, y, z].every((coordinate, axis) => coordinate === rejectedCell[axis])) {
          rejectedCell = null;
          return false;
        }
        return set(x, y, z, id, rotation);
      };
      return world;
    }};
  const firstLifeDb = 'mythwrought-duplicative-rpg-life-v1:' + seed + ':1:' + GAMEPLAY_DB;
  const readLedger = () => databases.get(firstLifeDb).get(GAMEPLAY_STORE)
    .get(JSON.stringify(JSON.stringify(['world:' + seed, generator, layoutDigest])));
  let slot, owner;
  const close = () => {owner?.dispose(); owner = null; slot?.close();};
  const readPlayer = () => {
    const {x, y: feet, z} = slot.session.player.pose;
    return {x, feet, z, onGround: !collides(slot.world, x, feet, z) && collides(slot.world, x, feet - .025, z)};
  };
  const open = () => openNeedlewalkRegister({
    world: slot.world, isCurrent: () => true, readPlayer,
    indexedDB: duplicativeLifePorts(rawStorage, indexedDB, seed, slot.session.player.id).indexedDB,
    resident: ([x, , z]) => slot.session.view().hasColumn(x, z),
    onOpen() {assert.fail('Temporal projection must use the recorded physical owner');},
    temporalCapture: slot,
  });
  const board = () => remove.map(cell => slot.world.get(...cell));
  const originalBoard = () => remove.map(cell => slot.world.base.naturalAndLandmarkBlock(...cell));
  const arrive = (at, request) => {
    const [x, y, z] = JSON.parse(request.evidence).body;
    slot.session.arrive(at, 'overworld', {x, y, z, yaw: 0, pitch: 0});
    assert.ok(readPlayer().onGround);
  };
  const edits = () => [...slot.world.base.edits].sort();
  const expectedEdits = remove.map(cell => [worldKey(...cell), BLOCK.AIR]).sort();
  const exactChanges = remove.map(cell => ['overworld', cell]);
  try {
    slot = await openStockDuplicativeWorld({...stock, create: true});
    const originalSource = slot.session.original;
    assert.deepEqual(slot.world.base.celestialFrontierNeedlewalkVault.hiddenPanel, remove);
    owner = await open();
    assert.ok(owner);
    for (const [index, receipt] of registerReceipts.slice(0, -1).entries()) {
      arrive((index + 1) * 10000, receipt.request);
      assert.equal(owner.interaction()?.source, receipt.request.source);
      assert.deepEqual(await owner.use(), JSON.parse(receipt.outcome));
      assert.equal(slot.session.canonicalRevision(needlewalkRegisterLedger), receipt.revision);
    }
    const revealAt = registerReceipts.length * 10000;
    arrive(revealAt, reveal.request);
    const original = originalBoard();
    assert.ok(original.every(value => value !== BLOCK.AIR));
    assert.deepEqual(board(), original);
    assert.deepEqual(edits(), []);
    const body = readPlayer();
    const mine = await slot.editVoxel({eye: [body.x, body.feet + 1.55, body.z], direction: [0, 0, 1],
      mode: 'mine', selected: BLOCK.STONE, player: body, rotation: 0});
    assert.equal(mine.ok, false);
    assert.match(mine.reason, /concealed stone panel is sealed/);
    assert.equal(owner.interaction()?.source, reveal.request.source);
    rejectedCell = remove[1];
    await assert.rejects(owner.use(), /authored Needlewalk panel could not be opened/);
    assert.equal(rejectedCell, null);
    assert.ok(slot.paused);
    assert.deepEqual(board(), original);
    assert.deepEqual(edits(), []);
    assert.deepEqual(changed, []);
    const acceptedBytes = readLedger();
    assert.deepEqual(JSON.parse(acceptedBytes).receipts, registerReceipts);
    owner.dispose();
    owner = null;
    armAbort = true;
    await assert.rejects(open(), /Checkpoint transaction aborted/);
    assert.equal(aborted, 1);
    assert.equal(readLedger(), acceptedBytes);
    assert.ok(slot.paused);
    assert.deepEqual(edits(), expectedEdits);
    assert.deepEqual(board(), Array(9).fill(BLOCK.AIR));
    assert.deepEqual(originalBoard(), original);
    assert.deepEqual(changed.splice(0), exactChanges);
    const bytes = readLedger();
    assert.deepEqual(JSON.parse(bytes).receipts, registerReceipts);

    close();
    slot = await openStockDuplicativeWorld(stock);
    assert.ok(slot.paused);
    assert.equal(slot.session.canonicalRevision(needlewalkRegisterLedger), 7);
    assert.deepEqual(board(), original);
    assert.deepEqual(edits(), []);
    owner = await open();
    assert.ok(owner && !slot.paused);
    assert.deepEqual(owner.read().openDoors, ['concealed-stone']);
    assert.equal(slot.session.canonicalRevision(needlewalkRegisterLedger), 8);
    assert.deepEqual(edits(), expectedEdits);
    assert.deepEqual(changed.splice(0), exactChanges);
    assert.deepEqual(board(), Array(9).fill(BLOCK.AIR));
    assert.equal(readLedger(), bytes);
    close();

    slot = await openStockDuplicativeWorld(stock);
    assert.ok(!slot.paused);
    assert.deepEqual(board(), Array(9).fill(BLOCK.AIR));
    assert.deepEqual(changed.splice(0), exactChanges);
    assert.deepEqual(edits(), expectedEdits);
    assert.deepEqual(slot.session.original, originalSource);
    await slot.endLife('fall');
    assert.equal(slot.session.player.id, 2);
    arrive(10000, reveal.request);
    assert.deepEqual(board(), original);
    assert.deepEqual(edits(), []);
    assert.equal(slot.session.canonicalRevision(needlewalkRegisterLedger), 0);
    slot.session.advanceTo(revealAt);
    assert.deepEqual(board(), Array(9).fill(BLOCK.AIR));
    assert.deepEqual(edits(), expectedEdits);
    assert.deepEqual(changed.splice(0), exactChanges);
    assert.equal(slot.session.canonicalRevision(needlewalkRegisterLedger), 0);
    assert.equal(readLedger(), bytes);
    await slot.save();
    close();

    slot = await openStockDuplicativeWorld(stock);
    assert.equal(slot.session.player.id, 2);
    assert.deepEqual(board(), Array(9).fill(BLOCK.AIR));
    assert.deepEqual(changed.splice(0), exactChanges);
    assert.deepEqual(edits(), expectedEdits);
    assert.equal(slot.session.canonicalRevision(needlewalkRegisterLedger), 0);
    assert.equal(readLedger(), bytes);
    const wrongPanel = [...remove.slice(0, -1), [0, 140, 0]];
    assert.throws(() => slot.session.action(slot.session.clock, {
      domain: 'explore', operation: needlewalkRegisterOperation, outcome: {...outcome, remove: wrongPanel},
      provenance: {ledger: needlewalkRegisterLedger, revision: 1, actor: reveal.request.actorId,
        source: reveal.request.source, sourceRevision: reveal.request.sourceRevision,
        attempt: reveal.request.attemptId, claim: reveal.claim},
    }), /did not acknowledge needlewalk-register-outcome/);
    assert.deepEqual(edits(), expectedEdits);
    assert.deepEqual(changed, []);
  } finally {
    close();
    if (originalKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', originalKeyRange);
    else delete globalThis.IDBKeyRange;
  }
});
