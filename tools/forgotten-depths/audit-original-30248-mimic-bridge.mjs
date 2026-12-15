import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { setImmediate as flushNativeTransactions } from 'node:timers/promises';
import { gunzipSync } from 'node:zlib';
import { openForgottenDepthsDiscovery } from '../../src/age-of-integration/forgotten-depths-discovery.mjs';
import { createForgottenDepthsLiveEncounter } from '../../src/age-of-integration/forgotten-depths-live-encounter.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { BLOCK, chunkCoord } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { createNativeDungeonDatabase } from './native-dungeon-database.mjs';

const args = process.argv.slice(2);
const combatOnly = args[0] === '--combat', linked = args[0] === '--linked';
const [output, ...extra] = combatOnly || linked ? args.slice(1) : args;
assert.ok(output && !output.startsWith('--') && !extra.length, 'Pass a fresh native report path with optional --combat or --linked');
const started = performance.now();
const basis = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const installedBytes = await readFile(new URL('original-underworld-30248-v56-v1237-stock-installed.json.gz', basis));
const approachBytes = await readFile(new URL('original-underworld-30248-v56-to-mimic-native.json', basis));
const sha = raw => createHash('sha256').update(raw).digest('hex');
const installedSha = '776b6baebccebaacce34d1c79e1cabfcd9032b548e03895c3ac498cab2defc0d';
const approachReceiptSha = '26b5fc22bf0168cd3bcdbd75a4faf296a82528e9556512da3e5c0d62d595375c';
assert.equal(sha(installedBytes), installedSha);
const installed = JSON.parse(gunzipSync(installedBytes));
const approach = JSON.parse(approachBytes);
const { seed, generator, dungeon, result } = approach;
const { groundedPose, bridge } = result;
assert.deepEqual([seed, generator, installed.stage, installed.hub.dungeon, installed.coldReceiptsExact, approach.nativeColdExact],
  [30248, 'mythwrought-world-ascension-v56', 'complete', dungeon, true, true]);

// Reconstruct the exact previously verified native aggregate, then require its
// original digest and reopen it under the real owner before any new action.
const aggregate = JSON.parse(installed.hub.receiptBytes);
const keyReceipts = approach.addedReceipts.map(row => JSON.parse(row.outcome)).filter(outcome =>
  outcome.kind === 'dungeon-key-claimed' || outcome.kind === 'dungeon-stair-hatch-opened').map(outcome => outcome.receipt);
assert.equal(aggregate.revision, 2);
assert.deepEqual(keyReceipts.map(receipt => [receipt.kind, receipt.keyId, receipt.gateId]),
  [['key', 'k0', 'e54'], ['hatch', 'k0', 'e54']]);
const approachRaw = JSON.stringify({ ...aggregate, revision: result.revision,
  state: JSON.stringify({ dungeon: { ...JSON.parse(aggregate.state), discovered: result.rooms, openDoors: result.openDoors },
    keyReceipts }),
  receipts: [...aggregate.receipts, ...approach.addedReceipts],
});
assert.equal(result.revision, 15);
assert.equal(approach.receiptSha256, approachReceiptSha);
assert.equal(sha(approachRaw), approachReceiptSha);

const profile = fourRegionProfile(seed, generator);
const terrainBytes = JSON.stringify(new Pack2LiveWorld(new FourRegionWorld(seed, profile)).save());
assert.equal(sha(terrainBytes), approach.unchangedTerrainSha256);
const mountWorld = storage => mountClosedV41Entrance(
  new Pack2LiveWorld(restoreFourRegionWorld(JSON.parse(terrainBytes), profile)), storage);
const sectionResident = (cx, cz, section) => cx >= 50 && cx <= 52 && cz >= 7 && cz <= 9 &&
  section >= -11 && section <= -9;
