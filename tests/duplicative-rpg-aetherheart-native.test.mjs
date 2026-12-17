import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { acceptsAetherheartReceipt, aetherheartLedger } from '../src/duplicative-rpg/aetherheart-receipt.mjs';
import { LifetimeRecording } from '../src/duplicative-rpg/recording.mjs';
import { openStockDuplicativeWorld } from '../src/duplicative-rpg/stock-world.mjs';
import { duplicativeLifePorts } from '../src/duplicative-rpg/stock-world-slots.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { collides } from '../src/voxel.mjs';
import { observeAetherwildsPedestal, openPrivateAetherwildsRelic } from '../src/world-ascension/aetherwilds-relic-claim.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

function readGroundedPedestal(world, pose, resident) {
  const { x, y: feet, z } = pose;
  const onGround = !collides(world, x, feet, z) && collides(world, x, feet - .05, z);
  const eye = [x, feet + 1.55, z];
  const pedestal = world.base.aetherwildsGatewaySite.pedestal;
  const offset = [pedestal.x + .5 - eye[0], pedestal.y + .5 - eye[1], pedestal.z + .5 - eye[2]];
  const distance = Math.hypot(...offset);
  return observeAetherwildsPedestal(world, { x, feet, z, onGround }, eye,
    offset.map(value => value / distance), resident, () => 1);
}

