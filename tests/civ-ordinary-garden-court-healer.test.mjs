import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openWardHealth, wardHealthScope } from '../src/civilization/garden-court-health.mjs';
import { inspectOrdinaryGardenCourtRoute, openOrdinaryGardenCourt, ordinaryGardenCourtSource as source, ordinaryGardenCourtWorkday as workday,
  readOrdinaryGardenCourtCustody } from '../src/civilization/ordinary-garden-court-healer.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { inspectCombinedVillagePlacement, recoverReviewedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { gardenCourtWard } from '../src/civilization/temperate-town-clinic.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createLiveMobSession } from '../src/mobs/live-game.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const root = new URL('../', import.meta.url), evidence = new URL('docs/developer-checkpoints/evidence/2026-12-22/', root);
const unpack = async (path, base = root) => { const bytes = await readFile(new URL(path, base)); return path.endsWith('.gz') ? gunzipSync(bytes) : bytes; };
const sha = bytes => createHash('sha256').update(bytes).digest('hex'), { canonicalId, sourceVersion } = source;
const original = await unpack('assets/civilization/seed27193-v55-temperate-town/' + sourceVersion + '.json.gz'), blueprint = JSON.parse(original);
// The turn-zero contract the recorded Temperate City already used for this building.
const { placement: contract } = JSON.parse(await unpack('assets/civilization/negative88-temperate/approvals.json.gz')).admissions.find(row => row.canonicalId === canonicalId);
// A test-only Town row. The published catalog has not admitted this building.
const townRow = Object.freeze({ canonicalId, sourceVersion, biome: 'temperate', category: 'healers-house', size: 'medium', settlements: ['town'], placement: contract });
const catalogOf = row => ({ get: id => id === canonicalId ? row : null });
async function publishedCatalog() {
  const url = new URL('http://localhost/assets/civilization/');
  return (await openOrdinaryDesertProduction({ assets: url, fetcher: async asset =>
    new Response(await readFile(new URL('assets/civilization/' + new URL(asset).pathname.slice(url.pathname.length), root))) })).catalog;
}