const resident = ([x, y, z]) => sectionResident(chunkCoord(x), chunkCoord(z), runtimeSectionForY(y));
const installedBridge = linked ? await readInstalledBridgeApproach() : null;
const player = { ...groundedPose };
if (installedBridge) {
  const { x, feet, z, yaw, onGround } = installedBridge.stance;
  // The installed stance reports no momentum. Start the continuation standing still.
  Object.assign(player, { x, feet, z, yaw, onGround, vX: 0, vY: 0, vZ: 0 });
}
const playerPoint = () => [player.x, player.feet, player.z];
const pose = () => ({ point: playerPoint(), grounded: player.onGround, velocity: [player.vX, player.vY, player.vZ] });
const notices = [], damages = [], stages = [];
let frames = 0;
const priorBridge = combatOnly ? await readBridgeRecovery() : null;
const cards = new Map([[aggregate.scope, priorBridge?.raw ?? approachRaw]]);
const storage = memoryStorage();
const world = mountWorld(storage);
assert.deepEqual(world.forgottenDepthsSource, dungeon);
const spec = world.forgottenDepthsLayout.mimicBridges.find(candidate => candidate.id === bridge.id);
assert.deepEqual([spec.roomId, spec.socket.center, spec.walkway.deck], ['r1.15', bridge.socket, bridge.walkway.deck]);
const { x, y, z, deck } = spec.walkway;
const actorId = dungeon.id + '/' + dungeon.graph + '/encounter:' + spec.id + ':member:0';
const deckBlocks = () => deck.map(cell => world.get(...cell));

async function readInstalledBridgeApproach() {
  const gzip = await readFile(new URL('original-underworld-30248-v1260-spawn-to-mimic-cold-installed.json.gz', basis));
  const evidenceSha256 = '40fd89ca48d546e67747a4482b823ab0a8f1e8b58a7eab3f784ed318e5bb61f9';
  assert.equal(sha(gzip), evidenceSha256);
  const raw = gunzipSync(gzip);
  assert.equal(sha(raw), 'dc46bfc98c8ee3c211c24a9cec7aa6481b33ba9d5aa6d137cdff0c094c976b15');
  const report = JSON.parse(raw), bridgeApproach = report.bridgeApproach, stance = bridgeApproach.end;
  assert.deepEqual([report.stage, report.seed, report.generator, report.hub.dungeon, report.hub.receiptBytes,
    report.ordinaryCreation, report.originDisconnected, report.coldReceiptsExact, report.historicalPreserved, report.errors],
    ['complete', seed, generator, dungeon, installed.hub.receiptBytes, true, true, true, true, []]);
  assert.deepEqual([bridgeApproach.receiptSha256, bridgeApproach.deckIntact, bridgeApproach.exactColdRecovery,
    stance.seed, stance.creative, stance.onGround], [approachReceiptSha, true, true, seed, false, true]);
  assert.ok(Math.hypot(stance.x - groundedPose.x, stance.feet - groundedPose.feet, stance.z - groundedPose.z) < .02);
  return { evidenceSha256, release: report.release, receiptSha256: bridgeApproach.receiptSha256, stance };
}

async function readBridgeRecovery() {
  const bytes = await readFile(new URL('original-underworld-30248-v56-mimic-bridge-native.json', basis));
  const evidenceSha256 = '6e0193ce64e096b8e7b1500ba5e924c3d211681de827759b85c2bdb4fdaad2d7';
  assert.equal(sha(bytes), evidenceSha256);
  const report = JSON.parse(bytes);
  const { completed } = report;
  assert.deepEqual([report.dungeon, report.bridge, report.inheritedReceiptSha256, completed.revision],
    [dungeon, bridge, approachReceiptSha, 17]);
  const prior = JSON.parse(approachRaw);
  const { dungeon: state, keyReceipts } = JSON.parse(prior.state);
  const raw = JSON.stringify({ ...prior, revision: 17,
    state: JSON.stringify({ dungeon: state, collapsedWalkways: [bridge.walkway.id], keyReceipts,
      bridgeAdmissions: [completed.outcomes[1].record] }),
    receipts: [...prior.receipts, ...completed.addedReceipts],
  });
  const receiptSha256 = '7c536da8c96c70cfe2cf05503d5ae7b33eb52fbe386278f31d4a22c97b26bb10';
  assert.equal(completed.exactReceiptSha256, receiptSha256);
  assert.equal(sha(raw), receiptSha256);
  const stance = report.stages.find(stage => stage.label === 'original socket clearance').pose;
  assert.equal(stance.grounded, true);
  const [x, feet, z] = stance.point, [vX, vY, vZ] = stance.velocity;
  Object.assign(player, { x, feet, z, vX, vY, vZ, yaw: Math.atan2(vX, vZ), onGround: true });
  return { evidenceSha256, receiptSha256, raw, stance };
}

