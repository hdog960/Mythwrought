import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { aetherwildsRodPair } from '../src/world-ascension/aetherwilds-rod.mjs';
import { openPrivateAetherwildsRelic } from '../src/world-ascension/aetherwilds-relic-claim.mjs';
import { settledCrossingDestination } from '../src/aetherwilds/crossing.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('v123 offline return uses the settled landing from the original seed 30248 journal', async t => {
  const bytes = readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-14/v1262-original-30248-terminal-storage.json.gz', import.meta.url));
  assert.equal(sha(bytes), '44139a41f01f800806ba029f163e1be41721f8c757080aba1a12328504dbc609');
  const { seed, generator, storageState } = JSON.parse(gunzipSync(bytes));
  const db = storageState.origins[0].indexedDB.find(row => row.name.endsWith(GAMEPLAY_DB));
  const rows = db.stores.find(table => table.name === GAMEPLAY_STORE).records;
  const { key, value } = rows.find(row => row.key.includes('private-aetherwilds'));
  assert.equal(sha(value), '6bdf1f5ee05aff4f8b4fcf420b0b6e926512a76ea7dbc3cba5da41383d4b3e66');
  const journal = JSON.parse(value), original = JSON.parse(journal.state);
  const site = new FourRegionWorld(seed, fourRegionProfile(seed, generator)).aetherwildsGatewaySite;
  const { arrival } = createAetherwildsArrival(seed, { generator });
  const pair = aetherwildsRodPair(site, arrival);
  assert.deepEqual(original.rodInstallation, pair);
  const outbound = settledCrossingDestination(journal.receipts[15], pair);
  assert.deepEqual(outbound, original.firstPair.arrival);
  assert.deepEqual(settledCrossingDestination(journal.receipts[18], pair), original.crossing.player);

  async function reopen(raw, expectedWrites = 0) {
    let writes = 0;
    const { indexedDB, databases } = nativeJournalDatabases({ abortPut() { writes++; return !expectedWrites; } });
    const records = new Map(rows.map(r => [JSON.stringify(r.key), r.key === key ? raw : r.value]));
    databases.set(GAMEPLAY_DB, new Map([[GAMEPLAY_STORE, records]]));
    const owner = await openPrivateAetherwildsRelic({ indexedDB, seed, site, generation: generator,
      verifyWriter: () => true, readPedestal: () => null, oreHost: {},
      rodHost: { pair, firstPair: { readArrival: () => arrival }, readPosition: () => null,
        crossing: { readPose: () => null, observe: () => null } } });
    try {
      const result = await owner.recoverCrossing();
      assert.equal(writes, expectedWrites);
      const stored = records.get(JSON.stringify(key));
      if (!expectedWrites) assert.equal(stored, raw);
      return { result, stored };
    } finally { owner.close(); }
  }

  await t.test('the accepted revision 19 opens byte-for-byte with no writes', async () => {
    assert.deepEqual((await reopen(value)).result, { ok: true, revision: 19, state: journal.state });
  });
  await t.test('the earlier outbound point cannot replace the committed main-world landing', async () => {
    const state = structuredClone(original);
    state.crossing.player = outbound;
    const mixed = JSON.stringify({ ...journal, state: JSON.stringify(state) });
    const { result } = await reopen(mixed);
    assert.equal(result.ok, false, 'recovery returned ' +
      (result.ok && JSON.parse(result.state).crossing.player.dimension));
    assert.equal(result.reason, 'crossing-receipt-mismatch');
  });
  await t.test('a different crossing ID cannot authorize arrival', async () => {
    const stale = structuredClone(original);
    stale.crossing.lastCrossingId = journal.receipts[15].request.attemptId;
    const raw = JSON.stringify({ ...journal, state: JSON.stringify(stale) });
    assert.equal((await reopen(raw)).result.ok, false);
  });
  await t.test('the settlement must match the reservation that preceded it', async () => {
    const broken = structuredClone(journal);
    broken.receipts[17].outcome = '{}';
    assert.equal((await reopen(JSON.stringify(broken))).result.ok, false);
  });
  // Reconstruct only the interrupted edge from the original reservation and receipt prefix.
  const pending = JSON.parse(journal.receipts[17].outcome);
  const prior = { player: pending.source, pending: null, lastCrossingId: journal.receipts[15].request.attemptId };
  const prefix = (revision, crossing) => JSON.stringify({ ...journal, revision, receipts: journal.receipts.slice(0, revision),
    state: JSON.stringify({ ...original, crossing }) });
  await t.test('a later position receipt preserves the valid outbound crossing', async () => {
    const raw = prefix(17, prior);
    assert.deepEqual((await reopen(raw)).result, { ok: true, revision: 17, state: JSON.parse(raw).state });
  });
  await t.test('pending return cancels once and reopens on the retained source', async () => {
    const interrupted = prefix(18, { ...prior, pending });
    const { result, stored } = await reopen(interrupted, 1);
    assert.equal(JSON.parse(stored).receipts.at(-1).request.source, 'aetherwilds:crossing-cancelled');
    assert.deepEqual(JSON.parse(result.state).crossing, prior);
    assert.deepEqual((await reopen(stored)).result, result);
    const cancelled = JSON.parse(stored);
    const crossed = JSON.parse(cancelled.state);
    crossed.crossing.player = original.crossing.player;
    const wrongLanding = await reopen(JSON.stringify({...cancelled,state:JSON.stringify(crossed)}));
    assert.equal(wrongLanding.result.reason,'crossing-receipt-mismatch','cancel must retain the verified source');
    const wrongOutcome=structuredClone(cancelled);
    wrongOutcome.receipts.at(-1).outcome=JSON.stringify({action:'retained-source',source:original.crossing.player});
    assert.equal((await reopen(JSON.stringify(wrongOutcome))).result.reason,'crossing-receipt-mismatch');

  });
});
