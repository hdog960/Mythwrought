import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {GAMEPLAY_DB, GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {openReadingNeedle, readingNeedleQuest} from '../src/age-of-integration/windcut-survey-adventure.mjs';
import {openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {duplicativeLifePorts} from '../src/duplicative-rpg/stock-world-slots.mjs';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {collides} from '../src/voxel.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';

test('Reading the Needle uses the authentic earlier Wind Reader and exact prior-life vault receipts', async () => {
  const source = new URL('../docs/developer-checkpoints/evidence/2026-12-12/v737-needlewatch-full-installed.json', import.meta.url);
  const witness = JSON.parse(await readFile(source, 'utf8'));
  assert.ok(witness.pass && witness.offline && witness.returnMark.exactCold && witness.readingNeedle.exactCold);
  const {seed, generator, readingNeedle: {vestibule, originalReader, receipts, earlierCraftAccepted}} = witness;
  assert.ok(earlierCraftAccepted);
  const [accepted, reader, visit, completed] = receipts;
  const event = {kind: 'artifice-crafted', sourceRef: originalReader.request.source,
    revision: originalReader.revision, claim: originalReader.claim};
  assert.deepEqual(JSON.parse(reader.outcome), {id: event.sourceRef, claim: event.claim, revision: event.revision});
  assert.equal(witness.returnMark.receipts.at(-1).claim, 'discovery:quest:frontier-survey-needlewatch-mark:complete');

  const {databases, indexedDB} = nativeJournalDatabases();
  const historicalBytes = JSON.stringify({schema: 1, seed: 179, edits: [[42, 64, -42, 3]]});
  const historicalSlot = worldSlotKey(179), storage = new Map([[historicalSlot, historicalBytes]]);
  const rawStorage = {get length() {return storage.size;}, key: index => [...storage.keys()][index] ?? null,
    getItem: key => storage.get(key) ?? null, setItem: (key, raw) => storage.set(key, raw), removeItem: key => storage.delete(key)};
  const settings = {indexedDB, seed, openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)))};
  const originalKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  const quest = readingNeedleQuest.id, generation = 'adventure:needlewatch-reading';
  const firstLifeDb = 'mythwrought-duplicative-rpg-life-v1:' + seed + ':1:' + GAMEPLAY_DB;
  const readLedger = () => databases.get(firstLifeDb).get(GAMEPLAY_STORE)
    .get(JSON.stringify(JSON.stringify(['world:' + seed, generator, generation])));
  let slot, owner, priorMarkCompleted = false;
  const openOwner = () => openReadingNeedle({
    indexedDB: duplicativeLifePorts(rawStorage, indexedDB, seed, slot.session.player.id).indexedDB,
    world: slot.world, isCurrent: () => true, temporalCapture: slot,
    readPlayer() {
      const {x, y: feet, z} = slot.session.player.pose;
      return {x, feet, z, onGround: !collides(slot.world, x, feet, z) && collides(slot.world, x, feet - .025, z)};
    },
    resident: (x, _y, z) => slot.session.view().hasColumn(x, z),
  // Use the authenticated original ordinary v93 prerequisite and earlier Artifice
  // craft as staged inputs. This checks the Adventure and Duplicative owners.
  }, () => priorMarkCompleted && slot.session.player.id === 1, () => ({revision: event.revision, events: [event]}));
  const progress = id => slot.session.actorState(id)?.quests?.get(quest) ?? null;
  const dispose = () => {owner?.dispose(); owner = null; slot?.close();};
  try {
    slot = await openStockDuplicativeWorld({...settings, create: true});
    const original = slot.session.original;
    assert.equal(await openOwner(), null);
    priorMarkCompleted = true;
    owner = await openOwner();
    assert.equal(owner.status(), 'available');
    assert.equal(await owner.accept(), true);
    slot.session.advanceTo(10000);
    assert.equal(await owner.advance(), true);
    assert.equal(await owner.advance(), false);
    assert.equal(await owner.complete(), false);
    const {x, feet: y, z, yaw} = vestibule;
    slot.session.arrive(20000, 'overworld', {x, y, z, yaw, pitch: 0});
    assert.deepEqual(slot.world.base.celestialFrontierNeedlewalkVault.landmark.point, JSON.parse(visit.outcome).point);
    assert.equal(await owner.advance(), true);
    slot.session.advanceTo(30000);
    assert.equal(await owner.complete(), true);
    const bytes = readLedger();
    assert.deepEqual(JSON.parse(bytes).receipts, [accepted, reader, visit, completed]);
    const expected = {status: 'completed', stage: 1, completionClaim: completed.claim};
    assert.deepEqual(progress(1), expected);
    const journal = owner.readJournal('completed');
    assert.equal(journal.ok, true);
    assert.deepEqual(journal.rows.map(row => [row.title, row.status]), [['Reading the Needle', 'completed']]);
    dispose();
    slot = await openStockDuplicativeWorld(settings);
    assert.deepEqual(progress(1), expected);
    owner = await openOwner();
    assert.equal(owner.status(), 'completed');
    assert.deepEqual(owner.readJournal('completed'), journal);
    owner.dispose(); owner = null;
    slot.session.advanceTo(40000);
    await slot.endLife('fall');
    assert.equal(slot.session.player.id, 2);
    assert.equal(await openOwner(), null);
    assert.equal(progress(2), null);
    slot.session.advanceTo(30000);
    assert.deepEqual(progress(1), expected);
    assert.equal(progress(2), null);
    await slot.save();
    const checkpoint = slot.session.checkpoint();
    dispose();
    slot = await openStockDuplicativeWorld(settings);
    assert.deepEqual(slot.session.original, original);
    assert.deepEqual(slot.session.checkpoint(), checkpoint);
    assert.deepEqual(progress(1), expected);
    assert.equal(progress(2), null);
    assert.equal(readLedger(), bytes);
    assert.deepEqual([...storage], [[historicalSlot, historicalBytes]]);
    assert.throws(() => slot.session.action(slot.session.clock, {domain: 'quest', operation: 'quest-progress',
      outcome: {questId: quest, progress: expected}, provenance: {ledger: 'gi2:adventure:needlewatch-register', revision: 1,
        actor: completed.request.actorId, source: completed.request.source, sourceRevision: completed.request.sourceRevision,
        attempt: completed.request.attemptId, claim: completed.claim}}), /did not acknowledge quest-progress/);
  } finally {
    dispose();
    if (originalKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', originalKeyRange);
    else delete globalThis.IDBKeyRange;
  }
});
