import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {GAMEPLAY_DB, GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {missingReturnMarkQuest, openMissingReturnMark} from '../src/age-of-integration/windcut-survey-adventure.mjs';
import {openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {duplicativeLifePorts} from '../src/duplicative-rpg/stock-world-slots.mjs';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {collides} from '../src/voxel.mjs';

function nativeJournalDatabases() {
  // Model only IndexedDB requests and committed rows. The real stock owner,
  // checkpoint store, GI2 reducer and Adventure planner perform every write.
  const databases = new Map();
  const lookup = value => {
    const request = {result: structuredClone(value)};
    queueMicrotask(() => request.onsuccess?.());
    return request;
  };
  return {databases, indexedDB: {open(name) {
    if (!databases.has(name)) databases.set(name, new Map());
    const tables = databases.get(name);
    const request = {result: {close() {}, transaction(names, _mode, options) {
      const writes = [];
      let aborted = false;
      const tx = {durability: options?.durability, abort() {aborted = true;}, objectStore(storeName) {
        assert.ok([names].flat().includes(storeName));
        if (!tables.has(storeName)) tables.set(storeName, new Map());
        const store = tables.get(storeName);
        return {
          get: key => lookup(store.get(JSON.stringify(key))),
          put: (value, key) => writes.push(() => store.set(JSON.stringify(key), structuredClone(value))),
          add: (value, key) => writes.push(() => {
            const encoded = JSON.stringify(key);
            assert.equal(store.has(encoded), false);
            store.set(encoded, structuredClone(value));
          }),
          getAll: ({lower, upper}) => lookup([...store.entries()].flatMap(([key, value]) => {
            const [slot, id] = JSON.parse(key);
            return slot === lower[0] && id >= lower[1] && id <= upper[1] ? [value] : [];
          })),
        };
      }};
      setImmediate(() => {
        if (aborted) {tx.onabort(); return;}
        for (const write of writes) write();
        tx.oncomplete();
      });
      return tx;
    }}};
    queueMicrotask(() => request.onsuccess());
    return request;
  }}};
}

test('the original Missing Return Mark replays its exact Adventure receipts without carrying progress into the next life', async () => {
  const source = new URL('../docs/developer-checkpoints/evidence/2026-12-12/v676-needlewatch-return-mark-stock.json', import.meta.url);
  const witness = JSON.parse(await readFile(source, 'utf8'));
  assert.equal(witness.pass && witness.offline && witness.returnMark.exactCold, true);
  const {seed, generator, returnMark} = witness;
  const [accepted, relay, crafted, completed] = returnMark.receipts;
  const {point, before} = JSON.parse(relay.outcome);
  const craft = returnMark.sourceReceipt;
  const craftEvidence = {kind: 'artifice-crafted', sourceRef: craft.request.source, revision: craft.revision, claim: craft.claim};
  assert.deepEqual(JSON.parse(crafted.outcome), {id: craft.request.source, claim: craft.claim, revision: craft.revision});
  assert.equal(witness.crewCordage.receipts.at(-1).claim, 'discovery:quest:frontier-survey-crew-cordage:complete');

  const {databases, indexedDB} = nativeJournalDatabases();
  const historical = [[worldSlotKey(179), JSON.stringify({schema: 1, seed: 179, edits: []})]];
  const values = new Map(historical);
  const rawStorage = {get length() {return values.size;}, key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, raw) => values.set(key, raw), removeItem: key => values.delete(key)};
  const settings = {indexedDB, seed,
    openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)))};
  const originalKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  let live, owner, harvest = {revision: before, events: []};
  const openOwner = slot => openMissingReturnMark({
    indexedDB: duplicativeLifePorts(rawStorage, indexedDB, seed, slot.session.player.id).indexedDB,
    world: slot.world, isCurrent: () => true, temporalCapture: slot,
    readPlayer() {
      const {x, y: feet, z} = slot.session.player.pose;
      return {x, feet, z, onGround: !collides(slot.world, x, feet, z) && collides(slot.world, x, feet - .025, z)};
    },
    resident: (x, _y, z) => slot.session.view().hasColumn(x, z),
  }, () => slot.session.player.id === 1, () => harvest);
  const firstLifeDb = `mythwrought-duplicative-rpg-life-v1:${seed}:1:${GAMEPLAY_DB}`;
  const secondLifeDb = `mythwrought-duplicative-rpg-life-v1:${seed}:2:${GAMEPLAY_DB}`;
  const readLedger = () => [...databases.get(firstLifeDb).get(GAMEPLAY_STORE).values()][0];

  try {
    live = await openStockDuplicativeWorld({...settings, create: true});
    const original = live.session.original;
    owner = await openOwner(live);
    assert.equal(owner.status(), 'available');
    assert.equal(await owner.accept(), true);
    assert.equal(await owner.advance(), false);
    const {x, feet: y, z, yaw} = returnMark.sighting;
    live.session.arrive(10000, 'overworld', {x, y, z, yaw, pitch: 0});
    assert.deepEqual(live.world.base.celestialFrontierNeedlewatchRelay.sightingLine, point);
    assert.equal(await owner.advance(), true);
    assert.equal(await owner.advance(), false);
    // The original installed craft is an inherited authenticated input to the
    // Adventure owner. This case does not rerun the prerequisite or crafting.
    harvest = {revision: craft.revision, events: [craftEvidence]};
    live.session.advanceTo(20000);
    assert.equal(await owner.advance(), true);
    live.session.advanceTo(30000);
    assert.equal(await owner.complete(), true);
    assert.equal(owner.status(), 'completed');
    const journal = owner.readJournal('completed');
    assert.equal(journal.ok, true);
    assert.deepEqual(journal.rows.map(({title, status}) => [title, status]), [['The Missing Return Mark', 'completed']]);
    const originalRows = [accepted, relay, crafted, completed];
    const ledgerBytes = readLedger();
    assert.deepEqual(JSON.parse(ledgerBytes).receipts, originalRows);
    const quest = missingReturnMarkQuest.id;
    const progress = live.session.actorState(1).quests.get(quest);
    assert.deepEqual(progress, {status: 'completed', stage: 1, completionClaim: completed.claim});

    owner.dispose(); owner = null;
    live.close();
    live = await openStockDuplicativeWorld(settings);
    assert.deepEqual(live.session.actorState(1).quests.get(quest), progress);
    owner = await openOwner(live);
    assert.equal(owner.status(), 'completed');
    assert.deepEqual(owner.readJournal('completed'), journal);
    assert.equal(readLedger(), ledgerBytes);
    owner.dispose(); owner = null;
    live.session.advanceTo(40000);
    await live.endLife('fall');
    assert.equal(live.session.player.id, 2);
    assert.deepEqual(live.session.original, original);
    assert.equal(live.session.actorState(2).quests, undefined);
    assert.equal(live.session.view().hasColumn(point[0], point[2]), false);
    assert.equal(await openOwner(live), null);
    assert.equal(databases.has(secondLifeDb), false);
    live.session.advanceTo(30000);
    assert.deepEqual(live.session.actorState(1).quests.get(quest), progress);
    assert.equal(live.session.actorState(2).quests, undefined);
    await live.save();
    const bytes = live.session.checkpoint();
    live.close();
    live = await openStockDuplicativeWorld(settings);
    assert.deepEqual(live.session.checkpoint(), bytes);
    assert.deepEqual(live.session.actorState(1).quests.get(quest), progress);
    assert.equal(live.session.actorState(2).quests, undefined);
    assert.equal(readLedger(), ledgerBytes);
    assert.deepEqual([...values], historical);
    assert.throws(() => live.session.action(live.session.clock, {domain: 'quest', operation: 'quest-progress',
      outcome: {questId: quest, progress}, provenance: {ledger: 'gi2:adventure:needlewatch-reading', revision: 1,
        actor: completed.request.actorId, source: completed.request.source, sourceRevision: completed.request.sourceRevision,
        attempt: completed.request.attemptId, claim: completed.claim}}), /did not acknowledge quest-progress/);
  } finally {
    owner?.dispose();
    live?.close();
    if (originalKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', originalKeyRange);
    else delete globalThis.IDBKeyRange;
  }
});