/** A real detached pair, committed by the stock placement owner, then played through the stock settlement and creature owners. */
async function openTown(t, bytes) {
  const { scope, placement, paving } = JSON.parse(bytes), { seed, generator } = scope, { stage } = openVillagePlacementStage(placement, scope), [plot] = stage.plots;
  const roads = openVillagePlacementStage(paving, scope).stage.road.map(({ at }) => at.join());
  const locks = Object.getOwnPropertyDescriptor(navigator, 'locks');
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: (name, { mode }, run) => run({ name, mode }) } });
  t.after(() => locks ? Object.defineProperty(navigator, 'locks', locks) : delete navigator.locks);
  const values = new Map(), raw = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
  const storage = storageForVillageImage(seed, stage.before, mountainV8Storage(raw)), { indexedDB } = nativeJournalDatabases();
  const host = { storage: raw, indexedDB, verifyWriteAuthority: row => row.seed === seed && row.generator === generator && row.isolated === true };
  assert.equal((await withVillagePlacementOwner({ ...host, scope, isolated: true }, owner => owner.prepare(placement, { pavingRecord: paving }))).state, 'prior');
  assert.ok((await recoverReviewedVillagePlacement({ ...host, seed, generator, verifyReview: row => row.record === placement })).ok);
  const game = { scope, plot, roads, values, indexedDB, pose: { x: 0, feet: 0, z: 0, onGround: false }, at: cell => cell.map((value, axis) => value + plot.origin[axis]),
    stand(cell) { const [x, feet, z] = game.at(cell); game.pose = { x: x + .5, feet, z: z + .5, onGround: true }; },
    /** A fresh world, settlement, creature session and health owner on the same saved profile, as after closing the game. */
    async open(catalog, { edit = () => {}, listed = roads } = {}) {
      game.close();
      const { world } = openM2World(storage, planM2WorldChoice(String(seed)));
      mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
      edit(world, game.at);
      const ports = { getWorld: () => world, storage, indexedDB, isCurrent: () => true, canTrade: () => game.mobs?.status().health > 0,
        readPlayer: () => game.pose, readCitizen: id => game.mobs?.citizenStatus(id) };
      const town = await openOrdinarySettlement(ports, scope, { catalog, roads: listed });
      Object.assign(game, { world, town, ports, clinic: town?.clinic, healer: town?.clinic?.citizen });
      if (!town) return game;
      const mobs = game.mobs = createLiveMobSession({ world, seed, storage, physicalSections: true, resident: () => true, biomeAt: () => 'temperate',
        skyAt: () => ({ light: 1, dayPhase: 'day' }), caveAt: () => ({ underground: false }), protectedCitizens: town.citizens,
        playerAt: () => [game.pose.x, game.pose.feet, game.pose.z], playerGrounded: () => game.pose.onGround });
      game.status = () => mobs.citizenStatus(town.citizens[0].id);
      if (!game.clinic) return game;
      // The ordinary-clinic mount in main.mjs.
      const { healthSite, createTreatment, readTreatment, ward: { namespace } } = game.clinic;
      game.ward = await openWardHealth({ indexedDB, site: healthSite, ward: { scope: wardHealthScope({ seed, generator }, namespace), namespace },
        createTreatment, readTreatment, isPatientPresent: () => true, isCurrent: () => true, legacyHealth: () => mobs.status().health,
        now: () => Math.floor(mobs.status().elapsed * 1000), candidateRespawn: () => false, authorizeDamage(event) {
          const attacker = mobs.engine.get(event.source);
          return event.type === 'damage' && event.target === 'player' && attacker?.species.classification === 'hostile' && attacker.species.combat.damage === event.amount;
        } });
      assert.ok(game.ward && mobs.useCanonicalHealth(game.ward.health));
      return game;
    },
    async run(until, seconds = 120) {
      for (let tick = 0; tick < seconds * 20; tick++) { if (until()) return true; game.mobs.advance(.05); await new Promise(setImmediate); }
      return until();
    },
    close() { game.ward?.close(); game.mobs?.dispose(); game.ward = game.mobs = undefined; } };
  t.after(() => game.close());
  return game;
}

test('the frozen original names this healer walk, its open door and its examination cell, and is still waiting for a Town admission', async () => {
  assert.equal(sha(original), sourceVersion);
  assert.deepEqual([blueprint.id, blueprint.type, blueprint.biome, blueprint.size, blueprint.bounds], [canonicalId, 'healers-house', 'temperate', 'medium', [22, 10, 22]]);
  const space = kind => blueprint.spaces.find(row => row.kind === kind), cell = point => point.map(Math.floor);
  assert.deepEqual([cell(gardenCourtWard.course[0]), cell(gardenCourtWard.course.at(-1))], [space('waiting').access, space('treatment').access]);
  assert.ok(space('treatment').footprint.some(at => at.join() === [workday.publicCell[0], workday.publicCell[2]].join()));
  assert.deepEqual(blueprint.openings.find(({ at }) => at.join() === '9,2,6'), { kind: 'door', at: [9, 2, 6], facing: 'east', plannedClosure: 'pack2:020' });
  assert.deepEqual([sha(JSON.stringify(contract)), contract.orientations], [source.placementContractSha256, [0]]);
  assert.equal((await publishedCatalog()).get(canonicalId).sourceVersion, null);
});

