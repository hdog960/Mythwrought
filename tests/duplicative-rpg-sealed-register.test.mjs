import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {openFrontierAchievementOwner} from '../src/age-of-integration/frontier-achievement-owner.mjs';
import {frontierAchievementLedger} from '../src/duplicative-rpg/receipts.mjs';
import {GAMEPLAY_DB, GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {openNeedlewalkRegister} from '../src/age-of-integration/needlewalk-register.mjs';
import {openNeedleSettles, openReadingNeedle, openSealedRegister, readingNeedleQuest, sealedRegisterQuest, settlesNeedleQuest}
  from '../src/age-of-integration/windcut-survey-adventure.mjs';
import {openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {duplicativeLifePorts} from '../src/duplicative-rpg/stock-world-slots.mjs';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {frontierNativeMaterial} from '../src/veilreach-expansion/frontier-material-sources.mjs';
import {openGleamstepHarvest, observeFrontierHarvest} from '../src/veilreach-expansion/gleamstep-harvest.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {collides} from '../src/voxel.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';

test('Original Needlewalk finale binds the actual Register and chamber to the Relay return', async () => {
  const inputs = new URL('../docs/developer-checkpoints/evidence/2026-12-12/', import.meta.url);
  const [ordinary, native] = await Promise.all(['v737-needlewatch-full-installed.json', 'v734-native-needlewatch-ending.json']
    .map(async file => JSON.parse(await readFile(new URL(file, inputs), 'utf8'))));
  const {seed, generator, readingNeedle, sealedRegister: original, needleSettles: ending} = ordinary;
  const [starter, plants, flint, spar] = await Promise.all([
    'v664-bound-wedge-quartz-native-course.json', 'v676-botanical-crew-rush-witnesses.json',
    'v668-native-slate-plate-ingredients.json', 'v716-native-needlewalk-spar.json',
  ].map(async file => JSON.parse(await readFile(new URL(file, inputs), 'utf8'))));
  assert.equal(spar.generator, generator);
  for (const source of [starter, plants, flint, spar]) assert.equal(source.seed, seed);
  assert.ok(ordinary.pass && ordinary.offline && ordinary.returnMark.exactCold && readingNeedle.exactCold &&
    original.exactCold && ending.exactCold && native.exactCold);
  assert.deepEqual([native.seed, native.generator], [seed, generator]);
  assert.deepEqual(native.registerReceipts.at(-2).claim, original.inspection.claim);
  assert.deepEqual(native.registerReceipts.at(-1).claim, original.door.claim);
  const {request, revision, claim} = readingNeedle.originalReader;
  const harvest = {revision, events: [{kind: 'artifice-crafted', sourceRef: request.source, revision, claim}]};
  const bearing = ending.bearingSource;
  const routeUrl = new URL('../docs/developer-checkpoints/evidence/2026-12-14/duplicative-rpg-v93-original-bearing-relay-route.json', import.meta.url);
  const journey = JSON.parse(await readFile(routeUrl, 'utf8'));
  assert.deepEqual([journey.seed, journey.generator], [seed, generator]);
  assert.deepEqual(journey.originalCraftStance, JSON.parse(bearing.request.evidence).pose);

  let interruptAward = false;
  const {indexedDB, databases} = nativeJournalDatabases({abortPut(name, store, _key, value) {
    if (!interruptAward || name !== 'mythwrought-duplicative-rpg-checkpoints-v1' || store !== 'heads' ||
        value.current.runtime.pending !== null || value.previous.runtime.pending?.ledger !== frontierAchievementLedger)
      return false;
    interruptAward = false;
    return true;
  }});
  const legacyKey = worldSlotKey(179), legacy = JSON.stringify({schema: 1, seed: 179, edits: [[42, 64, -42, 3]]});
  const rows = new Map([[legacyKey, legacy]]);
  const localStorage = {get length() {return rows.size;}, key: index => [...rows.keys()][index] ?? null,
    getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, value), removeItem: key => rows.delete(key)};
  const stock = {indexedDB, seed, openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)))};
  const originalKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  const scope = 'adventure:needlewatch-register';
  const progress = id => slot.session.actorState(id)?.quests?.get(sealedRegisterQuest.id) ?? null;
  const readLedger = generation => databases.get('mythwrought-duplicative-rpg-life-v1:' + seed + ':1:' + GAMEPLAY_DB)
    .get(GAMEPLAY_STORE).get(JSON.stringify(JSON.stringify(['world:' + seed, generator, generation])));
  let slot, register, reading, sealed, settles, achievements, gathering, aim, hideChamberDuringSettlement = false, settledChamberReads = 0;
  const priorFrame = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
  Object.defineProperty(globalThis, 'requestAnimationFrame', {configurable: true, value: callback => setImmediate(callback)});
  function closeOwners() {
    achievements?.dispose(); settles?.dispose(); sealed?.dispose(); reading?.dispose(); register?.dispose(); gathering?.dispose();
    achievements = settles = sealed = reading = register = gathering = null;
  }
  const close = () => {closeOwners(); slot?.close();};
  const resident = (x, _y, z) => slot.session.view().hasColumn(x, z);
  const readPlayer = () => {
    const {x, y: feet, z} = slot.session.player.pose;
    return {x, feet, z, onGround: !collides(slot.world, x, feet, z) && collides(slot.world, x, feet - .025, z)};
  };
  const ports = () => ({world: slot.world, temporalCapture: slot, readPlayer, resident, isCurrent: () => true,
    indexedDB: duplicativeLifePorts(localStorage, indexedDB, seed, slot.session.player.id).indexedDB});
  const openRegister = () => openNeedlewalkRegister({...ports(), resident: ([x, y, z]) => resident(x, y, z),
    readPlayer: () => slot.inputBlocked ? null : readPlayer(),
    readSettlingPlayer(request) {
      if (request.source === 'frontier-site-visited') {
        assert.ok(slot.authorizesOwnerRead('gi2:' + scope, request));
        assert.equal(request.attemptId, 'false-sounding');
        assert.equal(slot.authorizesOwnerRead('gi2:' + scope, {...request, evidence: '{}'}), false);
        if (hideChamberDuringSettlement) return null;
        settledChamberReads++;
      }
      return readPlayer();
    },
  });
  const openReading = () => openReadingNeedle(ports(), () => slot.session.player.id === 1, () => harvest);
  const openSealed = () => openSealedRegister(ports(), () => reading?.status() === 'completed',
    () => register.adventureEvidence(), request => register.observeConcealed(request));
  const openSettles = () => openNeedleSettles(ports(), () => sealed?.status() === 'completed',
    () => register.adventureEvidence(), () => gathering.adventureEvidence());
  const endingProgress = id => slot.session.actorState(id)?.quests?.get(settlesNeedleQuest.id) ?? null;
  const earned = id => slot.session.actorState(id)?.achievements;
  const awardId = 'veilreach:achievement:a-steady-reading';
  const awardScope = 'adventure:frontier-achievements';
  const openAchievements = () => openFrontierAchievementOwner({...ports(), readQuestSettlement(id) {
    return id === settlesNeedleQuest.id ? settles?.settlementEvidence() : null;
  }});
  const arrive = ({x, feet: y, z, yaw = 0}) => {
    slot.session.arrive(slot.session.clock + 10000, 'overworld', {x, y, z, yaw, pitch: 0});
    assert.ok(readPlayer().onGround);
  };
  function approachColumn(x, feet, z) {
    const base = slot.world.base;
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      for (const dy of [0, 1, -1, 2, -2, 3, -3]) {
        const stance = {x: x + dx + .5, feet: Math.round(feet) + dy + .001, z: z + dz + .5};
        if (collides(base, stance.x, stance.feet, stance.z) || !collides(base, stance.x, stance.feet - .025, stance.z)) continue;
        arrive(stance);
        if (resident(x, feet, z)) return;
      }
    }
    assert.fail('A grounded original material column could not be reached: ' + [x, feet, z]);
  }
  let readTarget;
  async function mountGathering() {
    const readRevision = createMobSourceRevision(slot.world);
    const readEquipped = () => slot.session.actorState(slot.session.player.id).equipment.get('frontier-tool')?.itemId ?? null;
    readTarget = () => {
      if (!aim) return null;
      const player = readPlayer(), eye = [player.x, player.feet + 1.55, player.z];
      const line = aim.map((value, axis) => value - eye[axis]);
      return observeFrontierHarvest({world: slot.world, player, eye,
        direction: line.map(value => value / Math.hypot(...line)), residentAt: resident,
        creative: false, revision: readRevision(), tool: readEquipped()});
    };
    gathering = await openGleamstepHarvest({...ports(), readTarget, readRevision, readEquipped,
      readTime: () => Math.floor(slot.session.worldTime / 1000),
      projectHarvest: changes => changes.every(([x, y, z, id]) => slot.world.get(x, y, z) === id || slot.world.set(x, y, z, id)),
      readCraftPose() {
        const {x, feet, z, onGround} = readPlayer();
        return onGround ? [x, feet, z] : null;
      },
    });
  }
  async function gather(witness) {
    const [x, feet, z] = witness.stance ?? [witness.body.x, witness.body.feet, witness.body.z];
    const stance = {x, feet: Math.round(feet) + .001, z};
    arrive(stance);
    aim = witness.aim;
    for (let sample = 1; sample <= 20; sample++) {
      const cx = Math.floor(x + (aim[0] - x) * sample / 20), cz = Math.floor(z + (aim[2] - z) * sample / 20);
      if (!resident(cx, feet, cz)) approachColumn(cx, feet, cz);
    }
    for (const [cx, , cz] of frontierNativeMaterial(slot.world, witness.cell)?.witness ?? []) {
      if (!resident(cx, feet, cz)) approachColumn(cx, feet, cz);
    }
    arrive(stance);
    assert.deepEqual(readTarget()?.cell, witness.cell);
    const start = Math.floor(slot.session.clock / 1000);
    assert.ok(gathering.start(start));
    for (let elapsed = 100; elapsed <= 30000; elapsed += 100) {
      slot.session.advanceTo((start + elapsed) * 1000);
      const result = await gathering.advance(start + elapsed);
      if (!result) continue;
      assert.ok(result.ok, JSON.stringify(result));
      assert.equal(slot.world.get(...witness.cell), 0);
      return;
    }
    assert.fail('Original material work did not complete');
  }
  function walkCourse(points) {
    let ticks = 0;
    for (const [x, feet, z] of points) {
      let reached = false;
      for (let frame = 0; frame < 250; frame++) {
        const current = slot.session.player.pose, dx = x + .5 - current.x, dz = z + .5 - current.z;
        const distance = Math.hypot(dx, dz);
        if (slot.movementState().onGround && Math.abs(current.y - feet) < .035 && distance < .14) {
          reached = true;
          break;
        }
        assert.ok(slot.step({forward: distance > .085 ? 1 : 0, yaw: Math.atan2(dx, dz)}));
        ticks++;
      }
      assert.ok(reached, JSON.stringify({point: [x, feet, z], pose: slot.session.player.pose}));
    }
    return ticks;
  }
  try {
    slot = await openStockDuplicativeWorld({...stock, create: true});
    register = await openRegister();
    assert.ok(register);
    assert.equal(await openSealed(), null);
    // Inherit the authentic v737 completed Return Mark and earlier Wind Reader
    // evidence. This lifetime earns the Reading and Sealed Register outcomes.
    reading = await openReading();
    assert.equal(await reading.accept(), true);
    assert.equal(await reading.advance(), true);
    arrive(readingNeedle.vestibule);
    assert.equal(await reading.advance(), true);
    assert.equal(await reading.complete(), true);
    assert.deepEqual(JSON.parse(readLedger('adventure:needlewatch-reading')).receipts, readingNeedle.receipts);
    sealed = await openSealed();
    assert.equal(await sealed.accept(), true);
    assert.equal(await sealed.advance(), false);
    for (const [index, originalRegister] of native.registerReceipts.entries()) {
      const [x, feet, z] = JSON.parse(originalRegister.request.evidence).body;
      arrive({x, feet, z});
      assert.deepEqual(await register.use(), JSON.parse(originalRegister.outcome));
      if (index === native.registerReceipts.length - 3) assert.equal(await sealed.advance(), false);
      if (originalRegister.claim === original.inspection.claim) assert.equal(await sealed.advance(), true);
    }
    const panelBytes = readLedger(original.door.request.sourceRevision);
    assert.deepEqual(JSON.parse(panelBytes).receipts, native.registerReceipts);
    assert.equal(await sealed.advance(), false);
    assert.equal(await sealed.complete(), false);
    arrive(original.chamber);
    assert.deepEqual(register.observeConcealed(), {id: 'false-sounding', point: [211, 140, 284]});
    const saving = slot.save();
    assert.ok(slot.inputBlocked);
    assert.equal(register.observeConcealed(), null);
    assert.equal(await sealed.advance(), false);
    await saving;
    hideChamberDuringSettlement = true;
    assert.equal(await sealed.advance(), false);
    assert.equal(slot.session.canonicalRevision('gi2:' + scope), 2);
    hideChamberDuringSettlement = false;
    assert.equal(await sealed.advance(), true, 'The Journal must reobserve its original concealed chamber during its own write lock');
    assert.equal(settledChamberReads, 1);
    assert.equal(await sealed.complete(), true);
    const sealedBytes = readLedger(scope);
    assert.deepEqual(JSON.parse(sealedBytes).receipts, original.receipts);
    const journal = sealed.readJournal('completed');
    assert.deepEqual(journal.rows.map(({title, status}) => [title, status]), [[sealedRegisterQuest.name, 'completed']]);
    const completed = {status: 'completed', stage: 1, completionClaim: sealedRegisterQuest.id + ':complete'};
    assert.deepEqual(progress(1), completed);

    await mountGathering();
    settles = await openSettles();
    assert.equal(await settles.accept(), true);
    assert.equal(await settles.advance(), false);
    const loot = await register.use();
    assert.deepEqual(loot, {kind: 'dungeon-reward-taken', room: 'false-sounding',
      awards: [{itemId: 'veilreach:artifact:surveyors-spirit-level', quantity: 1}]});
    assert.equal(await settles.advance(), false);
    assert.deepEqual(await register.use({inspectLevel: true}), JSON.parse(ending.levelSource.outcome));
    const registerBytes = readLedger(original.door.request.sourceRevision);
    assert.deepEqual(JSON.parse(registerBytes).receipts.slice(0, -2), native.registerReceipts);
    assert.deepEqual(JSON.parse(registerBytes).receipts.at(-1), ending.levelSource);
    assert.equal(await settles.advance(), true);
    assert.equal(await settles.advance(), false);
    for (const witness of [starter.twig, ...starter.shards, starter.fiber, plants.wedgeFiber]) await gather(witness);
    assert.equal(await gathering.craft('artifice:recipe:bound-wedge'), true);
    await slot.recordFrontierTool('artifice:tool:bound-wedge');
    await gather(spar.found);
    await gather(flint.knapping);
    assert.equal(await gathering.craft('artifice:recipe:stone-grit'), true);
    const [bearingX, bearingFeet, bearingZ] = journey.originalCraftStance;
    arrive({x: bearingX, feet: bearingFeet, z: bearingZ});
    assert.equal(await gathering.craft(bearing.request.source), true);
    const artificeBytes = readLedger('frontier-survival-v1');
    const artifice = JSON.parse(artificeBytes).receipts;
    const actualBearing = artifice.at(-1);
    assert.deepEqual(artifice.map(receipt => receipt.request.source), native.harvestReceipts.map(receipt => receipt.request.source));
    assert.deepEqual(artifice.flatMap(receipt => JSON.parse(receipt.outcome).cell ?? []),
      native.harvestReceipts.flatMap(receipt => JSON.parse(receipt.outcome).cell ?? []));
    assert.deepEqual(JSON.parse(actualBearing.outcome), {...JSON.parse(bearing.outcome), inventoryRevision: actualBearing.revision});
    assert.deepEqual(slot.session.actorState(1).inventory.get('artifice:material:frontier-spirit-level-bearing'), {count: 1});
    assert.equal(await settles.advance(), true);
    assert.equal(await settles.advance(), false);
    assert.equal(await settles.complete(), false);
    assert.deepEqual(slot.world.base.celestialFrontierNeedlewatchRelay.sightingLine, journey.originalRelaySighting);
    const toRelay = walkCourse(journey.route.slice(1));
    assert.equal(await settles.advance(), true);
    assert.equal(await settles.complete(), true);
    const endingScope = 'adventure:needlewatch-level', endingBytes = readLedger(endingScope);
    const joinedBearing = JSON.stringify({id: bearing.request.source, claim: actualBearing.claim, revision: actualBearing.revision});
    const endingExpected = structuredClone(ending.receipts);
    endingExpected[2].request.evidence = joinedBearing;
    endingExpected[2].outcome = joinedBearing;
    assert.deepEqual(JSON.parse(endingBytes).receipts, endingExpected);
    const endingJournal = settles.readJournal('completed');
    assert.deepEqual(endingJournal.rows.map(({title, status}) => [title, status]), [[settlesNeedleQuest.name, 'completed']]);
    const endingCompleted = {status: 'completed', stage: 2, completionClaim: settlesNeedleQuest.id + ':complete'};
    assert.deepEqual(endingProgress(1), endingCompleted);
    const fromRelay = walkCourse(journey.route.toReversed().slice(1));
    console.log(JSON.stringify({seed,generator,routePoints:journey.route.length,toRelay,fromRelay,actualMovement:true}));
    const finish = slot.session.clock;
    close();
    slot = await openStockDuplicativeWorld(stock);
    register = await openRegister();
    reading = await openReading();
    sealed = await openSealed();
    await mountGathering();
    assert.equal(sealed.status(), 'completed');
    assert.deepEqual(sealed.readJournal('completed'), journal);
    settles = await openSettles();
    assert.equal(settles.status(), 'completed');
    assert.deepEqual(settles.readJournal('completed'), endingJournal);
    assert.equal(readLedger(endingScope), endingBytes);
    assert.equal(readLedger('frontier-survival-v1'), artificeBytes);
    assert.deepEqual(register.read().openDoors, ['concealed-stone']);
    assert.equal(readLedger(scope), sealedBytes);
    assert.equal(readLedger(original.door.request.sourceRevision), registerBytes);
    const awardTime = finish + 5000;
    slot.session.advanceTo(awardTime);
    achievements = await openAchievements();
    assert.deepEqual(achievements.read(), []);
    interruptAward = true;
    await assert.rejects(achievements.advance(), /Checkpoint transaction aborted/);
    assert.equal(interruptAward, false);
    assert.equal(slot.paused, true);
    const awardBytes = readLedger(awardScope);
    close();
    slot = await openStockDuplicativeWorld(stock);
    assert.equal(earned(1), undefined);
    assert.equal(slot.paused, true);
    register = await openRegister();
    reading = await openReading();
    sealed = await openSealed();
    await mountGathering();
    settles = await openSettles();
    assert.equal(settles.settlementEvidence().revision, 5);
    achievements = await openAchievements();
    assert.equal(slot.paused, false);
    assert.equal(achievements.advance(), null);
    assert.deepEqual(achievements.read().map(({id}) => id), [awardId]);
    assert.deepEqual(earned(1), new Set([awardId]));
    assert.equal(slot.session.canonicalRevision(frontierAchievementLedger), 1);
    assert.equal(readLedger(awardScope), awardBytes);
    const [awarded] = JSON.parse(awardBytes).receipts;
    assert.equal(awarded.claim, awardId);
    assert.equal(awarded.request.sourceRevision, endingScope + ':5');
    assert.deepEqual(JSON.parse(awarded.outcome), {questId: settlesNeedleQuest.id, sourceGeneration: endingScope,
      revision: 5, claim: settlesNeedleQuest.id + ':complete', requirements: [endingScope + ':5']});
    await slot.save();
    close();
    slot = await openStockDuplicativeWorld(stock);
    assert.deepEqual(earned(1), new Set([awardId]));
    assert.equal(readLedger(awardScope), awardBytes);
    slot.session.advanceTo(finish + 10000);
    await slot.endLife('fall');
    while (!slot.session.advanceTo(finish, {eventBudget: 1024}).reached) {}
    assert.equal(earned(1), undefined);
    while (!slot.session.advanceTo(awardTime, {eventBudget: 1024}).reached) {}
    assert.deepEqual(earned(1), new Set([awardId]));
    assert.equal(earned(2), undefined);
    assert.equal(slot.session.canonicalRevision(frontierAchievementLedger), 0);
    achievements = await openAchievements();
    assert.deepEqual(achievements.read(), []);
    assert.equal(achievements.advance(), null);
    assert.equal(slot.session.player.id, 2);
    assert.deepEqual(progress(1), completed);
    assert.equal(progress(2), null);
    assert.deepEqual(endingProgress(1), endingCompleted);
    assert.equal(endingProgress(2), null);
    assert.equal(slot.session.actorState(2)?.quests?.has(readingNeedleQuest.id), undefined);
    await slot.save();
    close();
    slot = await openStockDuplicativeWorld(stock);
    assert.deepEqual(progress(1), completed);
    assert.equal(progress(2), null);
    assert.deepEqual(endingProgress(1), endingCompleted);
    assert.equal(endingProgress(2), null);
    assert.deepEqual(slot.session.actorState(1).inventory.get('artifice:material:frontier-spirit-level-bearing'), {count: 1});
    assert.equal(slot.session.actorState(2).inventory.has('artifice:material:frontier-spirit-level-bearing'), false);
    assert.deepEqual(earned(1), new Set([awardId]));
    assert.equal(earned(2), undefined);
    assert.equal(readLedger(awardScope), awardBytes);
    assert.equal(readLedger('frontier-survival-v1'), artificeBytes);
    assert.equal(readLedger(endingScope), endingBytes);
    assert.equal(readLedger(scope), sealedBytes);
    assert.equal(readLedger(original.door.request.sourceRevision), registerBytes);
    assert.deepEqual([...rows], [[legacyKey, legacy]]);
    const final = original.receipts.at(-1);
    assert.throws(() => slot.session.action(slot.session.clock, {domain: 'quest', operation: 'quest-progress',
      outcome: {questId: sealedRegisterQuest.id, progress: completed}, provenance: {ledger: 'gi2:adventure:needlewatch-level',
        revision: 1, actor: final.request.actorId, source: final.request.source, sourceRevision: final.request.sourceRevision,
        attempt: final.request.attemptId, claim: final.claim}}), /did not acknowledge quest-progress/);
  } finally {
    close();
    if (priorFrame) Object.defineProperty(globalThis, 'requestAnimationFrame', priorFrame);
    else delete globalThis.requestAnimationFrame;
    if (originalKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', originalKeyRange);
    else delete globalThis.IDBKeyRange;
  }
});
