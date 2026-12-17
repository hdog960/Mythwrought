import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { openGameplayTransactions } from '../src/age-of-integration/gameplay-transactions.mjs';
import { settledCrossingDestination } from '../src/aetherwilds/crossing.mjs';
import { LifetimeRecording } from '../src/duplicative-rpg/recording.mjs';
import { openStockDuplicativeWorld } from '../src/duplicative-rpg/stock-world.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsCrossingOwner } from '../src/world-ascension/aetherwilds-crossing-owner.mjs';
import { aetherwildsRodPair } from '../src/world-ascension/aetherwilds-rod.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

test('a stock lifetime recovers an accepted crossing after its final checkpoint aborts', async t => {
  const fixture = await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-04/v257-seed19-expedition-crossing-browser.json', import.meta.url));
  assert.equal(createHash('sha256').update(fixture).digest('hex'),
    '3c1fc85c3d14003755cde080df2cc502bc42a89309781e5661084eb7306e6ef9');
  const { canonical } = JSON.parse(fixture), authenticated = JSON.parse(canonical.state);
  const [, profileId, generation] = JSON.parse(canonical.scope);
  const seed = 19, actorId = canonical.receipts.at(-1).request.actorId;
  const openNative = () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generation)));
  const base = openNative().base, realm = createAetherwildsArrival(seed, { generator: generation });
  const pair = aetherwildsRodPair(base.aetherwildsGatewaySite, realm.arrival);
  assert.deepEqual(pair, authenticated.rodInstallation);
  const landings = { main: authenticated.crossing.player, [pair.b.dimension]: authenticated.firstPair.arrival };
  assert.deepEqual(settledCrossingDestination(canonical.receipts[15], pair), landings[pair.b.dimension]);
  assert.deepEqual(settledCrossingDestination(canonical.receipts[18], pair), landings.main);

  const previousKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: { bound: (lower, upper) => ({ lower, upper }) } });
  t.after(() => {
    if (previousKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', previousKeyRange);
    else delete globalThis.IDBKeyRange;
  });

  let armed = false, settledOnGi2 = false, aborted = 0;
  const { indexedDB } = nativeJournalDatabases({ abortPut(name, table, slot, { current } = {}) {
    if (!armed || !settledOnGi2 || name !== 'mythwrought-duplicative-rpg-checkpoints-v1' || table !== 'heads' ||
        slot !== String(seed) || current?.runtime?.pending !== null) return false;
    armed = false;
    aborted++;
    return true;
  } });
  const ledger = 'gi2:aetherwilds:paired-crossing';
  const operation = 'aetherwilds-crossing-owner-receipt';
  const temporalDimension = dimension => dimension === 'main' ? 'overworld' : dimension;
  const temporalPose = point => ({
    x: point.x + .5, y: point.y + .001, z: point.z + .5,
    yaw: point.dimension === 'main' ? 0 : -3 * Math.PI / 4, pitch: 0,
  });
  const settings = { indexedDB, openNative, seed, owners: {
    explore({ receipt }) { return receipt.operation === operation && receipt.provenance.ledger === ledger; },
  } };
  let slot = await openStockDuplicativeWorld({ ...settings, create: true });
  t.after(() => slot.close());
  const stockSpawn = slot.session.player.pose;
  // The fixture supplies the original paired gateway and its grounded east rod stance.
  slot.session.arrive(10, 'overworld', temporalPose(landings.main));
  await slot.save();

  const crossing = createAetherwildsCrossingOwner({ pair, actorId,
    readPose() {
      const { dimension, pose } = slot.session.player;
      return { dimension: dimension === 'overworld' ? 'main' : dimension,
        x: Math.floor(pose.x), y: Math.floor(pose.y), z: Math.floor(pose.z) };
    },
    observe: rod => ({ loaded: true, rod: true, safe: true, landing: landings[rod.dimension] }),
  });
  const scope = { worldId: 'world:19:life:1', profileId, generation };
  const owner = await openGameplayTransactions({ indexedDB, scope, canInitialize: () => true,
    initialState: JSON.stringify({ ...authenticated, crossing: { player: landings.main, lastCrossingId: null, pending: null } }),
    readContext: () => ({ ...scope, actorId, active: true, writable: true, mode: 'survival' }),
    validateState: raw => crossing.validate(JSON.parse(raw).crossing),
    plan: (request, raw) => crossing.plan(request, JSON.parse(raw)),
    commitGuard: (prior, _next, request) => crossing.verifiesPrior(prior, request) &&
      Boolean(crossing.plan(request, JSON.parse(JSON.parse(prior).state))),
  });
  t.after(owner.close);
  assert.deepEqual(await owner.initialize(), { ok: true, revision: 0 });
  let projectedArrivals = 0;
  const binding = { ledger, owner: {
    ...owner,
    async commit(request) {
      const result = await owner.commit(request);
      if (result.ok && request.source === 'aetherwilds:crossing-settled') settledOnGi2 = true;
      return result;
    },
  },
    map(accepted, row) {
      const settled = row.request.source === 'aetherwilds:crossing-settled';
      const destination = settledCrossingDestination(row, pair);
      assert.equal(Boolean(destination), settled);
      return { domain: 'explore', operation, outcome: { accepted, destination } };
    },
    project(receipt) {
      const { destination } = receipt.outcome;
      if (!destination) return;
      slot.session.arrive(slot.session.clock, temporalDimension(destination.dimension), temporalPose(destination));
      projectedArrivals++;
    },
  };
  const bridged = { read: owner.read, commit: request => slot.commitOwner(binding, request),
    recover(request) {
      if (aborted && slot.paused) throw Error('Simulated process loss after the GI2 commit');
      return owner.recover(request);
    },
  };

  slot.session.advanceTo(100);
  armed = true;
  await assert.rejects(crossing.use(bridged), /Simulated process loss/);
  assert.equal(aborted, 1);
  assert.equal((await owner.read()).revision, 2);
  assert.equal(JSON.parse((await owner.read()).state).crossing.pending, null);
  assert.equal(projectedArrivals, 1);
  slot.close();

  slot = await openStockDuplicativeWorld(settings);
  assert.equal(slot.paused, true);
  assert.equal(slot.session.canonicalRevision(ledger), 1);
  assert.deepEqual(slot.session.player.pose, temporalPose(landings.main));
  const recovered = await slot.recoverOwner(binding);
  assert.equal(recovered.replayed, true);
  assert.equal(recovered.receipt.revision, 2);
  assert.equal(slot.session.canonicalRevision(ledger), 2);
  assert.equal(slot.paused, false);
  assert.equal(await slot.recoverOwner(binding), null);
  assert.equal(slot.session.player.dimension, pair.b.dimension);
  assert.deepEqual(slot.session.player.pose, temporalPose(landings[pair.b.dimension]));
  assert.equal(projectedArrivals, 2); // one discarded in-memory projection and one durable arrival

  slot.session.advanceTo(200);
  const returned = await crossing.use(bridged);
  assert.equal(returned.receipt.revision, 4);
  assert.equal(slot.session.canonicalRevision(ledger), 4);
  assert.equal(slot.session.player.dimension, 'overworld');
  assert.deepEqual(slot.session.player.pose, temporalPose(landings.main));
  assert.equal(projectedArrivals, 3);
  slot.session.advanceTo(300);
  assert.equal(await slot.recordDamage({ health: 0, amount: 100, down: true }), true);
  assert.deepEqual(slot.session.player, { id: 2, dimension: 'overworld', pose: stockSpawn });

  const before = await owner.snapshot(), sealed = slot.session.checkpoint();
  const cursor = new LifetimeRecording(sealed.recordings[0], true).cursor();
  const receipts = [], arrivals = [];
  for (let event; (event = cursor.read());) {
    if (event.kind === 'action' && event.receipt.operation === operation) receipts.push(event.receipt);
    if (event.kind === 'arrive' && event.at >= 100) arrivals.push([event.at, event.dimension, event.pose]);
  }
  assert.deepEqual(arrivals, [[100, pair.b.dimension, temporalPose(landings[pair.b.dimension])],
    [200, 'overworld', temporalPose(landings.main)]]);
  const ownerRows = JSON.parse(before.raw).receipts;
  assert.equal(receipts.length, ownerRows.length);
  for (const [index, row] of ownerRows.entries()) {
    const temporal = receipts[index];
    const { actorId, source, sourceRevision, attemptId } = row.request;
    assert.deepEqual(temporal.provenance, { ledger, revision: row.revision, actor: actorId, source, sourceRevision,
      attempt: attemptId, claim: row.claim });
    assert.deepEqual(temporal.outcome.accepted, JSON.parse(row.outcome));
  }
  slot.close();
  slot = await openStockDuplicativeWorld(settings);
  assert.deepEqual(slot.session.checkpoint(), sealed);
  slot.session.advanceTo(100);
  assert.deepEqual(slot.session.actorState(1).pose, temporalPose(landings[pair.b.dimension]));
  assert.equal(slot.session.actorState(1).dimension, pair.b.dimension);
  slot.session.advanceTo(200);
  assert.deepEqual(slot.session.actorState(1).pose, temporalPose(landings.main));
  assert.equal(slot.session.actorState(1).dimension, 'overworld');
  slot.session.advanceTo(300);
  assert.equal(slot.session.actorState(1), null);
  assert.deepEqual(slot.session.player, { id: 2, dimension: 'overworld', pose: stockSpawn });
  assert.equal((await owner.snapshot()).raw, before.raw);
  assert.equal(slot.session.canonicalRevision(ledger), 0);
  t.diagnostic(JSON.stringify({ seed, generation, originalFixtureRevisions: [16, 19],
    nativeFixtureOwnerRevisions: [1, 2, 3, 4], abortedFinalCheckpoints: aborted, recoveredLifetime: 2,
    historicalCrossingTicks: [100, 200] }));
});
