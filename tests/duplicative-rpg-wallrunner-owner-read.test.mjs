import assert from 'node:assert/strict';
import test from 'node:test';
import {GAMEPLAY_DB, GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {frontierFaunaCombatLedger, openFrontierFaunaCombat} from '../src/duplicative-rpg/frontier-fauna-combat.mjs';
import {openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {duplicativeLifePorts} from '../src/duplicative-rpg/stock-world-slots.mjs';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {createLiveMobSession} from '../src/mobs/live-game.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {openGleamstepHarvest} from '../src/veilreach-expansion/gleamstep-harvest.mjs';
import {surveyedFrontierFauna, WALLRUNNER_SPECIES} from '../src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';

const seed = 27206, generator = 'mythwrought-world-ascension-v92-cloudwell-ring';
const ledger = 'gi2:frontier-gathering', source = 'harvest:encounter:wallrunner-pad-scale';
const itemId = 'artifice:material:frontier-wallrunner-pad-scale';
// The original grounded snowline approach is independently authenticated in v892.
const stance = [579.5, 152.001, 523.5], originalPerch = [577.5, 152, 521.5];
const olderKey = worldSlotKey(179), olderSave = JSON.stringify({schema: 1, seed: 179, edits: [[42, 64, -42, 3]]});

test('the exact original Wallrunner defeat can be re-read during its own Gathering settlement', async t => {
  const keyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  t.after(() => {
    if (keyRange) Object.defineProperty(globalThis, 'IDBKeyRange', keyRange);
    else delete globalThis.IDBKeyRange;
  });
  const {indexedDB, databases} = nativeJournalDatabases();
  const slots = new Map([[olderKey, olderSave]]);
  const storage = {get length() { return slots.size; }, key: index => [...slots.keys()][index] ?? null,
    getItem: key => slots.get(key) ?? null, setItem: (key, value) => slots.set(key, value), removeItem: key => slots.delete(key)};
  const open = {indexedDB, seed, openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)))};
  const scope = JSON.stringify(JSON.stringify(['world:' + seed, generator, 'frontier-survival-v1']));
  const rawLedger = life => databases.get('mythwrought-duplicative-rpg-life-v1:' + seed + ':' + life + ':' + GAMEPLAY_DB)
    ?.get(GAMEPLAY_STORE)?.get(scope);
  let slot = await openStockDuplicativeWorld({...open, create: true});
  let fauna, gathering, combat, suspended = false, suspendAtSettlement = false, settlementReads = 0;
  const pose = () => {
    const {x, y, z} = slot.session.player.pose;
    return [x, y, z];
  };
  function sight(actor) {
    const eye = pose();
    eye[1] += 1.55;
    const delta = actor.position.map((value, axis) => value - eye[axis]);
    delta[1] += actor.species.body.height * .58;
    const distance = Math.hypot(...delta);
    return [eye, delta.map(value => value / distance)];
  }
  function walk(x, z) {
    for (let tick = 0; tick < 250; tick++) {
      const [px, , pz] = pose(), dx = x - px, dz = z - pz;
      if (slot.movementState().onGround && Math.hypot(dx, dz) < .13) return;
      assert.ok(slot.step({forward: 1, yaw: Math.atan2(dx, dz)}));
    }
    assert.fail(JSON.stringify({target: [x, z], pose: pose()}));
  }
  async function mount() {
    const {world, readWorldTimeMs} = slot, life = duplicativeLifePorts(storage, indexedDB, seed, slot.session.player.id);
    const nativeFauna = surveyedFrontierFauna(world, {readTime: readWorldTimeMs});
    assert.deepEqual(nativeFauna.map(({species}) => species.id), [WALLRUNNER_SPECIES]);
    fauna = createLiveMobSession({world, seed, nativeFauna, physicalSections: true, storage: life.storage,
      playerAt: pose, playerGrounded: () => slot.movementState().onGround, resident: () => true,
      biomeAt: () => 'alpine', caveAt: () => ({underground: false}), skyAt: () => ({light: 1, dayPhase: 'day'}),
      allowWrites: () => !suspended && !slot.inputBlocked,
      nativeFaunaCombat: {speciesId: WALLRUNNER_SPECIES, readLatest: () => slot.frontierFaunaStrike(),
        readTime: readWorldTimeMs,
        canReadPending: request => !suspended && slot.authorizesOwnerRead(frontierFaunaCombatLedger, request)},
      allowGatheringSettlementRead(request) {
        assert.equal(request.source, source);
        assert.equal(slot.authorizesOwnerRead(ledger, {...request, attemptId: 'different-actor'}), false);
        assert.equal(slot.authorizesOwnerRead(ledger, {...request, sourceRevision: 'stale'}), false);
        assert.equal(slot.authorizesOwnerRead(ledger, {...request, evidence: '{}'}), false);
        assert.equal(slot.authorizesOwnerRead('gi2:other-owner', request), false);
        if (suspended || suspendAtSettlement || !slot.authorizesOwnerRead(ledger, request)) return false;
        settlementReads++;
        return true;
      },
    });
    combat = await openFrontierFaunaCombat({world, indexedDB: life.indexedDB, isCurrent: () => world === slot.world,
      temporalCapture: slot,
      readStrike(request) {
        const actor = fauna.nativeFaunaActors(WALLRUNNER_SPECIES)[0];
        return actor && !suspended ? fauna.readNativeEncounterStrike(...sight(actor), request) : null;
      },
      applyStrike: (accepted, request) => fauna.applyNativeEncounterStrike(accepted, request),
    });
    gathering = await openGleamstepHarvest({world, indexedDB: life.indexedDB, isCurrent: () => world === slot.world,
      temporalCapture: slot, readRevision: createMobSourceRevision(world), readTime: readWorldTimeMs,
      readEncounterYield(request) {
        const actor = fauna.nativeFaunaActors(WALLRUNNER_SPECIES)[0];
        if (!actor || suspended || !slot.movementState().onGround) return null;
        const [eye, forward] = sight(actor);
        return fauna.observeNativeFaunaYield(eye, forward, request);
      },
      readTarget: () => null, readCraftPose: () => null, projectHarvest: () => assert.fail('The Pad Scale must leave terrain intact'),
    });
  }
  function dispose() {
    combat?.dispose(); combat = null;
    gathering?.dispose(); gathering = null;
    fauna?.dispose(); fauna = null;
    slot?.close();
  }
  try {
    slot.session.arrive(10_000, 'overworld', {x: stance[0], y: stance[1], z: stance[2], yaw: 0, pitch: 0});
    assert.ok(slot.step({}));
    assert.equal(slot.movementState().onGround, true);
    walk(578.5, 522.5);
    walk(stance[0], stance[2]);
    await mount();
    fauna.advance(.03);
    const admitted = fauna.nativeFaunaActors(WALLRUNNER_SPECIES)[0];
    assert.deepEqual(admitted?.origin, originalPerch, JSON.stringify({pose: pose(), status: fauna.status(),
      block: slot.world.get(577, 151, 521), nativeBlock: slot.world.base.naturalAndLandmarkBlock(577, 151, 521),
      column: slot.session.view().hasColumn(577, 521), actors: fauna.nativeFaunaActors(WALLRUNNER_SPECIES)}));
    assert.equal(gathering.encounterYieldAvailable(), false);
    walk(578.5, 522.5);
    for (const health of [20, 16, 12, 8, 4, 0]) {
      const strike=await combat.strike();
      assert.equal(strike.ok, true, strike.reason);
      assert.equal(strike.impact?.health, health);
      assert.equal(slot.frontierFaunaStrike().actor.health, health);
      if (health) assert.equal(gathering.encounterYieldAvailable(), false);
    }
    const downed = fauna.nativeFaunaActors(WALLRUNNER_SPECIES)[0];
    assert.equal(downed.state, 'downed');
    const witness = fauna.observeNativeFaunaYield(...sight(downed));
    assert.deepEqual([witness.actorId, witness.origin, witness.point, witness.healthBefore],
      [downed.id, originalPerch, downed.position, 4]);
    assert.equal(gathering.encounterYieldAvailable(), true);

    suspended = true;
    assert.equal(gathering.encounterYieldAvailable(), false);
    assert.equal((await gathering.collectEncounterYield()).ok, false);
    suspended = false;
    const saving = slot.save();
    assert.ok(slot.inputBlocked);
    assert.equal(fauna.observeNativeFaunaYield(...sight(downed)), null);
    assert.equal(fauna.attack(...sight(downed)), null);
    assert.equal((await gathering.collectEncounterYield()).ok, false);
    await saving;
    suspendAtSettlement = true;
    assert.equal((await gathering.collectEncounterYield()).ok, false);
    assert.equal(slot.session.canonicalRevision(ledger), 0);
    suspendAtSettlement = false;

    assert.equal((await gathering.collectEncounterYield()).ok, true, 'The ready original encounter must survive its own write lock');
    assert.ok(settlementReads >= 2);
    assert.equal((await gathering.collectEncounterYield()).ok, false);
    const bytes = rawLedger(1), [receipt] = JSON.parse(bytes).receipts;
    assert.equal(receipt.request.source, source);
    assert.equal(receipt.claim, 'wallrunner-pad-scale:' + downed.id);
    assert.deepEqual(JSON.parse(receipt.request.evidence), {...witness, sourceVersion: slot.world.base.upperSourceProfile.sourceVersion});
    assert.deepEqual(JSON.parse(receipt.outcome), {kind: 'harvest-collected', creature: downed.id, itemId, quantity: 1});
    assert.equal(slot.session.canonicalRevision(ledger), 1);
    assert.equal(slot.session.canonicalRevision(frontierFaunaCombatLedger), 6);
    assert.deepEqual(slot.session.actorState(1).inventory.get(itemId), {count: 1});
    assert.equal(slot.world.base.edits.size, 0);
    assert.deepEqual(slot.world.pack2Snapshot().cells, []);

    await slot.save();
    dispose();
    slot = await openStockDuplicativeWorld(open);
    await mount();
    fauna.advance(.03);
    const restored=fauna.nativeFaunaActors(WALLRUNNER_SPECIES)[0];
    assert.deepEqual([restored?.id,restored?.state,restored?.position], [downed.id,'downed',downed.position]);
    assert.equal(slot.session.canonicalRevision(frontierFaunaCombatLedger), 6);
    assert.equal(rawLedger(1), bytes);
    assert.equal(gathering.adventureEvidence().revision, 1);
    assert.deepEqual(slot.session.actorState(1).inventory.get(itemId), {count: 1});
    assert.equal(gathering.encounterYieldAvailable(), false);
    assert.deepEqual(slots.get(olderKey), olderSave);
    t.diagnostic(JSON.stringify({seed, generator, witness, receipt: receipt.claim, settlementReads, exactCold: true}));
  } finally { dispose(); }
});
