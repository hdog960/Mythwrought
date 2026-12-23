import assert from 'node:assert/strict';
import test from 'node:test';
import { openStockDuplicativeWorld } from '../src/duplicative-rpg/stock-world.mjs';
import { duplicativeLifePorts } from '../src/duplicative-rpg/stock-world-slots.mjs';
import { frontierFaunaCombatLedger, openFrontierFaunaCombat, verifyFrontierFaunaStrike } from '../src/duplicative-rpg/frontier-fauna-combat.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { WALLRUNNER_SPECIES, wallrunnerEncounterPerch } from '../src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const seed = 27206;
const generator = 'mythwrought-world-ascension-v92-cloudwell-ring';
const storeName = 'mythwrought-duplicative-rpg-checkpoints-v1';

test('original Wallrunner strike journal recovers its exact pending receipt and isolates past lives', async t => {
  const previousKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  t.after(() => {
    if (previousKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', previousKeyRange);
    else delete globalThis.IDBKeyRange;
  });

  let abortFinalWrite = false;
  const {indexedDB} = nativeJournalDatabases({abortPut(name, table, _key, value) {
    if (abortFinalWrite && name === storeName && table === 'heads' && value.current.runtime?.pending === null) {
      abortFinalWrite = false;
      return true;
    }
    return false;
  }});
  const source = () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const options = {indexedDB, seed, openNative: source};
  const storage = {getItem: () => null, setItem() {}, removeItem() {}, get length() {return 0;}, key: () => null};
  let slot, combat;
  let guard = true, acknowledgedReads = 0;
  const simulatedWitness = () => {
    const actor = slot.frontierFaunaStrike()?.actor;
    const origin = wallrunnerEncounterPerch(slot.world);
    if (actor?.health === 0) return null;
    const checkpoint = actor ?? {id: 'mob-' + seed.toString(36) + '-1', species: WALLRUNNER_SPECIES, origin,
      position: origin, velocity: [0, 0, 0], yaw: 0, state: 'idle', health: 24,
      homeChunk: null, important: false, juvenile: false, randomState: 19};
    return {actor: checkpoint, revision: 1, defeatPoint: checkpoint.health === 4 ? checkpoint.position : null};
  };

  async function mount() {
    const world = slot.world;
    const ports = duplicativeLifePorts(storage, indexedDB, seed, slot.session.player.id);
    combat = await openFrontierFaunaCombat({indexedDB: ports.indexedDB, world, temporalCapture: slot,
      isCurrent: () => slot.world === world,
      readStrike(request) {
        if (request) {
          assert.ok(slot.authorizesOwnerRead(frontierFaunaCombatLedger, request));
          assert.equal(slot.authorizesOwnerRead(frontierFaunaCombatLedger, {...request, sourceRevision: '2'}), false);
          assert.equal(slot.authorizesOwnerRead('gi2:other-owner', request), false);
          acknowledgedReads++;
          if (!guard) return null;
        }
        return simulatedWitness();
      },
    });
    assert.ok(combat);
  }

  function close() {
    combat?.dispose();
    combat = null;
    slot?.close();
  }

  try {
    slot = await openStockDuplicativeWorld({...options, create: true});
    slot.session.advanceTo(10000);
    await mount();
    guard = false;
    assert.equal((await combat.strike()).ok, false);
    assert.equal(slot.session.canonicalRevision(frontierFaunaCombatLedger), 0);
    assert.equal(slot.frontierFaunaStrike(), null);
    assert.equal(slot.inputBlocked, false);
    guard = true;

    abortFinalWrite = true;
    await assert.rejects(combat.strike(), /Checkpoint transaction aborted/);
    assert.equal(slot.inputBlocked, true);
    assert.equal(slot.frontierFaunaStrike().actor.health, 20);
    assert.equal(slot.session.canonicalRevision(frontierFaunaCombatLedger), 1);
    const readsAtInterrupt = acknowledgedReads;
    close();

    slot = await openStockDuplicativeWorld(options);
    assert.equal(slot.inputBlocked, true);
    assert.equal(slot.frontierFaunaStrike(), null);
    await mount();
    assert.equal(acknowledgedReads, readsAtInterrupt, 'Recovery reads the settled receipt without repeating an attack');
    assert.equal(slot.inputBlocked, false);
    assert.equal(slot.session.canonicalRevision(frontierFaunaCombatLedger), 1);
    assert.equal(slot.frontierFaunaStrike().actor.health, 20);

    for (const health of [16, 12, 8, 4, 0]) {
      const result = await combat.strike();
      assert.equal(result.ok, true);
      assert.equal(result.outcome, slot.frontierFaunaStrike());
      assert.equal(result.outcome.actor.health, health);
    }
    const downed = slot.frontierFaunaStrike();
    assert.equal(downed.actor.state, 'downed');
    assert.equal(downed.removed, false);
    assert.deepEqual(downed.defeatPoint, downed.actor.position);
    assert.equal(verifyFrontierFaunaStrike(slot.world, {...downed, defeatPoint: [1, 2, 3]}), null);
    assert.equal((await combat.strike()).ok, false);
    assert.equal(slot.session.canonicalRevision(frontierFaunaCombatLedger), 6);

    close();
    slot = await openStockDuplicativeWorld(options);
    await mount();
    assert.deepEqual(slot.frontierFaunaStrike(), downed);
    assert.equal(slot.session.canonicalRevision(frontierFaunaCombatLedger), 6);

    slot.session.advanceTo(20000);
    await slot.endLife('combat');
    assert.equal(slot.frontierFaunaStrike(), null);
    assert.equal(slot.session.canonicalRevision(frontierFaunaCombatLedger), 0);
    combat.dispose();
    await mount();
    slot.session.advanceTo(10000);
    assert.deepEqual(slot.frontierFaunaStrike(1), downed);
    assert.equal(slot.frontierFaunaStrike(2), null);
    assert.equal((await combat.strike()).outcome.actor.health, 20);
    assert.equal(slot.session.canonicalRevision(frontierFaunaCombatLedger), 1);
    slot.session.advanceTo(20000);
    assert.equal(slot.frontierFaunaStrike(1), null, 'Completed historical display state does not stay resident');
    assert.equal(slot.frontierFaunaStrike(2).actor.health, 20, 'Past strike never touches the current opponent');
    assert.equal(slot.session.statistics().historicalLives, 1);
    t.diagnostic(JSON.stringify({seed, generator, acknowledgedReads, recoveredExactDefeat: true, currentFreshOpponent: true,
      independentHistoricalOutcome: true, simulatedLiveStrikeWitness: true}));
  } finally {
    close();
  }
});
