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

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Pass a fresh native report path');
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
const player = { ...groundedPose };
const playerPoint = () => [player.x, player.feet, player.z];
const pose = () => ({ point: playerPoint(), grounded: player.onGround, velocity: [player.vX, player.vY, player.vZ] });
const notices = [], damages = [], stages = [];
let frames = 0;
const cards = new Map([[aggregate.scope, approachRaw]]);
const storage = memoryStorage();
const world = mountWorld(storage);
assert.deepEqual(world.forgottenDepthsSource, dungeon);
const spec = world.forgottenDepthsLayout.mimicBridges.find(candidate => candidate.id === bridge.id);
assert.deepEqual([spec.roomId, spec.socket.center, spec.walkway.deck], ['r1.15', bridge.socket, bridge.walkway.deck]);
const { x, y, z, deck } = spec.walkway;
const actorId = dungeon.id + '/' + dungeon.graph + '/encounter:' + spec.id + ':member:0';
const deckBlocks = () => deck.map(cell => world.get(...cell));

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

let completed;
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
  assert.equal(JSON.stringify(world.save()), terrainBytes);
  completed = { revision: owner.read().revision, exactReceiptSha256: sha(finalRaw), outcomes, addedReceipts,
    currentActor: { id: mob.id, species: mob.species.id, health: mob.health, grounded: mob.grounded, origin: mob.origin, position: mob.position },
    coldNativeExact: true, terrainSaveExact: true };
} catch (error) {
  console.error(JSON.stringify({ frames, notices, stages, damages, pose: pose(), revision: owner.read().revision,
    room: world.forgottenDepthsLayout.roomAt(player)?.id, actors: mobs.engine.all().map(actor => [actor.id, actor.position]),
    deck: deckBlocks() }, null, 2));
  throw error;
} finally { mobs.dispose(); owner.dispose(); }

const report = { scope: 'native original seed 30248 v56 bridge mechanism after exact prior approach',
  elapsedMs: performance.now() - started, seed, generator, dungeon, bridge, installedFixtureSha256: installedSha,
  approachEvidenceSha256: sha(approachBytes), inheritedReceiptSha256: approachReceiptSha, inheritedRevision: 15,
  inheritedPose: groundedPose, inheritedFramesReplayed: 0, frames, stages, damages, notices, completed,
  installedBridgeQualified: false, combatOrLethalQualified: false,
};
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ revision: completed.revision, exactReceiptSha256: completed.exactReceiptSha256,
  currentActor: completed.currentActor, coldNativeExact: completed.coldNativeExact, terrainSaveExact: completed.terrainSaveExact,
  outcomes: completed.outcomes.map(outcome => outcome.kind),
  frames, elapsedMs: report.elapsedMs }));
