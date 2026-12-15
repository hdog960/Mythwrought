import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {GAMEPLAY_DB, GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {duplicativeLifePorts} from '../src/duplicative-rpg/stock-world-slots.mjs';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {createLiveMobSession} from '../src/mobs/live-game.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {sampleSkyAtmosphere} from '../src/sky-atmosphere.mjs';
import {frontierMaterial} from '../src/veilreach-expansion/frontier-recipes.mjs';
import {openGleamstepHarvest} from '../src/veilreach-expansion/gleamstep-harvest.mjs';
import {openWindcutKite, WINDCUT_KITE_MOLT_FLIGHT_HEIGHT} from '../src/veilreach-expansion/mounted-windcut-kite.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';

const seed = 27206, generator = 'mythwrought-world-ascension-v93-windfold-needlewalk';
const source = 'harvest:foraging:windcut-kite-molt', item = frontierMaterial('molted-kite-quill');
const legacyKey = worldSlotKey(179), legacy = JSON.stringify({schema: 1, seed: 179, edits: [[42, 64, -42, 3]]});

test('both original Kite molts use the live Duplicative clock and recover only in the owning lifetime', async t => {
  const priorKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  t.after(() => {
    if (priorKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', priorKeyRange);
    else delete globalThis.IDBKeyRange;
  });
  const path = new URL('../docs/developer-checkpoints/evidence/2026-12-12/v688-native-windcut-kite.json', import.meta.url);
  const original = JSON.parse(await readFile(path));
  assert.equal(original.seed, seed);
  async function verify({formerClock}) {
    const {indexedDB, databases} = nativeJournalDatabases();
    const data = new Map([[legacyKey, legacy]]);
    const storage = {get length() { return data.size; }, key: index => [...data.keys()][index] ?? null,
      getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key)};
    const open = {indexedDB, seed,
      openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)))};
    const scope = JSON.stringify(JSON.stringify(['world:' + seed, generator, 'frontier-survival-v1']));
    const rawLedger = life => databases.get('mythwrought-duplicative-rpg-life-v1:' + seed + ':' + life + ':' + GAMEPLAY_DB)
      ?.get(GAMEPLAY_STORE)?.get(scope);
    let slot, fauna, gathering, frames = 0;
    const pose = () => slot.session.player.pose;
    const grounded = () => slot.movementState().onGround;
    async function mount() {
      const {world, readWorldTimeMs} = slot;
      const life = duplicativeLifePorts(storage, indexedDB, seed, slot.session.player.id);
      const kite = openWindcutKite(world, formerClock ? undefined : {readTime: readWorldTimeMs});
      assert.ok(kite);
      fauna = createLiveMobSession({world, seed, storage: life.storage, nativeFauna: [kite], physicalSections: true,
        playerAt() { const {x, y, z} = pose(); return [x, y, z]; }, playerGrounded: grounded,
        resident(cx, cz) {
          const {x, z} = pose();
          return Math.abs(cx - Math.floor(x / 16)) <= 1 && Math.abs(cz - Math.floor(z / 16)) <= 1;
        },
        biomeAt: () => 'alpine', caveAt: () => ({underground: false}), allowNativeFauna: () => true,
        skyAt() {
          const {daylight, sunDirection} = sampleSkyAtmosphere(readWorldTimeMs());
          return {light: Math.max(.42, Math.min(1, daylight)), dayPhase: daylight > .8 ? 'day' : daylight < .17 ? 'night' :
            sunDirection[0] > 0 ? 'dawn' : 'dusk'};
        }});
      gathering = await openGleamstepHarvest({world, indexedDB: life.indexedDB, isCurrent: () => slot.world === world,
        temporalCapture: slot, readRevision: createMobSourceRevision(world), readTime: readWorldTimeMs,
        readNearbyMolts: () => grounded() ? fauna.nearbyFaunaMolt() : [], readTarget: () => null,
        readCraftPose: () => null, projectHarvest: () => assert.fail('Kite molt must preserve original terrain')});
    }
    function closeOwners() {
      gathering?.dispose(); gathering = null;
      fauna?.dispose(); fauna = null;
    }
    function step(input = {}) {
      assert.ok(slot.step(input));
      if (++frames % 3 === 0) fauna?.advance(.03);
    }
    function walk(x, z) {
      for (let frame = 0; frame < 400; frame++) {
        const player = pose(), dx = x - player.x, dz = z - player.z;
        if (grounded() && Math.abs(player.y - 145) < .025 && Math.hypot(dx, dz) < .12) return;
        step({forward: 1, yaw: Math.atan2(dx, dz)});
      }
      assert.fail(JSON.stringify({target: [x, z], pose: pose()}));
    }
    try {
      slot = await openStockDuplicativeWorld({...open, create: true});
      assert.equal(slot.readWorldTimeMs(), Math.floor(slot.session.worldTime / 1000));
      const [x, y, z] = original.approach;
      // Begin at the authenticated sill. Every subsequent pose uses stock input.
      slot.session.arrive(10_000, 'overworld', {x, y: y + .001, z, yaw: Math.PI, pitch: 0});
      for (const [dx, dz] of [[0, -10], [-3, -10], [-3, 0], [0, 0], [3, 0], [3, -10], [0, -10], [0, 0]])
        walk(x + dx, z + dz);
      assert.ok(original.origins.every(([x, , z]) => slot.session.view().hasColumn(Math.floor(x), Math.floor(z))));
      await mount();
      const actors = () => fauna.nativeFaunaActors(original.species);
      const flew = new Set(), returned = new Set();
      for (let tick = 0; tick < 4000 && returned.size < original.origins.length; tick++) {
        step();
        for (const actor of actors()) {
          if (actor.motionMode === 'fly' && !actor.grounded && actor.position[1] > actor.origin[1] + WINDCUT_KITE_MOLT_FLIGHT_HEIGHT)
            flew.add(actor.id);
          if (actor.grounded && flew.has(actor.id) &&
              Math.hypot(...actor.position.map((value, index) => value - actor.origin[index])) < .16) returned.add(actor.id);
        }
      }
      assert.equal(returned.size, 2, JSON.stringify({flew: [...flew], returned: [...returned], actors: actors()}));
      assert.deepEqual(actors().map(({origin}) => origin).sort((a, b) => b[2] - a[2]), original.origins);
      const evidence = [];
      for (const origin of original.origins) {
        walk(origin[0], origin[2] + .85);
        fauna.advance(.03);
        const molt = fauna.nearbyFaunaMolt().find(row => row.origin.join() === origin.join());
        assert.ok(molt, JSON.stringify({origin, pose: pose(), actors: actors()}));
        evidence.push({origin, landedAt: molt.landedAt, takenAt: slot.readWorldTimeMs()});
        assert.equal(gathering.moltAvailable(), !formerClock);
        assert.equal((await gathering.collectMolt()).ok, !formerClock);
        assert.equal((await gathering.collectMolt()).ok, false, 'The same original molt cannot grant a second quill');
      }
      console.log(JSON.stringify({formerClock, seed, evidence}));
      if (formerClock) {
        assert.ok(evidence.every(({landedAt, takenAt}) => landedAt > takenAt));
        assert.equal(gathering.adventureEvidence().revision, 0);
        return;
      }
      assert.ok(evidence.every(({landedAt, takenAt}) => landedAt <= takenAt));
      assert.deepEqual(slot.session.actorState(1).inventory.get(item), {count: 2});
      const bytes = rawLedger(1), receipts = JSON.parse(bytes).receipts;
      assert.deepEqual(receipts.map(row => row.request.source), [source, source]);
      assert.deepEqual(receipts.map(row => row.claim), original.origins.map(origin => 'kite-molt:' + origin.join(':') + ':1'));
      assert.deepEqual(receipts.map(row => JSON.parse(row.outcome).origin), original.origins);
      assert.deepEqual(receipts.map(row => JSON.parse(row.request.evidence).landedAt), evidence.map(row => row.landedAt));
      assert.equal(slot.session.canonicalRevision('gi2:frontier-gathering'), 2);
      const pinned = slot.session.original, elapsed = slot.session.clock, time = slot.readWorldTimeMs();
      await slot.save();
      closeOwners(); slot.close();
      slot = await openStockDuplicativeWorld(open);
      await mount();
      assert.equal(slot.readWorldTimeMs(), time);
      assert.equal(rawLedger(1), bytes);
      assert.equal(gathering.adventureEvidence().revision, 2);
      assert.equal(gathering.moltAvailable(), false);
      assert.deepEqual(slot.session.actorState(1).inventory.get(item), {count: 2});

      closeOwners();
      step();
      await slot.endLife('fall');
      assert.equal(slot.session.player.id, 2);
      assert.equal(slot.readWorldTimeMs(), pinned.startTime / 1000);
      await mount();
      assert.equal(gathering.adventureEvidence().revision, 0);
      assert.equal(gathering.moltAvailable(), false);
      while (!slot.session.advanceTo(elapsed, {eventBudget: 1024}).reached) {}
      assert.equal(slot.readWorldTimeMs(), time);
      assert.deepEqual(slot.session.actorState(1).inventory.get(item), {count: 2});
      assert.equal(slot.session.actorState(2).inventory.has(item), false);
      assert.equal(rawLedger(1), bytes);
      await slot.save();
      closeOwners(); slot.close();
      slot = await openStockDuplicativeWorld(open);
      await mount();
      assert.equal(slot.session.player.id, 2);
      assert.equal(slot.readWorldTimeMs(), time);
      assert.equal(gathering.adventureEvidence().revision, 0);
      assert.deepEqual(slot.session.actorState(1).inventory.get(item), {count: 2});
      assert.equal(slot.session.actorState(2).inventory.has(item), false);
      assert.equal(rawLedger(1), bytes);
      assert.equal(data.get(legacyKey), legacy);
      assert.equal(slot.world.base.edits.size, 0);
      assert.deepEqual(slot.world.pack2Snapshot().cells, []);
    } finally {
      closeOwners();
      slot?.close();
    }
  }
  await verify({formerClock: true});
  await verify({formerClock: false});
});
