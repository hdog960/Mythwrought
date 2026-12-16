import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {openFrontierAchievementOwner} from '../src/age-of-integration/frontier-achievement-owner.mjs';
import {GAMEPLAY_DB, GAMEPLAY_STORE, openGameplayTransactions} from '../src/age-of-integration/gameplay-transactions.mjs';
import {privateCivilizationActor} from '../src/age-of-integration/private-inventory-ports.mjs';
import {canonicalOutcome} from '../src/duplicative-rpg/canonical-receipts.mjs';
import {openCheckpointStore} from '../src/duplicative-rpg/checkpoint-store.mjs';
import {frontierAchievementLedger as ledger, frontierAchievementOperation as operation, frontierAchievementSource as source}
  from '../src/duplicative-rpg/receipts.mjs';
import {openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {duplicativeLifePorts} from '../src/duplicative-rpg/stock-world-slots.mjs';
import {fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {BLOCK, VoxelWorld} from '../src/voxel.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';

const original = JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v752-native-weathered-seams.json', import.meta.url), 'utf8'));
const {seed, generator} = original;
const actorId = 'player:veilreach';
const scope = {worldId: 'world:' + seed, profileId: generator, generation: 'adventure:frontier-achievements'};
const achievementId = original.receipt.claim;
const generation = 'frontier-survival-v1';
// The identical original tiles were collected at these owner revisions in the retained Duplicative life.
const originalLifeSamples = original.originalSamples.map((row, index) => ({...row, revision: [16, 25, 34][index]}));
const evidence = {sourceGeneration: generation, minerals: originalLifeSamples,
  requirements: originalLifeSamples.map(({revision}) => generation + ':' + revision)};
const request = {actorId, source, attemptId: achievementId, expectedRevision: 0,
  sourceRevision: generation + ':16.25.34', evidence: JSON.stringify(evidence)};
const readResources = () => ({scope: {...scope, generation, actorId: privateCivilizationActor}, events: originalLifeSamples});
const awardAt = 5000;

async function fixture(t) {
  const {databases, indexedDB} = nativeJournalDatabases();
  const localStorage = {length: 0, key: () => null, getItem: () => null, setItem() {}, removeItem() {}};
  const journalDB = duplicativeLifePorts(localStorage, indexedDB, seed, 1).indexedDB;
  const fixtureOwner = await openGameplayTransactions({indexedDB: journalDB, scope,
    readContext: () => ({...scope, actorId, mode: 'survival', active: true, writable: true}),
    canInitialize: () => true, initialState: '[]', validateState: () => true,
    plan: input => ({claim: input.attemptId, state: JSON.stringify([input.attemptId]), outcome: input.evidence})});
  assert.equal((await fixtureOwner.initialize()).ok, true);
  const readOwnerBytes = () => databases.get('mythwrought-duplicative-rpg-life-v1:' + seed + ':1:' + GAMEPLAY_DB)
    .get(GAMEPLAY_STORE).get(JSON.stringify(JSON.stringify([scope.worldId, scope.profileId, scope.generation])));
  const stock = {indexedDB, seed, openNative() {
    // Stable terrain only provides a legal spawn. The runtime under test is the actual stock receipt reader.
    const base = new VoxelWorld(seed);
    base.naturalAndLandmarkBlock = (_x, y) => y <= 5 ? BLOCK.STONE : BLOCK.AIR;
    base.generationProfile = fourRegionProfile(seed, generator);
    base.celestialFrontierGate = true;
    return new Pack2LiveWorld(base);
  }};
  const slot = await openStockDuplicativeWorld({...stock, create: true});
  const checkpoints = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
  t.after(() => {fixtureOwner.close(); slot.close(); checkpoints.close();});
  return {slot, fixtureOwner, readOwnerBytes, checkpoints, reopen: () => openStockDuplicativeWorld(stock), openJournal(current, resources = readResources) {
    return openFrontierAchievementOwner({indexedDB: journalDB, world: current.world, isCurrent: () => true,
      temporalCapture: current, readResources: resources});
  }};
}

function asTemporal(row) {
  return canonicalOutcome(row, (evidence, receipt) => ({domain: 'quest', operation,
    outcome: {achievementId: receipt.claim, evidence}}), {ledger});
}

test('Weathered Seams reader clears prior intents without issuing the award', async t => {
  for (const committed of [false, true]) {
    await t.test(committed ? 'prior owner commit' : 'prior uncommitted intent', async t => {
      const {slot, fixtureOwner, readOwnerBytes, checkpoints, reopen, openJournal} = await fixture(t);
      const originalBytes = readOwnerBytes();
      const journal = await openJournal(slot);
      assert.equal(journal.advance(), null);
      assert.equal(readOwnerBytes(), originalBytes);
      assert.equal(slot.hasOwnerCheckpoint(ledger), false);
      journal.dispose();

      if (committed) assert.equal((await fixtureOwner.commit(request)).ok, true);
      const priorBytes = readOwnerBytes();
      slot.session.advanceTo(awardAt);
      await checkpoints.commit(String(seed), slot.session, slot.revision, {runtime: {pending: {
        ledger, request, at: awardAt, lifetime: 1,
      }}});
      slot.close();
      const recovered = await reopen();
      assert.equal(recovered.inputBlocked, true);
      assert.equal(recovered.hasOwnerCheckpoint(ledger), true);
      const recoveredJournal = await openJournal(recovered);
      t.after(() => {recoveredJournal.dispose(); recovered.close();});
      assert.equal(recovered.inputBlocked, false);
      assert.equal(recovered.hasOwnerCheckpoint(ledger), committed);
      assert.equal(recovered.session.canonicalRevision(ledger), committed ? 1 : 0);
      assert.deepEqual(recoveredJournal.read().map(({id}) => id), committed ? [achievementId] : []);
      assert.equal(recoveredJournal.advance(), null);
      assert.equal(readOwnerBytes(), priorBytes);
      const saved = await checkpoints.load(String(seed));
      assert.equal(saved.runtime.pending, null);
      const foreignJournal = await openJournal(recovered, () => {
        const witnessed = readResources();
        return {...witnessed, scope: {...witnessed.scope, worldId: 'world:179'}};
      });
      assert.deepEqual(foreignJournal.read(), []);
      foreignJournal.dispose();
    });
  }
});

test('Stock restores and replays only canonical Weathered Seams receipts', async t => {
  const keyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  t.after(() => {
    if (keyRange) Object.defineProperty(globalThis, 'IDBKeyRange', keyRange);
    else delete globalThis.IDBKeyRange;
  });
  const {slot, fixtureOwner, reopen, checkpoints} = await fixture(t);
  const accepted = await fixtureOwner.commit(request);
  assert.equal(accepted.ok, true);
  const award = asTemporal(accepted.receipt);
  slot.session.action(awardAt, award, {committed: true});
  await slot.save();
  const priorActive = (await checkpoints.load(String(seed))).state.active.data;
  slot.close();
  const recovered = await reopen();
  assert.deepEqual(recovered.session.actorState(1).achievements, new Set([achievementId]));
  assert.deepEqual(recovered.session.checkpoint().state.active.data, priorActive);
  recovered.session.advanceTo(awardAt * 2);
  await recovered.endLife('fall');
  recovered.close();
  const next = await reopen();
  t.after(() => next.close());
  assert.equal(next.session.actorState(1).achievements, undefined);
  assert.equal(next.session.advanceTo(awardAt).reached, true);
  assert.deepEqual(next.session.actorState(1).achievements, new Set([achievementId]));
  assert.equal(next.session.actorState(2).achievements, undefined);
  assert.equal(next.session.canonicalRevision(ledger), 0);

  const invalid = [
    {...award, provenance: {...award.provenance, sourceRevision: generation + ':16.25.35'}},
    {...award, provenance: {...award.provenance, actor: 'civ-builder'}},
    {...award, outcome: {...award.outcome, evidence: {...evidence, minerals: originalLifeSamples.map((row, index) =>
      index === 1 ? {...row, claim: row.claim.replace(/:1$/, ':2')} : row)}}},
  ];
  for (const corrupt of invalid) {
    const refusal = await fixture(t);
    refusal.slot.session.action(awardAt, corrupt, {committed: true});
    await refusal.slot.save();
    refusal.slot.close();
    await assert.rejects(refusal.reopen(), /Canonical outcome port did not acknowledge frontier-quest-achievement/);
  }
});
