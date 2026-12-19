import assert from 'node:assert/strict';
import test from 'node:test';
import { frontierSpringhareFleece, springhareFleeceResource } from '../src/age-of-integration/private-inventory-ports.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { createLiveMobSession } from '../src/mobs/live-game.mjs';
import { stepPlayer } from '../src/physics.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { collides, worldKey } from '../src/voxel.mjs';
import { FRONTIER_FAUNA_SEED } from '../src/veilreach-expansion/frontier-archipelago-catalog.mjs';
import { worldGeneratorForFrontierScenario } from '../src/veilreach-expansion/frontier-scenario-profiles.mjs';
import { frontierInventoryCatalog, openGleamstepHarvest } from '../src/veilreach-expansion/gleamstep-harvest.mjs';
import { SPRINGHARE_SPECIES, springhareShedPerch, surveyedFrontierFauna } from '../src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

test('the real Skyroot Springhare leaves a single original fleece after grounded browsing', async t => {
  const seed = FRONTIER_FAUNA_SEED;
  const generator = worldGeneratorForFrontierScenario('springhare-dusk');
  const loadWorld = () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  let world = loadWorld();
  const snapshot = source => JSON.stringify([source.save(), source.pack2Snapshot()]);
  const original = snapshot(world);
  const perch = springhareShedPerch(world);
  assert.deepEqual(perch, [546.5, 156, 527.5]);
  assert.equal(springhareShedPerch({ seed, generationProfile: { generator: 'mythwrought-world-ascension-v92-windfold-chain' },
    celestialFrontierArchipelago: { id: 'skyroot-fork' } }), null);
  assert.ok(frontierInventoryCatalog(world).items.includes(frontierSpringhareFleece));
  const { indexedDB } = nativeJournalDatabases();
  const initial = [546.5, 156, 523.5];
  const player = { x: initial[0], feet: initial[1], z: initial[2], yaw: 0, onGround: true, vX: 0, vY: 0, vZ: 0 };
  const location = () => [player.x, player.feet, player.z];
  let now = 1700000000000, resident = true, phase = 'day', refusePending = false, wrongSpecies = false;
  const nativeFauna = surveyedFrontierFauna(world, { readTime: () => now });
  assert.deepEqual(nativeFauna.map(row => row.species.id), [SPRINGHARE_SPECIES]);
  const session = createLiveMobSession({ world, seed, nativeFauna, playerAt: location, playerGrounded: () => player.onGround,
    resident: () => resident, biomeAt: () => 'alpine', caveAt: () => ({ underground: false }),
    skyAt: () => ({ light: .32, dayPhase: phase }), storage: { getItem: () => null, setItem: () => {} } });
  t.after(() => session.dispose());
  const openGathering = (source, readNearbyMolts) => openGleamstepHarvest({ indexedDB, world: source,
    isCurrent: () => world === source, readTarget: () => null, projectHarvest: () => false,
    readCraftPose: () => null, readRevision: () => 0, readTime: () => now, readNearbyMolts });
  const gathering = await openGathering(world, request => {
    if (refusePending && request) resident = false;
    const yields = player.onGround ? session.nearbyFaunaMolt(request) : [];
    return wrongSpecies ? yields.map(witness => ({ ...witness, species: 'frontier-astral-bellfloat' })) : yields;
  });
  t.after(() => gathering.dispose());
  const advance = () => { now += 34; session.advance(1 / 30); };
  advance();
  assert.deepEqual(session.nativeFaunaActors(SPRINGHARE_SPECIES), []);
  assert.equal(gathering.moltAvailable(), false);

  phase = 'dusk';
  advance();
  const [actor] = session.nativeFaunaActors(SPRINGHARE_SPECIES);
  assert.ok(actor.grounded);
  assert.deepEqual(actor.origin, perch);
  assert.equal(gathering.moltAvailable(), false);
  let forage;
  for (let frame = 0; frame < 180 && !forage; frame++) {
    advance();
    const mob = session.drawEntities().find(row => row.id === actor.id);
    if (mob?.visual === 'forage' && mob.grounded) forage = mob.position;
  }
  assert.ok(forage);
  assert.notDeepEqual(forage, perch);
  assert.deepEqual(forage.map(Math.floor), perch.map(Math.floor));
  assert.equal(gathering.moltAvailable(), false, 'The distant observation stance cannot collect');

  let frames = 0;
  for (; frames < 120 && player.z < 526.37; frames++) {
    stepPlayer(world, player, { forward: 1 }, 1 / 60);
    now += 17;
    session.advance(1 / 60);
    assert.ok(player.onGround && !collides(world, ...location()));
  }
  assert.ok(frames > 0 && frames < 120);
  for (let frame = 0; frame < 12; frame++) {
    stepPlayer(world, player, {}, 1 / 60);
    now += 17;
    session.advance(1 / 60);
  }
  assert.ok(player.onGround && Math.abs(player.z - 526.5) < .15);
  const [shed] = session.nearbyFaunaMolt();
  assert.deepEqual(shed.origin, perch);
  assert.equal(shed.creature, actor.id);
  assert.equal(shed.species, SPRINGHARE_SPECIES);
  assert.ok(shed.walkedAt < shed.shedAt);
  assert.equal(gathering.moltActionLabel, 'Collect Springhare Fleece');

  wrongSpecies = true;
  assert.equal(gathering.moltAvailable(), false);
  wrongSpecies = false;
  const support = [Math.floor(perch[0]), perch[1] - 1, Math.floor(perch[2])];
  const key = worldKey(...support);
  world.edits.set(key, world.get(...support));
  assert.equal(gathering.moltAvailable(), false);
  world.edits.delete(key);
  assert.equal(snapshot(world), original);

  refusePending = true;
  assert.equal((await gathering.collectMolt()).ok, false);
  assert.equal(gathering.inventory().stock[frontierSpringhareFleece.id], undefined);
  resident = true;
  refusePending = false;
  assert.deepEqual(await gathering.collectMolt(), { ok: true, item: 'Springhare Fleece' });
  assert.equal(gathering.inventory().stock[frontierSpringhareFleece.id], 1);
  const evidence = gathering.resourceEvidence();
  assert.deepEqual(evidence.events, [{ resourceId: springhareFleeceResource, revision: 1,
    claim: 'springhare-fleece:546:156:527:1' }]);
  assert.equal((await gathering.collectMolt()).ok, false);
  const inventory = gathering.inventory();
  gathering.dispose();

  world = loadWorld();
  assert.equal(snapshot(world), original);
  const restored = await openGathering(world, () => []);
  t.after(() => restored.dispose());
  assert.deepEqual(restored.inventory(), inventory);
  assert.deepEqual(restored.resourceEvidence(), evidence);
  assert.equal((await restored.collectMolt()).ok, false);
  t.diagnostic(JSON.stringify({ seed, generator, perch, initial, collection: location(), frames, forage, shed, evidence,
    terrainExact: true, coldExact: true, refused: ['day', 'distant', 'wrong-species', 'edited-support', 'pending-unload', 'repeat'] }));
});