for (const name of ['alderreach', 'willowford']) test('at ordinary ' + name + ' the stock healer works a full shift, treats a real goblin wound once, and the save reopens exactly', async t => {
  const game = await openTown(t, await unpack('garden-court-temperate-towns/' + name + '-pair.json.gz', evidence)), [inWard, atWaiting] = workday.intents.rest;
  assert.equal((await game.open(await publishedCatalog())).town, null, 'An unapproved infirmary must stay closed');

  await game.open(catalogOf(townRow));
  assert.deepEqual([game.town.citizens.map(({ id }) => id), game.town.isTradeAvailable(), game.healer.registrationRevision, game.healer.placementRevision],
    [[game.scope.site + ':garden-court-infirmary:healer'], false, 1, 1]);
  game.stand(workday.publicCell);
  assert.equal(game.ward.observe(), null, 'Nobody treats before the healer arrives');
  assert.ok(await game.run(() => game.status().intent === inWard));

  // A stock goblin attacks by itself. The patient is outside the ward while it does.
  game.stand([15, 2, 6]);
  const goblin = game.mobs.engine.spawn('goblin', game.at([16, 2, 6]).map((value, axis) => value + (axis === 1 ? 0 : .5)));
  assert.ok(goblin && await game.run(() => game.ward.health.project().health < 100, 30));
  game.mobs.engine.transition(goblin, 'removed');
  await game.run(() => false, 1);
  assert.equal(game.ward.health.project().health, 93);
  assert.deepEqual(await game.ward.treat(), { ok: false, reason: 'healer-unavailable' });

  game.stand([7, 2, 6]);
  assert.ok(await game.run(() => game.status().intent === inWard));
  assert.deepEqual([game.ward.observe(), game.town.observe()], [null, null], 'One cell away there is no treatment');
  game.stand(workday.publicCell);
  assert.ok(await game.run(() => game.ward.observe()));
  const { placement, ...treatment } = game.ward.observe();
  assert.deepEqual([treatment.clinic, treatment.healerId, treatment.point, game.town.observe().label], [canonicalId, game.healer.id, game.at(workday.publicCell), 'Garden-Court Infirmary']);
  const aid = await game.ward.treat(), healed = JSON.parse(aid.receipt.outcome);
  assert.deepEqual([aid.ok, aid.receipt.request.source, healed.kind, healed.healthBefore, healed.healthAfter], [true, 'civ:garden-court-aid', 'heal', 93, 100]);
  assert.deepEqual(await game.ward.treat(), { ok: false, reason: 'full-health' });

  // The healer finishes the shift once the patient leaves, and the saved day resumes in a fresh session.
  game.stand([15, 2, 6]);
  assert.ok(await game.run(() => game.status().intent === atWaiting));
  const { position } = game.status().actor, home = game.at(gardenCourtWard.course[0]);
  assert.ok(game.status().actor.grounded && Math.hypot(position[0] - home[0], position[2] - home[2]) < .18);
  assert.equal(game.mobs.saveCitizen(), true);
  const bytes = [...game.values];
  await game.open(catalogOf(townRow));
  assert.deepEqual([[...game.values], game.ward.health.project().health, game.healer.createWorkday().restored, game.healer.createWorkday().start], [bytes, 100, true, position]);
  game.stand(workday.publicCell);
  assert.ok(await game.run(() => game.ward.observe()));
  assert.deepEqual(await game.ward.treat(), { ok: false, reason: 'full-health' });
});