function memoryStorage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

async function mountOwner(world, rows, storage, notify, onPlayerDamage) {
  let mobs;
  const { projectOpenDoors, projectWalkways, projectRetractions, projectFloods, projectPlatforms, projectAmbushDoors } =
    world.forgottenDepthsLayout;
  const owner = await openForgottenDepthsDiscovery({
    indexedDB: createNativeDungeonDatabase(rows), world, readPlayer: () => player, isCurrent: () => true,
    resident, canAccept: () => false, readGate: () => null, notify,
    readEncounterEngine: () => mobs?.engine,
    onProgress(doors, walkways, retractions, floods, platforms, ambushes) {
      projectOpenDoors(doors);
      projectWalkways(walkways);
      projectRetractions(retractions);
      projectFloods(floods);
      projectPlatforms(platforms);
      projectAmbushDoors(ambushes);
    },
  });
  const encounter = createForgottenDepthsLiveEncounter({ world, owner, readPlayer: () => player,
    readSession: () => mobs, resident, isCurrent: () => true });
  mobs = createLiveMobSession({
    world, seed, storage, physicalSections: true, resident: sectionResident, biomeAt: () => 'cave',
    caveAt: () => ({ underground: true }), skyAt: () => ({ light: .29, dayPhase: 'night' }),
    playerAt: playerPoint, playerGrounded: () => player.onGround, sourceRevision: encounter.readRevision,
    encounterAuthority: encounter.authority, readEquipment: () => owner.read().equipment ?? null,
    persistEncounterActors: false, onPlayerDamage,
  });
  return { owner, encounter, mobs };
}

const current = await mountOwner(world, cards, storage, notice =>
  notices.push({ frame: frames, notice, pose: pose(), deck: deckBlocks() }), event =>
  damages.push({ frame: frames, event, pose: pose() }));
const { owner, encounter, mobs } = current;

async function frame(input = {}) {
  const physics = stepPlayer(world, player, input, 1 / 60);
  frames++;
  owner.tickWalkway();
  if (frames % 21 === 0) encounter.admit();
  mobs.advance(1 / 60, []);
  await flushNativeTransactions();
  return physics;
}

async function walk(target, label) {
  const [x, feet, z] = target;
  for (let step = 0; step < 240; step++) {
    const dx = x - player.x, dz = z - player.z, distance = Math.hypot(dx, dz);
    if (distance < .095 && player.onGround && Math.abs(player.feet - feet) < .04) {
      stages.push({ label, frame: frames, target, pose: pose() });
      return;
    }
    if (distance > .002) player.yaw = Math.atan2(dx, dz);
    await frame({ forward: Math.min(1, distance * 2.8) });
  }
  throw new Error('Original ' + label + ' was blocked, target ' + target + ', current ' + JSON.stringify(pose()));
}