test('the original Aetherheart is recovered and replayed independently of the next lifetime’s claim', async t => {
  const fixture = await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-04/v257-seed19-expedition-crossing-browser.json', import.meta.url));
  assert.equal(createHash('sha256').update(fixture).digest('hex'),
    '3c1fc85c3d14003755cde080df2cc502bc42a89309781e5661084eb7306e6ef9');
  const { canonical } = JSON.parse(fixture);
  const [, , generation] = JSON.parse(canonical.scope);
  const [original] = canonical.receipts;
  const seed = 19;
  const openNative = () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generation)));
  const originalWorld = openNative(), site = originalWorld.base.aetherwildsGatewaySite;
  assert.equal(original.claim, site.id);
  assert.deepEqual(JSON.parse(original.request.evidence).pedestal, site.pedestal);
  const stance = { x: site.origin.x + .5, y: site.origin.y + 1, z: site.origin.z + 1.5, yaw: 0, pitch: 0 };
  assert.equal(readGroundedPedestal(originalWorld, stance, () => true)?.site, site);

  const oldKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: { bound: (lower, upper) => ({ lower, upper }) } });
  t.after(() => {
    if (oldKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', oldKeyRange);
    else delete globalThis.IDBKeyRange;
  });

  const ordinary = await openPrivateAetherwildsRelic({ indexedDB: nativeJournalDatabases().indexedDB, site, seed,
    generation, readPedestal: () => readGroundedPedestal(originalWorld, stance, () => true), verifyWriter: () => true });
  t.after(ordinary.close);
  assert.deepEqual((await ordinary.claim()).receipt, original);
  assert.deepEqual((await ordinary.claim()).receipt, original);

  let armed = false, aborted = 0;
  const { indexedDB } = nativeJournalDatabases({ abortPut(name, table, key, { current } = {}) {
    if (!armed || name !== 'mythwrought-duplicative-rpg-checkpoints-v1' || table !== 'heads' ||
        key !== String(seed) || current?.runtime.pending !== null) return false;
    armed = false;
    aborted++;
    return true;
  } });
  const options = { indexedDB, openNative, seed };
  const savedLocal = new Map();
  const storage = { get length() { return savedLocal.size; },
    key: index => [...savedLocal.keys()][index] ?? null, getItem: key => savedLocal.get(key) ?? null,
    setItem: (key, value) => savedLocal.set(key, value), removeItem: key => savedLocal.delete(key) };
  let slot = await openStockDuplicativeWorld({ ...options, create: true });
  let owner;
  t.after(() => { owner?.close(); slot.close(); });
  async function openOwner() {
    const capture = slot;
    const { world, session } = capture, { base } = world;
    const lifeDB = duplicativeLifePorts(storage, indexedDB, seed, session.player.id).indexedDB;
    const observe = () => {
      const { pose, dimension } = session.player;
      const resident = session.view('overworld').hasColumn;
      return dimension === 'overworld' && readGroundedPedestal(world, pose, (x, _y, z) => resident(x, z));
    };
    return openPrivateAetherwildsRelic({ indexedDB: lifeDB, site: base.aetherwildsGatewaySite, seed, generation,
      temporalCapture: capture, verifyWriter: () => capture === slot,
      readPedestal: () => capture.inputBlocked ? null : observe(),
      readSettlingPedestal(request) {
        assert.equal(capture.authorizesOwnerRead(aetherheartLedger, request), true);
        assert.equal(capture.authorizesOwnerRead(aetherheartLedger, { ...request, attemptId: 'different' }), false);
        return observe();
      } });
  }
  const ownsHeart = id => slot.session.actorState(id)?.inventory.get('aetherheart');
  const spawn = slot.session.player.pose;
  owner = await openOwner();
  assert.deepEqual(await owner.claim(), { ok: false, reason: 'pedestal-unavailable' });
  assert.deepEqual(await owner.craftRod(), { ok: false, reason: 'unqualified-lifetime-source' });
  slot.session.arrive(10, 'overworld', stance);
  slot.session.advanceTo(100);
  await slot.save();
  armed = true;
  await assert.rejects(owner.claim(), /Checkpoint transaction aborted/);
  assert.equal(aborted, 1);
  assert.equal((await owner.read()).revision, original.revision);
  assert.equal(slot.paused, true);
  owner.close();
  slot.close();

  slot = await openStockDuplicativeWorld(options);
  assert.equal(slot.paused, true);
  assert.equal(slot.session.canonicalRevision(aetherheartLedger), 0);
  assert.equal(ownsHeart(1), undefined);
  owner = await openOwner();
  assert.equal(slot.paused, false);
  assert.equal(ownsHeart(1), 1);
  const first = await owner.claim();
  assert.equal(first.replayed, true);
  assert.deepEqual(first.receipt, original);
  assert.equal(slot.session.canonicalRevision(aetherheartLedger), 1);

  slot.session.advanceTo(200);
  assert.equal(await slot.recordDamage({ health: 0, amount: 100, down: true }), true);
  assert.deepEqual(slot.session.player, { id: 2, dimension: 'overworld', pose: spawn });
  assert.equal(ownsHeart(2), undefined);
  assert.equal((await owner.claim()).ok, false);
  owner.close();
  const cursor = new LifetimeRecording(slot.session.checkpoint().recordings[0], true).cursor();
  const actions = [];
  for (let event; (event = cursor.read());) {
    if (event.kind === 'action' && event.receipt.provenance?.ledger === aetherheartLedger) actions.push(event);
  }
  assert.equal(actions.length, 1);
  assert.equal(actions[0].at, 100);
  const { receipt } = actions[0];
  assert.equal(acceptsAetherheartReceipt(receipt, site), true);
  assert.equal(acceptsAetherheartReceipt({ ...receipt, inventory: [['aetherheart', 2]] }, site), false);
  assert.equal(acceptsAetherheartReceipt({ ...receipt, provenance: { ...receipt.provenance, sourceRevision: 'terrain:01' } }, site), false);
  assert.equal(acceptsAetherheartReceipt(receipt, { ...site, id: 'another-site' }), false);

  owner = await openOwner();
  slot.session.arrive(20, 'overworld', stance);
  const second = await owner.claim();
  assert.equal(second.ok, true);
  assert.equal(second.replayed, false);
  assert.deepEqual(second.receipt, original);
  assert.equal(ownsHeart(2), 1);
  assert.equal(ownsHeart(1), undefined);
  slot.session.advanceTo(100);
  assert.equal(ownsHeart(1), 1);
  assert.equal(ownsHeart(2), 1);
  const archive = slot.session.checkpoint();
  await slot.save();
  owner.close();
  slot.close();

  slot = await openStockDuplicativeWorld(options);
  owner = await openOwner();
  assert.deepEqual(slot.session.checkpoint(), archive);
  assert.equal(ownsHeart(1), 1);
  assert.equal(ownsHeart(2), 1);
  const reopened = await owner.claim();
  assert.equal(reopened.replayed, true);
  assert.deepEqual(reopened.receipt, original);
  t.diagnostic(JSON.stringify({ seed, generation, site: site.id, abortedFinalCheckpoints: aborted,
    firstClaimTick: 100, nextClaimTick: 20, recoveredLifetime: 2, exactReceipts: true }));
});