test('any other source, class, contract, site, road, door, floor or fixture is refused before a healer is registered', async t => {
  const game = await openTown(t, await unpack('garden-court-temperate-towns/alderreach-pair.json.gz', evidence));
  await game.open(catalogOf(townRow));
  const { world, plot, roads, scope, indexedDB } = game, isCurrent = () => true;
  const { receipt: placement, paving, placementSha256, pavedStageSha256 } = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent, includePaving: true });
  const receipts = { scope, placement, paving, placementSha256, pavedStageSha256 }, good = { world, receipts, roads, catalog: catalogOf(townRow), isCurrent };
  assert.deepEqual(await readOrdinaryGardenCourtCustody(good), { plot, placementSha256, pavedStageSha256 });
  const row = change => ({ catalog: catalogOf({ ...townRow, ...change }) }), held = change => ({ receipts: { ...receipts, ...change } });
  for (const [why, change] of Object.entries({
    'no catalog': { catalog: null }, 'another version': row({ sourceVersion: '0'.repeat(64) }), 'a City-only approval': row({ settlements: ['city'] }),
    'the Hazelspan turn': row({ placement: { ...contract, orientations: [2] } }), 'another category': row({ category: 'library' }),
    'the signed Hazelspan ward': held({ scope: { ...scope, site: 'civ:surface-v1:27193:-2:-4', seed: 27193 } }), 'another region': held({ scope: { ...scope, site: scope.site.replace(':2:-3', ':1:2') } }),
    'another placement': held({ placementSha256: pavedStageSha256 }), 'another road': held({ pavedStageSha256: placementSha256 }), 'a skipped revision': held({ paving: { ...paving, revision: 3 } }),
    'no road': { roads: [] }, 'a road that is not paved': { roads: [game.at([11, 1, 5]).join()] }, 'a closed session': { isCurrent: () => false },
  })) assert.equal(await readOrdinaryGardenCourtCustody({ ...good, ...change }), null, why);

  assert.ok(inspectOrdinaryGardenCourtRoute(world, plot));
  for (const changed of [{ ...plot, turns: 2 }, { ...plot, sourceVersion: '0'.repeat(64) }]) assert.equal(inspectOrdinaryGardenCourtRoute(world, changed), null);
  // The same real building with one thing changed.
  const altered = (cell, { block, leaf, fixture = true }) => { const here = (...at) => at.join() === game.at(cell).join(), methods = new Map(); return new Proxy(world, { get(target, name) {
    if (name === 'get' && block !== undefined) return (...at) => here(...at) ? block : target.get(...at);
    if (name === 'getPack2State' && leaf) return (...at) => { const state = target.getPack2State(...at); return state && here(...at) ? { ...state, ...leaf } : state; };
    if (name === 'manual14Layer' && !fixture) return { get: at => here(...at) ? null : target.manual14Layer.get(at), size: () => target.manual14Layer.size() };
    const value = Reflect.get(target, name, target);
    if (typeof value !== 'function') return value;
    if (!methods.has(name)) methods.set(name, value.bind(target));
    return methods.get(name);
  } }); };
  const unopened = { ...game.ports, indexedDB: { open() { throw Error('a refused healer reached registration'); } } };
  for (const [why, cell, change] of [['a closed inner door', [9, 2, 6], { leaf: { open: false } }], ['a turned leaf', [9, 3, 6], { leaf: { rotation: 0 } }], ['a blocked walk', [7, 2, 6], { block: BLOCK.STONE }],
    ['a missing floor', [6, 1, 6], { block: BLOCK.AIR }], ['a missing reception table', [10, 2, 2], { fixture: false }]]) {
    const other = altered(cell, change);
    assert.equal(inspectOrdinaryGardenCourtRoute(other, plot), null, why);
    assert.equal(await openOrdinaryGardenCourt({ ...unopened, getWorld: () => other }, receipts, { roads, catalog: catalogOf(townRow) }), null, why);
  }
});

test('Twin-Wing still opens at its own admitted Town exactly as before', async t => {
  const game = await openTown(t, await unpack('athenaeum-temperate-towns-266/artifacts/b4d362c2874079bd2ec6a9eb25c662e4162036f093ea0086da752f5c452b0309', evidence));
  await game.open(await publishedCatalog());
  assert.deepEqual([Object.keys(game.town).sort(), game.town.citizens.map(({ id }) => id), game.town.isTradeAvailable(), game.town.observe()],
    [['citizens', 'isCurrent', 'isTradeAvailable', 'observe', 'site'], [game.scope.site + ':twin-wing-athenaeum:librarian'], false, null]);
  game.stand([20, 2, 6]);
  assert.ok(await game.run(() => game.town.observe()));
  assert.equal(game.town.observe().service, 'library-visit');
});