async function verifyBridge() {
  let completed, liveRaw, admittedActor;
  try {
    assert.equal(owner.read().revision, 15);
    assert.equal(world.forgottenDepthsLayout.roomAt(player)?.id, spec.roomId);
    assert.deepEqual(deckBlocks(), approach.deckBlocks);
    assert.equal(mobs.engine.get(actorId), undefined);
    await walk([x + .5, y + 1, z - 5.5], 'walkway approach');
    await walk([x + 3.5, y + 3, z - 5.5], 'walkway entry');
    await walk([x + 5.5, y + 3, z - 5.5], 'original deck contact');
    assert.equal(notices[0]?.notice, 'The stone walkway is twitching');
    assert.deepEqual(notices[0].deck, approach.deckBlocks);
    assert.equal(owner.read().revision, 15);
    for (let step = 0; step < 100 && !(owner.read().revision >= 16 && player.onGround &&
        Math.abs(player.feet - y - 1) < .04); step++) await frame();
    assert.equal(owner.read().revision, 16);
    assert.deepEqual(deckBlocks(), deck.map(() => BLOCK.AIR));
    assert.ok(player.onGround && Math.abs(player.feet - y - 1) < .04);
    assert.equal(mobs.engine.get(actorId), undefined);
    stages.push({ label: 'supported landing beneath original deck', frame: frames, pose: pose() });
    await walk([x + 5.5, y + 1, z - 2.5], 'original socket clearance');
    for (let step = 0; step < 100 && !mobs.engine.get(actorId); step++) await frame();
    assert.equal(owner.read().revision, 17);
    const mob = mobs.engine.get(actorId);
    assert.ok(mob, 'Original live encounter did not admit its bridge actor');
    assert.equal(mob.grounded, true);
    assert.deepEqual([mob.species.id, mob.origin], ['fd-species:dungeon-mimic', bridge.socket]);
    const finalRaw = cards.get(aggregate.scope);
    const finalReceipts = JSON.parse(finalRaw).receipts;
    assert.deepEqual(finalReceipts.slice(0, 15), JSON.parse(approachRaw).receipts);
    const addedReceipts = finalReceipts.slice(15);
    const outcomes = addedReceipts.map(row => JSON.parse(row.outcome));
    assert.deepEqual(outcomes.map(outcome => outcome.kind), ['dungeon-mimic-bridge-collapsed', 'dungeon-bridge-mimic-admitted']);
    assert.deepEqual(outcomes[0].cells, deck);
    assert.deepEqual([outcomes[1].record.id, outcomes[1].record.receipt.speciesId], [spec.id, mob.species.id]);
    assert.deepEqual(notices.map(entry => entry.notice), ['The stone walkway is twitching', 'The stone walkway collapsed']);
    assert.equal(notices[1].frame - notices[0].frame, 45);
    if (!linked) {
      const coldRows = new Map(cards);
      const coldStorage = memoryStorage();
      const coldWorld = mountWorld(coldStorage);
      const cold = await mountOwner(coldWorld, coldRows, coldStorage, () => {}, () => {});
      try {
        assert.equal(cold.owner.read().revision, 17);
        assert.deepEqual(coldRows, cards);
        assert.deepEqual(deck.map(cell => coldWorld.get(...cell)), deck.map(() => BLOCK.AIR));
        assert.equal(cold.owner.readAdmittedDeception(spec.id)?.actorId, outcomes[1].record.receipt.actorId);
        assert.equal(cold.encounter.admit(), actorId);
        assert.deepEqual([cold.mobs.engine.get(actorId)?.grounded, cold.mobs.engine.get(actorId)?.origin], [true, bridge.socket]);
        assert.deepEqual(coldRows, cards);
        assert.equal(JSON.stringify(coldWorld.save()), terrainBytes);
      } finally { cold.mobs.dispose(); cold.owner.dispose(); }
    }
    assert.equal(JSON.stringify(world.save()), terrainBytes);
    completed = { revision: owner.read().revision, exactReceiptSha256: sha(finalRaw), outcomes, addedReceipts,
      currentActor: { id: mob.id, species: mob.species.id, health: mob.health, grounded: mob.grounded, origin: mob.origin, position: mob.position },
      ...(!linked && { coldNativeExact: true }), terrainSaveExact: true };
    liveRaw = finalRaw;
    admittedActor = mob;
  } catch (error) {
    console.error(JSON.stringify({ frames, notices, stages, damages, pose: pose(), revision: owner.read().revision,
      room: world.forgottenDepthsLayout.roomAt(player)?.id, actors: mobs.engine.all().map(actor => [actor.id, actor.position]),
      deck: deckBlocks() }, null, 2));
    throw error;
  }

  const report = { scope: 'native original seed 30248 v56 bridge mechanism after exact prior approach',
    elapsedMs: performance.now() - started, seed, generator, dungeon, bridge, installedFixtureSha256: installedSha,
    approachEvidenceSha256: sha(approachBytes), inheritedReceiptSha256: approachReceiptSha, inheritedRevision: 15,
    inheritedPose: installedBridge?.stance ?? groundedPose, inheritedFramesReplayed: 0, frames, stages: [...stages],
    damages: [...damages], notices: [...notices], completed,
    installedBridgeQualified: false, combatOrLethalQualified: false,
  };
  return { report, raw: liveRaw, admittedActor };
}

