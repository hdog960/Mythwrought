import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { inspectRegionalStableShelter } from '../src/civilization/icetrail-animal-shelter.mjs';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope }
  from '../src/civilization/placement-stage.mjs';
import { inspectCombinedVillagePlacement, recoverReviewedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createLiveMobSession, mobSaveKey } from '../src/mobs/live-game.mjs';
import { createMobSourceRevision } from '../src/mobs/source-edit-epoch.mjs';
import { getSpecies } from '../src/mobs/species.mjs';
import { collides } from '../src/voxel.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

test('Cragpost cold recovery reattaches the same sheltered owned horse to its original Mountain stable', async t => {
  const fixture = new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-cragpost-v1208-natural-stage-pair.json.gz', import.meta.url);
  const bytes = await readFile(fixture);
  assert.equal(digest(bytes), 'ac1826239fed7f23f5a02a49fa2f5009f379bd96b8dcc30c0f7e58e0dbd6134e');
  const { placement, paving } = JSON.parse(gunzipSync(bytes));
  await verifyColdHorse(t, { placement, paving, includePack3: true,
    site: 'civ:surface-v1:1518278573:-1:0',
    receipts: ['7caf56a1fde7a8597accfcf9f708725a80780ac9374f4c60b8d0517753c7f7c8',
      '44f40eaaf26134c2834d792870c5ab7294624ddd0a46a3f9d77245b60f1c7aa6'],
    stable: { canonicalId: 'r1:stable:mountain:small:004', origin: [-299, 17, 381], turns: 0,
      sourceVersion: '4ae09a555cf93f558ff8f6ac914ccf953bbaae7a307c6f6b8f4b2ac8ae04441e' },
    horseOffset: [2.5, 1, 6.5], playerOffset: [3.5, 1, 6.5],
    shelterName: 'Cragpost Cliff-Edge Pack Stable', canopy: 'stone',
  });
});

test('Stonebridle Town cold recovery retains its four residents and the same owned horse in the original long-stall', async t => {
  const fixture = new URL('../assets/civilization/seed28473-v55-stonebridle/', import.meta.url);
  const [placement, paving] = await Promise.all(['placement.json.gz', 'paving.json.gz'].map(async file =>
    gunzipSync(await readFile(new URL(file, fixture))).toString()));
  const { review } = await import(new URL('review.mjs', fixture));
  assert.deepEqual(villagePlacementStageScope(placement), review.scope);
  const stable = review.selection.find(({ canonicalId }) => canonicalId === 'r1:stable:mountain:small:003');
  assert.ok(stable);
  const { first, cold } = await verifyColdHorse(t, { placement, paving, includePack3: review.includePack3,
    site: 'civ:surface-v1:28473:-1:0', receipts: [review.placementSha256, review.pavedStageSha256], stable,
    horseOffset: [11.5, 1, 16.5], playerOffset: [11.5, 1, 15.5],
    shelterName: 'Stonebridle Switch Yard Stable', canopy: 'wood',
  });
  const registrations = ({ settlement }) => settlement.citizens.map(({ id, registrationRevision, placementRevision }) =>
    [id, registrationRevision, placementRevision]);
  assert.equal(first.settlement.citizens.length, 4);
  assert.deepEqual(registrations(cold), registrations(first));
  assert.ok(cold.settlement.citizens.every(citizen => citizen.isCurrent()));
});

