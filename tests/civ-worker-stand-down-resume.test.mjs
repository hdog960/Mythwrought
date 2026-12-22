import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { review } from '../assets/civilization/negative88-temperate/review.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { recoverReviewedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { cloverbridgeSchool, openCombinedTemperateCityCitizens } from '../src/civilization/temperate-city-institutions.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage, V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { openLeasedLiveMobSession } from '../src/mobs/leased-live-game.mjs';
import { BLOCK, chunkCoord } from '../src/voxel.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

// The stock Cloverbridge teacher in the signed Temperate City, opened by the stock City caller in a leased creature
// session. Only browser storage, IndexedDB and locks are modeled.
const { scope } = review, { seed, generator, site } = scope;
const { teacherId, route: course } = cloverbridgeSchool;
const frame = .05;
const distance = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]));

async function commissionCity() {
  const { placement, paved } = JSON.parse(gunzipSync(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-10/v392-negative88-temperate-city.stage.json.gz', import.meta.url))));
  assert.deepEqual([placement, paved].map(record => createHash('sha256').update(record).digest('hex')),
    [review.placementSha256, review.pavedStageSha256]);
  const values = new Map(), held = new Set(), journals = nativeJournalDatabases();
  const raw = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, String(value)); },
    removeItem: key => { values.delete(key); } };
  const locks = { async request(name, { mode }, run) {
    if (held.has(name)) return run(null);
    held.add(name);
    try { return await run({ name, mode }); } finally { held.delete(name); }
  } };
  Object.defineProperty(navigator, 'locks', { configurable: true, value: locks });
  storageForVillageImage(seed, openVillagePlacementStage(placement, scope).stage.before, mountainV8Storage(raw));
  const host = { storage: raw, indexedDB: journals.indexedDB, verifyWriteAuthority: proposed =>
    proposed.seed === seed && proposed.generator === generator && proposed.isolated === true };
  await withVillagePlacementOwner({ ...host, scope, isolated: true }, owner => owner.prepare(placement, { pavingRecord: paved }));
  const placed = await recoverReviewedVillagePlacement({ ...host, seed, generator, verifyReview: draft =>
    draft.scope.site === site && draft.record === placement && draft.pavingRecord === paved });
  assert.ok(placed.ok, placed.state);
  return { raw, locks, indexedDB: journals.indexedDB,
    ledger: () => structuredClone([...journals.databases.get(V8_STORAGE_PREFIX + GAMEPLAY_DB).get(GAMEPLAY_STORE)]) };
}

async function openCity(profile, spawn) {
  const storage = mountainV8Storage(profile.raw);
  const { world } = openM2World(storage, planM2WorldChoice(String(seed)));
  mountSettlementConstruction(world, storage);
  const player = { x: spawn[0], feet: spawn[1], z: spawn[2], onGround: true };
  const nearby = (value, center) => Math.abs(value - chunkCoord(center)) <= 2;
  let writer = null;
  writer = await openLeasedLiveMobSession({ world, seed, locks: profile.locks, storage: profile.raw, isolated: true, physicalSections: true,
    resident: (x, z, section) => section === 0 && nearby(x, player.x) && nearby(z, player.z),
    biomeAt: () => 'plains', skyAt: () => ({ light: 1, dayPhase: 'day' }), caveAt: point => ({ underground: point[1] < -3.5 }),
    playerAt: () => [player.x, player.feet, player.z], playerGrounded: () => true,
    loadProtectedCitizens: async (leased, isHeld) => (await openCombinedTemperateCityCitizens({ indexedDB: profile.indexedDB,
      storage: leased, getWorld: () => world, readPlayer: () => player, readSchoolPlayer: () => player,
      readCitizen: id => writer?.session.citizenStatus?.(id), enableTreatment: true, enableSchool: true, isCurrent: isHeld })).citizens });
  return { world, writer, teacher: () => writer.session.citizenStatus(teacherId),
    tick: () => writer.session.advance(frame), save: () => writer.session.saveCitizen() };
}

test('a worker whose route is blocked and then cleared resumes her own place and can still be saved', async () => {
  const profile = await commissionCity();
  const game = await openCity(profile, [course[6][0] + 1, course[6][1], course[6][2]]);
  const until = (ready, seconds) => {
    for (let elapsed = 0; elapsed < seconds; elapsed += frame) {
      if (ready()) return true;
      game.tick();
    }
    return false;
  };
  try {
    const ledger = profile.ledger();
    assert.ok(until(() => game.teacher()?.actor && distance(game.teacher().actor.position, course[12]) < .3, 60));
    assert.equal(game.save(), true);
    // Walk on past the manual save, so returning to that older place would also be caught.
    assert.ok(until(() => distance(game.teacher().actor.position, course[14]) < .3, 10));
    const before = structuredClone(game.teacher());

    const cell = course[17].map(Math.floor), prior = game.world.get(...cell);
    game.world.set(...cell, BLOCK.STONE);
    for (let count = 0; count < 20; count++) {
      game.tick();
      assert.equal(game.teacher(), null, 'She stands down while her route is blocked');
    }
    game.world.set(...cell, prior);
    game.tick();

    const after = structuredClone(game.teacher());
    assert.ok(after?.actor, 'She returns when the route clears');
    assert.ok(distance(after.actor.position, before.actor.position) < .15,
      'She stood down at ' + before.actor.position + ' and came back at ' + after.actor.position);
    assert.deepEqual([after.id, after.registrationRevision, after.placementRevision, after.intent],
      [before.id, before.registrationRevision, before.placementRevision, before.intent]);
    assert.equal(game.save(), true, 'Save accepts the resumed shift');

    // Her remaining course is walked in order to the classroom, then all the way back home.
    const reached = [];
    const follow = end => until(() => {
      const { position } = game.teacher().actor;
      const near = course.findIndex(point => distance(point, position) < .18);
      if (near >= 0 && reached.at(-1) !== near) reached.push(near);
      return near === end;
    }, 60);
    assert.ok(follow(course.length - 1) && follow(0));
    const last = course.length - 1, first = reached[0];
    assert.deepEqual(reached, [...course.keys()].slice(first).concat([...course.keys()].slice(0, last).reverse()));
    assert.equal(game.save(), true);
    // Standing down never touches her registration, home or any other settlement ledger row.
    assert.deepEqual(profile.ledger(), ledger);
  } finally { await game.writer.close(); }
});