async function verifyCombat(predecessor) {
  const encounterId = 'encounter:' + spec.id;
  const start = pose(), initialFrames = frames, initialStages = stages.length, initialDamages = damages.length;
  const attacks = [], damageFrames = [];
  let warning = null, completed;
  try {
    assert.equal(owner.read().revision, 17);
    if (!linked) assert.equal(encounter.admit(), actorId);
    const original = mobs.engine.get(actorId);
    assert.ok(original);
    if (linked) {
      assert.deepEqual(original, predecessor.actor);
      assert.deepEqual(start, predecessor.stance);
    }
    assert.deepEqual([original.species.id, original.grounded, original.origin, original.health],
      ['fd-species:dungeon-mimic', true, bridge.socket, 42]);
    if (!linked) assert.deepEqual(original.position, bridge.socket);
    assert.equal(await owner.recordEncounterDefeat(), false);
    await walk([x + 5.5, y + 1, z - 4.2], 'original snap-lunge reach');
    for (let step = 0; step < 160 && damages.length === initialDamages; step++) {
      const count = damages.length;
      await frame();
      mobs.drawEntities();
      const picture = mobs.dungeonEncounterPicture();
      if (!warning && picture?.key.startsWith(actorId + '/')) warning = { frame: frames, key: picture.key };
      if (damages.length > count) damageFrames.push({ damage: damages.at(-1), after: pose() });
    }
    assert.ok(warning, 'Original snap-lunge did not publish its native warning');
    assert.equal(damages.length - initialDamages, 1, 'Original snap-lunge did not strike the grounded player');
    assert.deepEqual(damages[initialDamages].event, { health: 90, amount: original.species.combat.damage, down: false });
    const stationaryDamage = damageFrames[0];
    assert.deepEqual(stationaryDamage.damage.pose, stationaryDamage.after);
    assert.ok(Math.hypot(...stationaryDamage.after.velocity) < .01);
    assert.equal(owner.read().revision, 17);
    for (let index = 0; index < 6; index++) {
      assert.equal(player.onGround, true);
      const mob = mobs.engine.get(actorId);
      const eye = [player.x, player.feet + 1.55, player.z];
      const ray = mob.position.map((value, axis) => value - eye[axis] + (axis === 1 ? mob.species.body.height * .58 : 0));
      const scale = Math.hypot(...ray);
      const forward = ray.map(value => value / scale);
      assert.equal(mobs.aimedMob(eye, forward)?.id, actorId);
      const hit = mobs.attack(eye, forward);
      const next = mobs.engine.get(actorId);
      attacks.push({ frame: frames, eye, forward, pose: pose(), healthBefore: mob.health, hit,
        healthAfter: next?.health, actorPosition: next?.position, actorVelocity: next?.velocity });
      assert.deepEqual([hit?.name, next?.health, hit?.downed],
        ['Dungeon Mimic', Math.max(0, mob.health - 8), index === 5]);
      assert.deepEqual([next.position, next.velocity], [mob.position, mob.velocity]);
      if (index < 5) {
        assert.equal(await owner.recordEncounterDefeat(), false);
        for (let step = 0; step < 8; step++) await frame();
      }
    }
    assert.equal(mobs.engine.get(actorId)?.state, 'downed');
    assert.equal(owner.read().revision, 17);
    assert.equal(await owner.recordEncounterDefeat(), true);
    assert.equal(owner.read().revision, 18);
    assert.equal(owner.isEncounterTerminal(actorId, encounterId), true);
    assert.equal(mobs.reconcileDungeonEncounters(), 1);
    assert.equal(mobs.engine.get(actorId), undefined);
    assert.equal(await owner.recordEncounterDefeat(), false);
    const finalRaw = cards.get(aggregate.scope);
    const finalReceipts = JSON.parse(finalRaw).receipts;
    assert.deepEqual(finalReceipts.slice(0, 17), JSON.parse(predecessor.raw).receipts);
    const defeat = finalReceipts[17];
    const { kind, receipt } = JSON.parse(defeat.outcome);
    assert.deepEqual([defeat.request.source, kind, receipt.receiptId, receipt.actorIds, receipt.encounterId],
      ['fd:defeat', 'dungeon-defeat', 'gi2:18', [actorId], encounterId]);
    assert.equal(JSON.stringify(world.save()), terrainBytes);
    const coldRows = new Map(cards);
    const coldStorage = memoryStorage();
    const coldWorld = mountWorld(coldStorage);
    const cold = await mountOwner(coldWorld, coldRows, coldStorage, () => {}, () => {});
    try {
      assert.equal(cold.owner.read().revision, 18);
      assert.equal(cold.owner.isEncounterTerminal(actorId, encounterId), true);
      assert.deepEqual(deck.map(cell => coldWorld.get(...cell)), deck.map(() => BLOCK.AIR));
      assert.equal(cold.encounter.admit(), null);
      assert.equal(cold.mobs.engine.get(actorId), undefined);
      assert.equal(await cold.owner.recordEncounterDefeat(), false);
      assert.deepEqual(coldRows, cards);
      assert.equal(JSON.stringify(coldWorld.save()), terrainBytes);
    } finally { cold.mobs.dispose(); cold.owner.dispose(); }
    completed = { revision: 18, exactReceiptSha256: sha(finalRaw), defeat,
      livePlayerHealth: mobs.status().health, coldTerminalExact: true, terrainSaveExact: true };
  } catch (error) {
    console.error(JSON.stringify({ frames, stages, pose: pose(), damages, warning, attacks, damageFrames,
      revision: owner.read().revision, actors: mobs.engine.all().map(actor => [actor.id, actor.position, actor.health, actor.state]) }, null, 2));
    throw error;
  }
  return { scope: 'native original v56 bridge Mimic combat after exact rev17 bridge outcome',
    seed, generator, dungeon, bridge, start, referencePose: predecessor.stance,
    sourceEvidenceSha256: predecessor.evidenceSha256, inheritedReceiptSha256: predecessor.receiptSha256,
    inheritedRevision: 17, earlierMovementFramesReplayed: 0, frames: frames - initialFrames,
    stages: stages.slice(initialStages), warning, damages: damages.slice(initialDamages), damageFrames, attacks, completed,
    knockbackObserved: false, persistedPlayerHealthQualified: false, installedCombatQualified: false,
    elapsedMs: performance.now() - started };
}