async function verifyColdHorse(t, { placement, paving, includePack3, site, receipts, stable,
  horseOffset, playerOffset, shelterName, canopy }) {
  const scope = villagePlacementStageScope(placement);
  const { seed, generator } = scope;
  assert.equal(scope.site, site);
  assert.deepEqual([digest(placement), digest(paving)], receipts);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const { stage: placed } = openVillagePlacementStage(placement, scope);
  const { stage: paved } = openVillagePlacementStage(paving, scope);
  assert.deepEqual(placed.plots.find(({ canonicalId }) => canonicalId === stable.canonicalId), stable);

  const values = new Map();
  const rawStorage = {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
  const storage = storageForVillageImage(seed, placed.before, mountainV8Storage(rawStorage));
  const { indexedDB } = nativeJournalDatabases();
  const locks = { request(name, options, run) { return run({ name, mode: options.mode }); } };
  Object.defineProperty(navigator, 'locks', { value: locks, configurable: true });
  const host = { storage: rawStorage, indexedDB,
    verifyWriteAuthority: candidate => candidate.seed === seed && candidate.generator === generator && candidate.isolated === true };
  const pending = await withVillagePlacementOwner({ ...host, scope, isolated: true },
    owner => owner.prepare(placement, { pavingRecord: paving }));
  assert.equal(pending.state, 'prior');
  const recovered = await recoverReviewedVillagePlacement({ ...host, seed, generator,
    verifyReview: draft => draft.record === placement && draft.scope.site === site });
  assert.ok(recovered.ok, JSON.stringify(recovered));

  const construction = () => readVillagePlacementSave(storage, seed, { includePack3: Object.hasOwn(paved.staged, 'pack3') });
  assert.deepEqual(construction(), paved.staged);
  const rosterKey = mobSaveKey(seed);
  const position = stable.origin.map((value, axis) => value + horseOffset[axis]);
  const player = stable.origin.map((value, axis) => value + playerOffset[axis]);
  const eye = [player[0], player[1] + 1.62, player[2]];
  const horseBody = getSpecies('horse').body;
  const forward = [position[0] - eye[0], position[1] + horseBody.height * .5 - eye[1], position[2] - eye[2]];
  const length = Math.hypot(...forward);
  const aim = { eye, forward: forward.map(offset => offset / length) };
  const choice = planM2WorldChoice(String(seed));
  const shelter = { animal: 'Horse', shelter: shelterName };

  let active;
  async function openCold() {
    const { world, source } = openM2World(storage, choice);
    assert.equal(source, 'primary');
    assert.equal(world.base.generationProfile.generator, generator);
    mountSettlementConstruction(world, storage, { includePack3, allowCompactPack1: true });
    active = world;
    assert.equal(inspectRegionalStableShelter(world, paved.plots), true);
    const receipt = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, includePaving: true, isCurrent: () => active === world });
    assert.deepEqual([receipt.placementSha256, receipt.pavedStageSha256], receipts);
    const readPlayer = () => ({ x: player[0], feet: player[1], z: player[2], onGround: true });
    const settlement = await openOrdinarySettlement({ indexedDB, storage, getWorld: () => active,
      isCurrent: () => active === world, canTrade: () => true, readPlayer, readCitizen: () => null }, scope);
    assert.equal(typeof settlement?.readAnimalShelter, 'function');
    assert.equal(collides(world, ...player), false);
    assert.equal(collides(world, player[0], player[1] - .002, player[2]), true);
    const game = createLiveMobSession({ world, seed, storage, resident: () => true,
      playerAt: () => player, playerGrounded: () => true, biomeAt: () => 'mountain',
      skyAt: () => ({ dayPhase: 'day', light: 1 }), caveAt: () => ({ underground: false }),
      sourceRevision: createMobSourceRevision(world) });
    return { world, game, settlement };
  }

  const first = await openCold();
  t.after(() => first.game.dispose());
  assert.equal(storage.getItem(rosterKey), null);
  first.game.advance(1 / 60, []);
  // A staged live body exercises the exact pen and ownership. Natural spawning
  // and the stock browser approach keep separate acceptance scopes.
  const spawned = first.game.spawnCreative('horse', position);
  assert.ok(spawned.ok, JSON.stringify(spawned));
  const horse = first.game.engine.get(spawned.id);
  assert.ok(horse.grounded);
  assert.deepEqual(horse.species.body, horseBody);
  assert.equal(first.game.aimedMob(aim.eye, aim.forward)?.id, horse.id);
  assert.equal(first.game.ownedAnimalShelter(aim.eye, aim.forward, first.settlement.readAnimalShelter), null);
  assert.equal(first.game.interact(), 'Horse tamed');
  assert.equal(first.game.companionOrder('stay', { aim }), 'Horse ordered to stay');
  assert.deepEqual(first.game.ownedAnimalShelter(aim.eye, aim.forward, first.settlement.readAnimalShelter), shelter);
  const saved = storage.getItem(rosterKey);
  const state = JSON.parse(JSON.parse(saved).payload);
  assert.deepEqual(state.tamed, [[horse.id, 'player']]);
  assert.deepEqual(state.stayingTames, [horse.id]);
  assert.deepEqual(construction(), paved.staged);
  first.game.dispose();

  const cold = await openCold();
  t.after(() => cold.game.dispose());
  assert.notEqual(cold.world, first.world);
  assert.equal(first.settlement.isCurrent(), false);
  assert.equal(storage.getItem(rosterKey), saved);
  const sameHorse = cold.game.engine.get(horse.id);
  assert.ok(sameHorse.grounded);
  assert.deepEqual(sameHorse.position, position);
  assert.deepEqual(sameHorse.species.body, horseBody);
  cold.game.advance(1 / 60, []);
  assert.deepEqual(cold.game.ownedAnimalShelter(aim.eye, aim.forward, cold.settlement.readAnimalShelter), shelter);
  assert.equal(cold.game.ownedAnimalShelter(aim.eye, aim.forward, first.settlement.readAnimalShelter), null);
  assert.equal(storage.getItem(rosterKey), saved);
  assert.deepEqual(construction(), paved.staged);
  t.diagnostic(JSON.stringify({ scope, stable, receipts, horse: horse.id, body: horseBody, position,
    rosterSha256: digest(saved), originalCanopy: canopy, exactColdOwnership: true, untamedAndStaleRefused: true }));
  return { first, cold };
}
