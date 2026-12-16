import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {GAMEPLAY_DB, GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {openNeedlewalkRegister} from '../src/age-of-integration/needlewalk-register.mjs';
import {mountNeedlewalkVaultTrap} from '../src/age-of-integration/needlewalk-vault-traps.mjs';
import {createNeedlewatchLiveEncounter} from '../src/age-of-integration/needlewatch-live-encounter.mjs';
import {openCheckpointStore} from '../src/duplicative-rpg/checkpoint-store.mjs';
import {LifetimeRecording} from '../src/duplicative-rpg/recording.mjs';
import {openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {duplicativeLifePorts} from '../src/duplicative-rpg/stock-world-slots.mjs';
import {needlewalkRegisterLedger, needlewatchWardenVictory} from '../src/duplicative-rpg/needlewalk-register-projection.mjs';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {createLiveMobSession} from '../src/mobs/live-game.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {collides} from '../src/voxel.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';

test('original v93 Register, spike floor and Warden use the live owners and persist their earned results', async () => {
  const source = new URL('../docs/developer-checkpoints/evidence/2026-12-12/v706-original-windfold-vault-stock.json', import.meta.url);
  const original = JSON.parse(await readFile(source, 'utf8'));
  const {seed, generator, trap: trapProof, warden: wardenProof} = original;
  const {receipts: expected} = JSON.parse(original.register.record);
  const laterSource = new URL('../docs/developer-checkpoints/evidence/2026-12-12/v734-native-needlewatch-ending.json', import.meta.url);
  const later = JSON.parse(await readFile(laterSource, 'utf8'));
  assert.ok(later.exactCold && later.seed === seed && later.generator === generator);
  const levelInspection = later.levelSource;
  assert.ok(original.pass && original.offline && original.register.exactColdReceipts && wardenProof.exactColdReceipt);
  assert.equal(expected.length, 10);
  const {indexedDB, databases} = nativeJournalDatabases();
  const rawStorage = new Map();
  const storage = {get length() {return rawStorage.size;}, key: index => [...rawStorage.keys()][index] ?? null,
    getItem: key => rawStorage.get(key) ?? null, setItem: (key, value) => rawStorage.set(key, value),
    removeItem: key => rawStorage.delete(key)};
  const profile = fourRegionProfile(seed, generator);
  const options = {indexedDB, seed, openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, profile))};
  const originalKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  let slot, register, trap, mobs, warden, mounted = true, uiBlocked = false, blockSettlement = false, settlementReads = 0;
  const hitRenders = [], damage = [];
  const viewport = () => slot.session.view();
  const resident = ([x, , z]) => viewport().hasColumn(Math.floor(x), Math.floor(z));
  const readPlayer = () => {
    const {x, y: feet, z} = slot.session.player.pose;
    return {x, feet, z, onGround: !collides(slot.world, x, feet, z) && collides(slot.world, x, feet - .025, z)};
  };
  const current = () => !slot.inputBlocked;
  function close() {
    mobs?.dispose();
    register?.dispose();
    mobs = register = null;
    slot?.close();
  }
  async function mount() {
    const {world} = slot;
    const ports = duplicativeLifePorts(storage, indexedDB, seed, slot.session.player.id);
    const notify = text => hitRenders.push(text);
    trap = mountNeedlewalkVaultTrap({world, readPlayer, isCurrent: current, resident, notify});
    const registerPlayer = () => mounted && !uiBlocked ? readPlayer() : null;
    register = await openNeedlewalkRegister({world, indexedDB: ports.indexedDB, temporalCapture: slot, resident,
      readPlayer: () => slot.inputBlocked ? null : registerPlayer(),
      readSettlingPlayer(request) {
        assert.ok(slot.authorizesOwnerRead(needlewalkRegisterLedger, request));
        assert.equal(slot.authorizesOwnerRead(needlewalkRegisterLedger, {...request, attemptId: 'other-station'}), false);
        assert.equal(slot.authorizesOwnerRead(needlewalkRegisterLedger, {...request, sourceRevision: 'old-layout'}), false);
        assert.equal(slot.authorizesOwnerRead('gi2:other-owner', request), false);
        if (blockSettlement) return null;
        settlementReads++;
        return registerPlayer();
      },
      isCurrent: () => mounted && slot.world === world, readWardenDefeat: () => warden?.downed()});
    const sourceRevision = createMobSourceRevision(world);
    warden = createNeedlewatchLiveEncounter({world, readPlayer, resident, readRevision: sourceRevision,
      notify, readRegister: () => register.read(), readEngine: () => mobs?.engine});
    mobs = createLiveMobSession({world, seed, storage: ports.storage, resident: () => true, physicalSections: true,
      biomeAt: () => 'mountain', caveAt: () => ({underground: false}), skyAt: () => ({light: 1, dayPhase: 'day'}),
      playerAt: () => {const {x, feet, z} = readPlayer(); return [x, feet, z];},
      playerGrounded: () => readPlayer().onGround, consumeDungeonTrap: apply => trap.consumeDamage(apply),
      allowWrites: current, initialHealth: slot.health, frontierEncounter: warden, sourceRevision, persistEncounterActors: false,
      onPlayerDamage: event => damage.push({event, saved: slot.recordDamage(event)})});
  }
  const place = ([x, y, z], yaw = 0) => {
    slot.session.arrive(slot.session.clock + 10000, 'overworld', {x, y, z, yaw, pitch: 0});
    assert.ok(readPlayer().onGround, 'Original v93 stance must be grounded');
  };
  const registerAt = request => place(JSON.parse(request.evidence).body);
  async function use(receipt) {
    registerAt(receipt.request);
    assert.equal(register.interaction()?.source, receipt.request.source);
    assert.deepEqual(await register.use(), JSON.parse(receipt.outcome), 'The original control must settle during its own write lock');
  }
  function advanceTrap(frames) {
    for (let index = 0; index < frames; index++) {
      trap.step();
      mobs.advance(.016);
      if (damage.length) return;
    }
  }
  const firstLifeDb = 'mythwrought-duplicative-rpg-life-v1:' + seed + ':1:' + GAMEPLAY_DB;
  const readRegister = () => databases.get(firstLifeDb).get(GAMEPLAY_STORE)
    .get(JSON.stringify(JSON.stringify(['world:' + seed, generator, expected[0].request.sourceRevision])));
  try {
    slot = await openStockDuplicativeWorld({...options, create: true});
    await mount();
    assert.equal(await register.use(), null);
    registerAt(expected[0].request);
    for (const protect of ['stale world', 'open menu']) {
      mounted = protect !== 'stale world';
      uiBlocked = protect === 'open menu';
      assert.equal(register.interaction(), null);
      assert.equal(await register.use(), null);
    }
    mounted = true;
    uiBlocked = false;
    const saving = slot.save();
    assert.ok(slot.inputBlocked);
    assert.equal(await register.use(), null);
    await saving;
    blockSettlement = true;
    assert.equal(await register.use(), null);
    assert.equal(slot.session.canonicalRevision(needlewalkRegisterLedger), 0);
    blockSettlement = false;
    await use(expected[0]);
    const {x, feet, z, yaw} = trapProof.bypass;
    place([x, feet, z], yaw);
    advanceTrap(70);
    assert.equal(damage.length, 0);
    assert.equal(slot.health, trapProof.before);
    const [plateX, plateY, plateZ] = slot.world.base.celestialFrontierNeedlewalkVault.trap.plate;
    place([plateX + .5, plateY, plateZ + .5]);
    advanceTrap(70);
    assert.equal(trap.status()?.id, trapProof.id);
    assert.equal(trap.status()?.cycle, trapProof.cycle);
    assert.equal(damage.length, 1);
    assert.equal(await damage[0].saved, false);
    assert.deepEqual(damage[0].event, {health: trapProof.damaged, amount: trapProof.before - trapProof.damaged, down: false});
    assert.equal(slot.health, trapProof.damaged);
    assert.ok(hitRenders.includes('The spike floor hit you'));
    for (let frame = 0; frame < 12; frame++) {trap.step(); mobs.advance(.016);}
    assert.equal(damage.length, 1);
    place([x, feet, z], yaw);
    for (const row of expected.slice(1, -1)) await use(row);

    const reward = expected.at(-1);
    const dodge = wardenProof.dodging, [wardenX, wardenY, wardenZ] = wardenProof.lunge.position;
    // Stage visits on the original grounded shelf so the real temporal view
    // contains the authored pulse ring before the timing checks begin.
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) place([wardenX + dx, wardenY, wardenZ + dz]);
    const wardenStatus = () => warden.status();
    function until(condition) {
      for (let frame = 0; frame < 150; frame++) {
        if (condition()) return;
        mobs.advance(1 / 30);
      }
      assert.fail('Original Warden phase was not reached: ' + JSON.stringify(wardenStatus()));
    }
    place([wardenX - 2, wardenY, wardenZ]);
    until(() => wardenStatus()?.ability === 'guarded-lunge' && wardenStatus()?.mode === 'warning');
    assert.equal(warden.actorId, wardenProof.actorId);
    assert.equal(mobs.engine.get(warden.actorId)?.id, wardenProof.actorId);
    assert.equal(wardenStatus().cells, wardenProof.lunge.status.cells);
    until(() => damage.length === 2);
    assert.equal(await damage[1].saved, false);
    const lungeDamage = wardenProof.before - wardenProof.struck;
    const afterLunge = trapProof.damaged - lungeDamage;
    assert.deepEqual(damage[1].event, {health: afterLunge, amount: lungeDamage, down: false});
    assert.equal(wardenStatus().lastStrike.hit, true);
    place([dodge.x, dodge.feet, dodge.z], dodge.yaw);
    until(() => wardenStatus()?.ability === 'ward-pulse' && wardenStatus()?.mode === 'warning');
    assert.equal(wardenStatus().cells, wardenProof.pulse.status.cells);
    until(() => wardenStatus()?.lastStrike?.ability === 'ward-pulse');
    assert.equal(wardenStatus().lastStrike.hit, false);
    assert.equal(damage.length, 2);
    assert.equal(slot.health, afterLunge);

    registerAt(reward.request);
    assert.equal(warden.downed(), null);
    assert.equal(await register.use(), null, 'A living Warden must not record a victory');
    assert.deepEqual(slot.session.statistics().bossTimes, {});
    assert.equal(slot.session.statistics().fastestSuccessful, null);
    function defeatWarden() {
      const hitHealth = wardenProof.hits.map(() => {
        const body = readPlayer(), enemy = mobs.engine.get(warden.actorId);
        const eye = [body.x, body.feet + 1.55, body.z];
        const center = [enemy.position[0], enemy.position[1] + enemy.species.body.height / 2, enemy.position[2]];
        const line = center.map((value, axis) => value - eye[axis]);
        const facing = line.map(value => value / Math.hypot(...line));
        assert.equal(mobs.aimedMob(eye, facing)?.id, warden.actorId);
        return mobs.attack(eye, facing).health;
      });
      assert.deepEqual(hitHealth, wardenProof.hits);
    }
    defeatWarden();
    assert.equal(warden.downed()?.id, wardenProof.actorId);
    assert.deepEqual(slot.session.statistics().bossTimes, {});
    const victoryTime = slot.session.clock;
    const victoryTimes = {'frontier-needlewatch-warden': victoryTime};
    assert.deepEqual(await register.use(), JSON.parse(reward.outcome));
    assert.equal(warden.downed(), null);
    assert.deepEqual(slot.session.statistics().bossTimes, victoryTimes);
    assert.equal(slot.session.statistics().fastestSuccessful, victoryTime);
    assert.equal(slot.session.canonicalRevision(needlewalkRegisterLedger), expected.length);
    assert.deepEqual(JSON.parse(readRegister()).receipts, expected);
    registerAt(levelInspection.request);
    assert.ok(register.canInspectLevel());
    assert.deepEqual(await register.use({inspectLevel: true}), JSON.parse(levelInspection.outcome));
    const inspection = {...levelInspection, revision: expected.length + 1,
      request: {...levelInspection.request, expectedRevision: expected.length}};
    const bytes = readRegister();
    assert.deepEqual(JSON.parse(bytes).receipts, [...expected, inspection]);
    const spirit = 'veilreach:artifact:surveyors-spirit-level';
    for (const item of [spirit, wardenProof.itemId]) assert.deepEqual(slot.session.actorState(1).inventory.get(item), {count: 1});
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1', {existingOnly: true});
    try {
      const saved = await store.load(String(seed));
      const cursor = new LifetimeRecording(saved.state.active, false).cursor(), outcomes = [];
      let victory;
      for (let row; (row = cursor.read());) {
        if (row.receipt?.operation === 'stock-health') outcomes.push(row.receipt.outcome);
        if (row.receipt?.outcome?.kind === 'needlewatch-warden-defeated') {
          assert.equal(row.at, victoryTime);
          assert.equal(victory, undefined);
          victory = row.receipt;
        }
      }
      assert.deepEqual(victory?.outcome, JSON.parse(reward.outcome));
      const vault = slot.world.base.celestialFrontierNeedlewalkVault;
      assert.deepEqual([victory.domain, victory.boss, victory.success], ['explore', undefined, undefined]);
      assert.deepEqual(needlewatchWardenVictory(victory, vault, seed), {boss: 'frontier-needlewatch-warden', success: true});
      assert.equal(needlewatchWardenVictory(victory, vault, seed + 1), undefined);
      assert.equal(needlewatchWardenVictory({...victory, provenance: {...victory.provenance, claim: 'another-warden'}},
        vault, seed), undefined);
      assert.equal(needlewatchWardenVictory({...victory, inventory: [[wardenProof.itemId, {count: 2}]]}, vault, seed), undefined);
      assert.deepEqual(outcomes, [
        {before: trapProof.before, after: trapProof.damaged, amount: trapProof.before - trapProof.damaged},
        {before: trapProof.damaged, after: afterLunge, amount: lungeDamage},
      ]);
    } finally {store.close();}
    close();
    slot = await openStockDuplicativeWorld(options);
    await mount();
    assert.equal(slot.health, afterLunge);
    assert.equal(mobs.status().health, afterLunge);
    assert.equal(readRegister(), bytes);
    assert.equal(register.level().id, spirit);
    assert.deepEqual(slot.session.actorState(1).inventory.get(wardenProof.itemId), {count: 1});
    assert.equal(mobs.engine.get(warden.actorId), undefined);
    assert.deepEqual(slot.session.statistics().bossTimes, victoryTimes);
    assert.equal(slot.session.statistics().fastestSuccessful, victoryTime);
    assert.equal(register.canInspectLevel(), false);
    assert.equal(await register.use(), null);

    const earnedAt = slot.session.clock;
    mobs.dispose();
    register.dispose();
    mobs = register = null;
    slot.session.advanceTo(earnedAt + 10000);
    await slot.endLife('fall');
    assert.equal(slot.session.player.id, 2);
    await mount();
    assert.equal(slot.health, 100);
    assert.equal(register.level(), null);
    while (!slot.session.advanceTo(earnedAt, {eventBudget: 1024}).reached) {}
    for (const item of [spirit, wardenProof.itemId]) {
      assert.deepEqual(slot.session.actorState(1).inventory.get(item), {count: 1});
      assert.equal(slot.session.actorState(2).inventory.has(item), false);
    }
    assert.equal(slot.health, 100);
    assert.equal(slot.session.canonicalRevision(needlewalkRegisterLedger), 0);
    assert.equal(register.level(), null);
    assert.equal(readRegister(), bytes);
    await slot.save();
    close();
    slot = await openStockDuplicativeWorld(options);
    await mount();
    assert.equal(slot.session.player.id, 2);
    assert.equal(slot.health, 100);
    assert.equal(mobs.status().health, 100);
    assert.deepEqual(slot.session.statistics().bossTimes, victoryTimes);
    assert.equal(slot.session.statistics().fastestSuccessful, victoryTime);
    assert.equal(register.level(), null);
    for (const item of [spirit, wardenProof.itemId]) {
      assert.deepEqual(slot.session.actorState(1).inventory.get(item), {count: 1});
      assert.equal(slot.session.actorState(2).inventory.has(item), false);
    }
    assert.equal(readRegister(), bytes);
    assert.ok(settlementReads >= expected.length);

    mobs.dispose();
    register.dispose();
    mobs = register = null;
    await slot.endLife('fall');
    assert.equal(slot.session.player.id, 3);
    await mount();
    await use(expected[0]);
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) place([wardenX + dx, wardenY, wardenZ + dz]);
    place([wardenX - 2, wardenY, wardenZ]);
    until(() => wardenStatus()?.ability === 'guarded-lunge' && wardenStatus()?.mode === 'warning');
    registerAt(reward.request);
    const fasterVictory = slot.session.clock;
    assert.ok(fasterVictory < victoryTime);
    assert.equal(slot.session.actorState(1).inventory?.has(wardenProof.itemId) ?? false, false);
    defeatWarden();
    assert.deepEqual(await register.use(), JSON.parse(reward.outcome));
    assert.equal(await register.use(), null, 'An accepted Vane cannot be claimed twice in a life');
    assert.deepEqual(slot.session.statistics().bossTimes, {'frontier-needlewatch-warden': fasterVictory});
    while (!slot.session.advanceTo(earnedAt, {eventBudget: 1024}).reached) {}
    const currentRecord = databases.get(firstLifeDb.replace(':1:', ':3:')).get(GAMEPLAY_STORE)
      .get(JSON.stringify(JSON.stringify(['world:' + seed, generator, expected[0].request.sourceRevision])));
    assert.deepEqual(JSON.parse(currentRecord).receipts.map(({outcome}) => JSON.parse(outcome).kind),
      ['needlewatch-inscription-read', 'needlewatch-warden-defeated']);
    for (const id of [1, 3]) assert.deepEqual(slot.session.actorState(id).inventory.get(wardenProof.itemId), {count: 1});
    assert.equal(slot.session.actorState(2), null, 'The completed second life reaches its recorded death');
    assert.equal(readRegister(), bytes);
    await slot.save();
    close();
    slot = await openStockDuplicativeWorld(options);
    await mount();
    assert.equal(slot.session.player.id, 3);
    assert.equal(slot.session.statistics().fastestSuccessful, fasterVictory);
    assert.deepEqual(slot.session.statistics().bossTimes, {'frontier-needlewatch-warden': fasterVictory});
    for (const id of [1, 3]) assert.deepEqual(slot.session.actorState(id).inventory.get(wardenProof.itemId), {count: 1});
    assert.equal(readRegister(), bytes);
  } finally {
    close();
    if (originalKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', originalKeyRange);
    else delete globalThis.IDBKeyRange;
  }
});