let report;
try {
  if (combatOnly) report = await verifyCombat(priorBridge);
  else {
    const bridgeRun = await verifyBridge();
    report = bridgeRun.report;
    if (linked) {
      const predecessor = { raw: bridgeRun.raw, receiptSha256: sha(bridgeRun.raw), stance: pose(), actor: bridgeRun.admittedActor };
      const combat = await verifyCombat(predecessor);
      const retained = await readFile(new URL('original-underworld-30248-v56-mimic-defeat-native.json', basis));
      assert.equal(sha(retained), 'd1676abf6c4a8835c3f35bb64c2de415693aaa661d1f4d5bcdcc2de14f85e808');
      const expected = JSON.parse(retained);
      assert.equal(predecessor.receiptSha256, expected.inheritedReceiptSha256);
      assert.equal(combat.completed.exactReceiptSha256, expected.completed.exactReceiptSha256);
      assert.deepEqual(combat.completed.defeat, expected.completed.defeat);
      report = { scope: 'native continuous bridge combat from the v1260 installed revision-15 approach',
        seed, generator, installedBridge, initialVelocity: [0, 0, 0], inheritedRevision: 15, bridge: bridgeRun.report,
        combat, frames, elapsedMs: performance.now() - started, completed: combat.completed,
        installedLinkedCombatQualified: false };
    }
  }
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  const { completed } = report;
  console.log(JSON.stringify({ revision: completed.revision, exactReceiptSha256: completed.exactReceiptSha256,
    currentActor: completed.currentActor, coldNativeExact: completed.coldNativeExact, terrainSaveExact: completed.terrainSaveExact,
    outcomes: completed.outcomes?.map(outcome => outcome.kind), coldTerminalExact: completed.coldTerminalExact,
    playerHealth: completed.livePlayerHealth, strikes: report.combat?.attacks.length ?? report.attacks?.length,
    frames, elapsedMs: report.elapsedMs, knockbackObserved: report.knockbackObserved }));
} finally {
  mobs.dispose();
  owner.dispose();
}
