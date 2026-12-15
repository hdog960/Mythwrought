import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {GAMEPLAY_DB, GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {openNeedlewalkRegister} from '../src/age-of-integration/needlewalk-register.mjs';
import {openReadingNeedle, openSealedRegister, readingNeedleQuest, sealedRegisterQuest}
  from '../src/age-of-integration/windcut-survey-adventure.mjs';
import {openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {duplicativeLifePorts} from '../src/duplicative-rpg/stock-world-slots.mjs';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {collides} from '../src/voxel.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';

test('The Sealed Register binds the real inspection and panel outcomes to the original chamber visit', async () => {
  const inputs = new URL('../docs/developer-checkpoints/evidence/2026-12-12/', import.meta.url);
  const [ordinary, native] = await Promise.all(['v737-needlewatch-full-installed.json', 'v734-native-needlewatch-ending.json']
    .map(async file => JSON.parse(await readFile(new URL(file, inputs), 'utf8'))));
  const {seed, generator, readingNeedle, sealedRegister: original} = ordinary;
  assert.ok(ordinary.pass && ordinary.offline && ordinary.returnMark.exactCold && readingNeedle.exactCold &&
    original.exactCold && native.exactCold);
  assert.deepEqual([native.seed, native.generator], [seed, generator]);
  assert.deepEqual(native.registerReceipts.at(-2).claim, original.inspection.claim);
  assert.deepEqual(native.registerReceipts.at(-1).claim, original.door.claim);
  const {request, revision, claim} = readingNeedle.originalReader;
  const harvest = {revision, events: [{kind: 'artifice-crafted', sourceRef: request.source, revision, claim}]};

  const {indexedDB, databases} = nativeJournalDatabases();
  const legacyKey = worldSlotKey(179), legacy = JSON.stringify({schema: 1, seed: 179, edits: [[42, 64, -42, 3]]});
  const rows = new Map([[legacyKey, legacy]]);
  const localStorage = {get length() {return rows.size;}, key: index => [...rows.keys()][index] ?? null,
    getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, value), removeItem: key => rows.delete(key)};
  const stock = {indexedDB, seed, openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)))};
  const originalKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  const scope = 'adventure:needlewatch-register';
  const progress = id => slot.session.actorState(id)?.quests?.get(sealedRegisterQuest.id) ?? null;
  const readLedger = generation => databases.get('mythwrought-duplicative-rpg-life-v1:' + seed + ':1:' + GAMEPLAY_DB)
    .get(GAMEPLAY_STORE).get(JSON.stringify(JSON.stringify(['world:' + seed, generator, generation])));
  let slot, register, reading, sealed;
  function closeOwners() {
    sealed?.dispose(); reading?.dispose(); register?.dispose();
    sealed = reading = register = null;
  }
  const close = () => {closeOwners(); slot?.close();};
  const resident = (x, _y, z) => slot.session.view().hasColumn(x, z);
  const readPlayer = () => {
    const {x, y: feet, z} = slot.session.player.pose;
    return {x, feet, z, onGround: !collides(slot.world, x, feet, z) && collides(slot.world, x, feet - .025, z)};
  };
  const ports = () => ({world: slot.world, temporalCapture: slot, readPlayer, resident, isCurrent: () => true,
    indexedDB: duplicativeLifePorts(localStorage, indexedDB, seed, slot.session.player.id).indexedDB});
  const openRegister = () => openNeedlewalkRegister({...ports(), resident: ([x, y, z]) => resident(x, y, z)});
  const openReading = () => openReadingNeedle(ports(), () => slot.session.player.id === 1, () => harvest);
  const openSealed = () => openSealedRegister(ports(), () => reading?.status() === 'completed',
    () => register.adventureEvidence(), () => register.observeConcealed());
  const arrive = ({x, feet: y, z, yaw = 0}) => {
    slot.session.arrive(slot.session.clock + 10000, 'overworld', {x, y, z, yaw, pitch: 0});
    assert.ok(readPlayer().onGround);
  };
  try {
    slot = await openStockDuplicativeWorld({...stock, create: true});
    register = await openRegister();
    assert.ok(register);
    assert.equal(await openSealed(), null);
    // Inherit the authentic v737 completed Return Mark and earlier Wind Reader
    // evidence. This lifetime earns the Reading and Sealed Register outcomes.
    reading = await openReading();
    assert.equal(await reading.accept(), true);
    assert.equal(await reading.advance(), true);
    arrive(readingNeedle.vestibule);
    assert.equal(await reading.advance(), true);
    assert.equal(await reading.complete(), true);
    assert.deepEqual(JSON.parse(readLedger('adventure:needlewatch-reading')).receipts, readingNeedle.receipts);
    sealed = await openSealed();
    assert.equal(await sealed.accept(), true);
    assert.equal(await sealed.advance(), false);
    for (const [index, originalRegister] of native.registerReceipts.entries()) {
      const [x, feet, z] = JSON.parse(originalRegister.request.evidence).body;
      arrive({x, feet, z});
      assert.deepEqual(await register.use(), JSON.parse(originalRegister.outcome));
      if (index === native.registerReceipts.length - 3) assert.equal(await sealed.advance(), false);
      if (originalRegister.claim === original.inspection.claim) assert.equal(await sealed.advance(), true);
    }
    const registerBytes = readLedger(original.door.request.sourceRevision);
    assert.deepEqual(JSON.parse(registerBytes).receipts, native.registerReceipts);
    assert.equal(await sealed.advance(), false);
    assert.equal(await sealed.complete(), false);
    arrive(original.chamber);
    assert.equal(await sealed.advance(), true);
    assert.equal(await sealed.complete(), true);
    const sealedBytes = readLedger(scope);
    assert.deepEqual(JSON.parse(sealedBytes).receipts, original.receipts);
    const journal = sealed.readJournal('completed');
    assert.deepEqual(journal.rows.map(({title, status}) => [title, status]), [[sealedRegisterQuest.name, 'completed']]);
    const completed = {status: 'completed', stage: 1, completionClaim: sealedRegisterQuest.id + ':complete'};
    assert.deepEqual(progress(1), completed);
    const finish = slot.session.clock;
    close();
    slot = await openStockDuplicativeWorld(stock);
    register = await openRegister();
    reading = await openReading();
    sealed = await openSealed();
    assert.equal(sealed.status(), 'completed');
    assert.deepEqual(sealed.readJournal('completed'), journal);
    assert.deepEqual(register.read().openDoors, ['concealed-stone']);
    assert.equal(readLedger(scope), sealedBytes);
    assert.equal(readLedger(original.door.request.sourceRevision), registerBytes);
    closeOwners();
    slot.session.advanceTo(finish + 10000);
    await slot.endLife('fall');
    while (!slot.session.advanceTo(finish, {eventBudget: 1024}).reached) {}
    assert.equal(slot.session.player.id, 2);
    assert.deepEqual(progress(1), completed);
    assert.equal(progress(2), null);
    assert.equal(slot.session.actorState(2)?.quests?.has(readingNeedleQuest.id), undefined);
    await slot.save();
    close();
    slot = await openStockDuplicativeWorld(stock);
    assert.deepEqual(progress(1), completed);
    assert.equal(progress(2), null);
    assert.equal(readLedger(scope), sealedBytes);
    assert.equal(readLedger(original.door.request.sourceRevision), registerBytes);
    assert.deepEqual([...rows], [[legacyKey, legacy]]);
    const final = original.receipts.at(-1);
    assert.throws(() => slot.session.action(slot.session.clock, {domain: 'quest', operation: 'quest-progress',
      outcome: {questId: sealedRegisterQuest.id, progress: completed}, provenance: {ledger: 'gi2:adventure:needlewatch-level',
        revision: 1, actor: final.request.actorId, source: final.request.source, sourceRevision: final.request.sourceRevision,
        attempt: final.request.attemptId, claim: final.claim}}), /did not acknowledge quest-progress/);
  } finally {
    close();
    if (originalKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', originalKeyRange);
    else delete globalThis.IDBKeyRange;
  }
});
