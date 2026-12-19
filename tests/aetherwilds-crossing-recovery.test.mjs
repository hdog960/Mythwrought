import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { settledCrossingDestination } from '../src/aetherwilds/crossing.mjs';
import { DuplicativeSession } from '../src/duplicative-rpg/session.mjs';
import { openStockDuplicativeWorld } from '../src/duplicative-rpg/stock-world.mjs';
import { PHYSICAL_LAYER_COUNT, runtimeSectionForY } from '../src/world-height.mjs';
import { gameplayTransition } from '../src/age-of-integration/gameplay-transactions.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, CHUNK_SIZE, chunkCoord, collides } from '../src/voxel.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsCrossingOwner } from '../src/world-ascension/aetherwilds-crossing-owner.mjs';
import { createAetherwildsHealthHost, validAetherwildsHealth } from '../src/world-ascension/aetherwilds-health-owner.mjs';
import { aetherwildsRodPair } from '../src/world-ascension/aetherwilds-rod.mjs';
import {runInNewContext} from 'node:vm';
import {watchGatewayColdNotice} from './helpers/aetherwilds-cold-notice.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

test('the original pair can recover a return interrupted by canonical health', async t => {
  const evidence = name => readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-04/' + name + '.json', import.meta.url));
  const bytes = evidence('v257-seed19-expedition-crossing-browser');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), '3c1fc85c3d14003755cde080df2cc502bc42a89309781e5661084eb7306e6ef9');
  const fixture = JSON.parse(bytes);
  const { canonical } = fixture, prior = JSON.parse(canonical.state);
  const seed = 19, [worldId, profileId, generator] = JSON.parse(canonical.scope);
  const scope = { worldId, profileId, generation: generator };
  const actorId = canonical.receipts.at(-1).request.actorId;
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const main = new Pack2LiveWorld(base), wilds = createAetherwildsArrival(seed, { generator });
  const arrivalSection = runtimeSectionForY(wilds.arrival.feet);
  const ordinaryMesh = wilds.meshChunk(-123, -127, arrivalSection);
  assert.equal(createHash('sha256').update(Buffer.from(ordinaryMesh.buffer)).digest('hex'),
    'ab5dd3d661aa868d56dc8c66b68827f31f455fa48c284bc6658043b2efa63cc3');
  const seamX = -122 * CHUNK_SIZE, seamZ = Math.floor(wilds.arrival.z);
  const nearColumn = (x, z) => x === seamX - 1 && z === seamZ;
  const bothColumns = (x, z) => (x === seamX - 1 || x === seamX) && z === seamZ;
  const seamTriangles = vertices => {
    let count = 0;
    for (let i = 0; i < vertices.length; i += 27) {
      if ([vertices[i], vertices[i + 9], vertices[i + 18]].every(x => x === seamX)) count++;
    }
    return count;
  };
  assert.equal(wilds.meshChunk(-122, -127, arrivalSection, undefined, nearColumn).length, 0);
  assert.ok(wilds.meshChunk(-122, -127, arrivalSection, undefined, bothColumns).length > 0);
  const exposed = wilds.meshChunk(-123, -127, arrivalSection, undefined, nearColumn);
  const joined = wilds.meshChunk(-123, -127, arrivalSection, undefined, bothColumns);
  const exposedFaces = seamTriangles(exposed), joinedFaces = seamTriangles(joined);
  assert.ok(exposedFaces > joinedFaces);
  const terrainBefore = JSON.stringify(main.save());
  assert.equal(base.aetherwildsGatewaySite.id, fixture.site);
  const pair = aetherwildsRodPair(base.aetherwildsGatewaySite, wilds.arrival);
  assert.deepEqual(pair, prior.rodInstallation);
  const archivedOutbound = canonical.receipts[15];
  const archivedReturn = canonical.receipts[18];
  assert.deepEqual(settledCrossingDestination(archivedOutbound, pair), prior.firstPair.arrival);
  assert.deepEqual(settledCrossingDestination(archivedReturn, pair), prior.crossing.player);
  assert.equal(settledCrossingDestination(canonical.receipts[14], pair), null);
  assert.equal(settledCrossingDestination(archivedOutbound, { ...pair, id: 'aw:other-pair' }), null);
  assert.equal(settledCrossingDestination({ ...archivedOutbound, revision: archivedOutbound.revision + 1 }, pair), null);
  assert.equal(settledCrossingDestination({ ...archivedOutbound, outcome: '{' }, pair), null);
  const changed = JSON.parse(archivedOutbound.outcome);
  changed.destination.x++;
  assert.equal(settledCrossingDestination({ ...archivedOutbound, outcome: JSON.stringify(changed) }, pair), null);
  const landing = { main: prior.crossing.player, [pair.b.dimension]: prior.firstPair.arrival };
  for (const rod of [pair.a, pair.b]) {
    const terrain = rod.dimension === 'main' ? main : wilds.world;
    const { x, y, z } = landing[rod.dimension];
    assert.equal(terrain.get(rod.x, rod.y, rod.z), BLOCK.AIR);
    assert.notEqual(terrain.get(rod.x, rod.y - 1, rod.z), BLOCK.AIR);
    assert.equal(collides(terrain, x + .5, y, z + .5), false);
    assert.equal(collides(terrain, x + .5, y - .05, z + .5), true);
  }
  const healthBytes = evidence('aetherwilds-canonical-health-browser');
  assert.equal(createHash('sha256').update(healthBytes).digest('hex'), 'bc56c855544f8bcba10a977401a9a6d92c6a22ba61df7f4a032f969662e05212');
  const { firstDamage } = JSON.parse(healthBytes);
  const { amount, source } = JSON.parse(firstDamage.request.evidence);
  const event = { type: 'damage', amount, source, target: 'player' };
  let pose = landing.main, raw = JSON.stringify(canonical), observedDamage, staleFinish;
  const lostReplies = new Set(['aetherwilds:crossing-reserved', 'aetherwilds:crossing-settled', 'aetherwilds:crossing-cancelled']);
  const recoveredReplies = [];
  let refuseBeforeCommit = false;
  const mountCrossing = () => createAetherwildsCrossingOwner({ pair, actorId, readPose: () => pose,
    observe: rod => ({ loaded: true, rod: true, safe: true, landing: landing[rod.dimension] }) });
  let crossing = mountCrossing();
  const host = { scope, canInitialize: () => false,
    readContext: () => ({ ...scope, actorId, active: true, writable: true, mode: 'survival' }),
    validateState(value) {
      const state = JSON.parse(value);
      return crossing.validate(state.crossing) && validAetherwildsHealth(state);
    },
    plan: (request, value) => crossing.plan(request, JSON.parse(value)),
    commitGuard: (before, _after, request) => crossing.verifiesPrior(before, request) &&
      Boolean(crossing.plan(request, JSON.parse(JSON.parse(before).state))),
  };
  const health = createAetherwildsHealthHost(host, { actorId, legacyHealth: () => 100,
    authorizeDamage: candidate => candidate === event, candidateRespawn: () => false, now: () => 2689 });
  function run(kind, request) {
    const transition = gameplayTransition(raw, { kind, request }, health.host);
    if (Object.hasOwn(transition, 'next')) raw = transition.next;
    return transition.result;
  }
  const owner = { read: async () => run('read'), snapshot: async () => run('snapshot'),
    async commit(request) {
      if (request.source === 'aetherwilds:crossing-settled' && pose.dimension === pair.b.dimension && !observedDamage) {
        observedDamage = await authority.settleDamage(event);
        staleFinish = run('commit', request);
        return staleFinish;
      }
      if (refuseBeforeCommit) throw new Error('Transaction did not reach the owner');
      const result = run('commit', request);
      if (result.ok && lostReplies.delete(request.source)) throw new Error('Committed reply lost');
      return result;
    },
    async recover(request) {
      const result = run('recover', request);
      if (result.ok) recoveredReplies.push(result.receipt.revision);
      return result;
    },
  };
  const authority = await health.bind(owner);
  const outbound = await crossing.use(owner);
  assert.equal(outbound.ok, true);
  assert.equal(outbound.replayed, true);
  pose = settledCrossingDestination(outbound.receipt, pair);
  assert.deepEqual(pose, landing[pair.b.dimension]);
  const interrupted = await crossing.use(owner);
  assert.deepEqual(interrupted, staleFinish);
  assert.equal(interrupted.reason, 'stale-revision');
  assert.equal(observedDamage.status, 'committed');
  const pending = JSON.parse(run('read').state).crossing;
  assert.equal(pending.pending.id, 'crossing:21');
  assert.deepEqual(pending.player, pose);

  crossing = mountCrossing();
  const interruptedBytes = raw;
  const late = await owner.commit({ actorId, source: 'aetherwilds:crossing-settled',
    expectedRevision: run('read').revision, sourceRevision: 'pair:' + pair.id,
    attemptId: pending.pending.id, evidence: JSON.stringify(pending.pending) });
  assert.equal(late.reason, 'owner-denied');
  assert.equal(raw, interruptedBytes);
  const missingProof = JSON.parse(interruptedBytes);
  missingProof.receipts[pending.pending.revision].outcome = '{}';
  raw = JSON.stringify(missingProof);
  const unsupported = raw;
  assert.equal((await crossing.recover(owner)).reason, 'commit-guard-denied');
  assert.equal(raw, unsupported);
  raw = interruptedBytes;
  const recovered = await crossing.recover(owner);
  assert.equal(recovered.ok, true, JSON.stringify(recovered));
  assert.deepEqual(JSON.parse(recovered.state).crossing, { ...pending, pending: null });
  const cancelled = raw;
  assert.equal((await crossing.recover(owner)).state, recovered.state);
  assert.equal(raw, cancelled);
  const returned = await crossing.use(owner);
  assert.equal(returned.ok, true);
  assert.equal(returned.replayed, false);
  assert.deepEqual(recoveredReplies, [20, 21, 27]);
  assert.equal(lostReplies.size, 0);
  const acceptedReturn = settledCrossingDestination(returned.receipt, pair);
  assert.deepEqual(acceptedReturn, landing.main);
  assert.equal(settledCrossingDestination(interrupted.receipt, pair), null);
  const final = JSON.parse(raw), state = JSON.parse(final.state);
  assert.deepEqual(final.receipts.slice(0, 19), canonical.receipts);
  assert.deepEqual(final.receipts.slice(19).map(row => row.request.source), [
    'aetherwilds:crossing-reserved', 'aetherwilds:crossing-settled', 'aetherwilds:crossing-reserved',
    'aetherwilds:initialize-health', 'health:reserve', 'health:event', 'health:clear',
    'aetherwilds:crossing-cancelled', 'aetherwilds:crossing-reserved', 'aetherwilds:crossing-settled',
  ]);
  assert.deepEqual(state.crossing, { player: landing.main, pending: null, lastCrossingId: 'crossing:27' });
  assert.equal(state.health.health, 100 - event.amount);
  assert.deepEqual(state.inventory, prior.inventory);
  assert.equal(JSON.stringify(main.save()), terrainBefore);
  const completedBytes = raw;
  crossing = mountCrossing();
  assert.deepEqual(JSON.parse((await crossing.recover(owner)).state).crossing, state.crossing);
  assert.equal(raw, completedBytes);
  const originalDeparture = pose;
  pose = acceptedReturn;
  refuseBeforeCommit = true;
  const uncommitted = await crossing.use(owner);
  assert.equal(uncommitted.reason, 'not-committed');
  assert.equal(raw, completedBytes);
  assert.deepEqual(recoveredReplies, [20, 21, 27]);
  pose = originalDeparture;
  refuseBeforeCommit = false;
  authority.retire();

  // Use the actual accepted owner landings on the temporal core's native ports.
  // This is a separate temporal journey and leaves the stock owner stream exact.
  const realm = pair.b.dimension, reads = new Map(), transitions = [];
  const playerPose = point => ({ x: point.x + .5, y: point.y + .001, z: point.z + .5,
    yaw: point.dimension === realm ? -3 * Math.PI / 4 : 0, pitch: 0 });
  const ports = {
    openSource(_identity, dimension) {
      assert.ok(dimension === 'overworld' || dimension === realm);
      const terrain = dimension === realm ? wilds.world : main;
      return { seed, natural(x, y, z) {
        reads.set(dimension, (reads.get(dimension) ?? 0) + 1);
        return terrain.get(x, y, z);
      } };
    },
    openProjection: () => ({ apply() {}, transition: arrival => transitions.push(arrival) }),
  };
  const temporal = new DuplicativeSession({ seed, generator, dimension: 'overworld', startTime: 0,
    spawn: playerPose(landing.main) }, ports);
  const { x, z } = pose;
  assert.equal(temporal.view(realm).hasColumn(x, z), false);
  assert.equal(reads.has(realm), false);
  temporal.arrive(10, realm, playerPose(pose));
  assert.equal(reads.get(realm), 9 * PHYSICAL_LAYER_COUNT);
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      assert.equal(temporal.view(realm).hasColumn(x + dx, z + dz), Math.max(Math.abs(dx), Math.abs(dz)) <= 1);
    }
  }
  assert.equal(collides(temporal.view(), x + .5, pose.y, z + .5), false);
  assert.equal(collides(temporal.view(), x + .5, pose.y - .05, z + .5), true);
  temporal.arrive(20, 'overworld', playerPose(acceptedReturn));
  temporal.die(30, 'health');
  assert.deepEqual(temporal.mapCoverage(realm, x, z), { historical: 1, physical: 0 });
  const restored = DuplicativeSession.restore(temporal.checkpoint(), ports);
  restored.advanceTo(9);
  assert.equal(restored.actorState(1).dimension, 'overworld');
  restored.advanceTo(10);
  assert.equal(restored.actorState(1).dimension, realm);
  assert.deepEqual(restored.actorState(1).pose, playerPose(pose));
  assert.equal(restored.player.dimension, 'overworld');
  restored.advanceTo(20);
  assert.deepEqual(restored.actorState(1).pose, playerPose(acceptedReturn));
  assert.deepEqual(transitions.map(({ origin, dimension, at }) => [origin, dimension, at]), [
    ['live', realm, 10], ['live', 'overworld', 20], ['historical', realm, 10], ['historical', 'overworld', 20],
  ]);
  assert.equal(raw, completedBytes);

  const keyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: {
    bound: (lower, upper) => ({ lower, upper }),
  } });
  t.after(() => {
    if (keyRange) Object.defineProperty(globalThis, 'IDBKeyRange', keyRange);
    else delete globalThis.IDBKeyRange;
  });
  const { indexedDB } = nativeJournalDatabases();
  const settings = { indexedDB, seed, openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator))) };
  let slot = await openStockDuplicativeWorld({ ...settings, create: true });
  try {
    const spawn = slot.session.player.pose;
    const ground = [Math.floor(spawn.x), Math.floor(spawn.y) - 1, Math.floor(spawn.z)];
    const support = slot.world.get(...ground);
    const originalWorld = JSON.stringify(slot.world.save());
    assert.notEqual(support, BLOCK.AIR);
    assert.equal(slot.session.view(realm).get(x, pose.y - 1, z), BLOCK.AIR);
    const section = runtimeSectionForY(pose.y);
    const sections = new Map();
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const chunk = [chunkCoord(x + dx), chunkCoord(z + dz), section];
      sections.set(chunk.join(','), chunk);
    }
    const chunks = [...sections.values()];
    const meshes = () => chunks.map(chunk => slot.meshAetherwildsChunk(...chunk));
    assert.ok(meshes().every(data => data.length === 0));
    assert.ok(slot.step({}));
    assert.ok(slot.step({ jump: true }));
    assert.ok(slot.movementState().vY > 0);
    const realmAt = slot.session.clock + 10;
    slot.session.arrive(realmAt, realm, playerPose(pose));
    // The accepted landing can be saved before the next input frame.
    const arrivalRevision = await slot.save();
    slot.close();
    slot = await openStockDuplicativeWorld(settings);
    assert.equal(slot.revision, arrivalRevision);
    assert.deepEqual(slot.session.player.pose, playerPose(pose));
    assert.equal(slot.movementState().vY, 0);
    assert.ok(slot.step({}));
    assert.equal(slot.movementState().onGround, true);
    assert.equal(slot.world.get(...ground), support);
    assert.equal(slot.world.get(x, pose.y - 1, z), BLOCK.AIR);
    assert.equal(slot.session.view().get(x, pose.y - 1, z), wilds.world.get(x, pose.y - 1, z));
    const visible = meshes();
    const occupiedMesh = visible.findIndex(data => data.length > 0);
    assert.notEqual(occupiedMesh, -1);
    for (const data of visible) {
      assert.equal(data.length % 27, 0);
      for (let i = 0; i < data.length; i += 9) {
        assert.ok(data[i] >= x - 1 && data[i] <= x + 2);
        assert.ok(data[i + 2] >= z - 1 && data[i + 2] <= z + 2);
      }
    }
    assert.throws(() => slot.meshAetherwildsChunk(...chunks[occupiedMesh], 0), /native owner budget/);
    t.diagnostic(JSON.stringify({ ordinaryMeshBytes: ordinaryMesh.byteLength, exposedFaces, joinedFaces,
      occupiedChunks: chunks, meshBytes: visible.map(data => data.byteLength) }));
    const revision = await slot.save();
    const active = slot.session.player;
    slot.close();
    slot = await openStockDuplicativeWorld(settings);
    assert.equal(slot.revision, revision);
    assert.deepEqual(slot.session.player, active);
    assert.equal(slot.world.get(...ground), support);
    assert.equal(slot.world.get(x, pose.y - 1, z), BLOCK.AIR);
    assert.equal(slot.session.statistics().materializedColumns, 18);
    assert.equal(slot.session.view().hasColumn(x + 2, z), false);
    assert.deepEqual(meshes(), visible);
    assert.equal((await slot.editVoxel({})).ok, false);
    assert.equal(await slot.renewFrontierPlants([[x, pose.y - 1, z, BLOCK.WOOD]]), false);
    assert.equal(JSON.stringify(slot.world.save()), originalWorld);
    assert.equal(await slot.recordDamage({ health: 0, amount: 100, down: true }), true);
    assert.deepEqual(slot.session.player, { id: 2, dimension: 'overworld', pose: spawn });
    assert.deepEqual(slot.session.mapCoverage(realm, x, z), { historical: 1, physical: 0 });
    assert.ok(meshes().every(data => data.length === 0));
    const sealed = slot.session.checkpoint();
    slot.close();
    slot = await openStockDuplicativeWorld(settings);
    assert.deepEqual(slot.session.checkpoint(), sealed);
    slot.session.advanceTo(realmAt);
    assert.deepEqual(slot.session.actorState(1).pose, playerPose(pose));
    assert.equal(slot.session.actorState(1).dimension, realm);
    assert.equal(slot.session.player.dimension, 'overworld');
    assert.deepEqual(slot.session.mapCoverage(realm, x, z), { historical: 1, physical: 1 });
    assert.deepEqual(meshes(), visible);
    assert.equal(slot.world.get(...ground), support);
    assert.equal(JSON.stringify(slot.world.save()), originalWorld);
  } finally {
    slot.close();
  }
});

test('cold gateway observer records the exact recovery announcement before a competing cave notice',()=>{
  const document={},window={};
  const recovery='Recovered the gateway crossing', cave='Natural cave passage discovered ? explore carefully';
  const status={id:'status',textContent:cave};
  let deliver, disconnected=false;
  class Observer {
    constructor(callback){deliver=callback;}
    observe(node,options){
      assert.equal(node,document);
      assert.equal(options.childList,true);
      assert.equal(options.subtree,true);
    }
    disconnect(){disconnected=true;}
  }
  runInNewContext('('+watchGatewayColdNotice.toString()+')('+JSON.stringify(recovery)+')',
    {window,document,MutationObserver:Observer});
  deliver([{target:{id:'unrelated'},addedNodes:[{textContent:recovery}]},{target:status,addedNodes:[{textContent:cave}]}]);
  assert.equal(window.aetherwildsColdNotice,null);
  assert.equal(disconnected,false);
  deliver([{target:status,addedNodes:[{textContent:recovery}]},{target:status,addedNodes:[{textContent:cave}]}]);
  assert.equal(window.aetherwildsColdNotice,recovery);
  assert.equal(status.textContent,cave);
  assert.equal(disconnected,true);
});
