import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { inspectVillageWorkplaces, openVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { forestLumberyardWorkday as contract } from '../src/civilization/original-forest-lumberyard.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { prepareTownRoadPlacement } from '../src/civilization/road-placement.mjs';
import { inspectCombinedVillagePlacement, recoverReviewedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../src/civilization/village-connection.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { createM7MobCollisionReader } from '../src/mobs/ecosystem-world-geometry.mjs';
import { MobEngine } from '../src/mobs/engine.mjs';
import { createWorldQuery } from '../src/mobs/world-query.mjs';
import { waterImmersion } from '../src/physics.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const started = performance.now();
const evidence = new URL('../docs/developer-checkpoints/evidence/', import.meta.url);
const read = path => readFile(new URL(path, evidence));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [placementBytes, movement, circulation] = await Promise.all([
  read('2026-12-13/v932-business-original-forest-lumberyard-27206_-2_9-stage.json.gz'),
  read('2026-12-14/original-forest-lumberyard-citizen-route-v1036-native.json'),
  read('2026-12-13/v932-business-original-forest-lumberyard-27206_-2_9-native-routes.json'),
]);
const placement = gunzipSync(placementBytes).toString(), scope = villagePlacementStageScope(placement);
const routeWitness = JSON.parse(movement), entranceWitness = JSON.parse(circulation);
const placementSha256 = sha(placement);
assert.equal(placementSha256, 'cae67995b60b55704f86aa63d12b3e066825ab947405df5b7454177219f34760');
assert.deepEqual([scope, placementSha256], [routeWitness.scope, routeWitness.stageSha256]);
assert.deepEqual([scope, placementSha256], [entranceWitness.scope, entranceWitness.stageSha256]);
const { stage } = openVillagePlacementStage(placement, scope);
const [plot] = stage.plots;
assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.turns], [contract.canonicalId, contract.sourceVersion, contract.turns]);
const { seed, generator } = scope, biome = 'enchanted-forest', choice = planM2WorldChoice(String(seed));

function reopen(storage) {
  const { world, source } = openM2World(storage, choice);
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  return world;
}

const staged = storageForVillageImage(seed, stage.staged);
const founded = reopen(staged);
const [lane] = inspectVillageWorkplaces(founded, stage.plots, [contract]);
assert.deepEqual(lane.route, routeWitness.workdays[0].route);
assert.deepEqual(inspectVillageWorkplaces(founded, [{ ...plot, turns: 1 }], [contract]), []);
assert.deepEqual(inspectVillageWorkplaces(founded, [{ ...plot, sourceVersion: '0'.repeat(64) }], [contract]), []);
const site = discoverProceduralSettlementSite(founded, -2, 9);
assert.deepEqual([site.id, site.biome, site.classification], [scope.site, biome, 'town']);
const [left, , north] = plot.origin;
const [start, ...ramp] = entranceWitness.exterior.path;
const reserved = (x, z) => (x >= left && x < left + contract.extents.x && z >= north && z < north + contract.extents.z) ||
  ramp.some(([px, , pz]) => px === x && pz === z);
// Keep the original steep ramp intact and pave a short grounded approach outside it.
let road, connection;
for (const [dx, dz] of [[0, 1], [-1, 0], [1, 0]]) {
  const x = start[0] + dx * 6, z = start[2] + dz * 6;
  const bearing = readSettlementPlotBearing(founded, x, z, biome);
  if (!bearing || bearing.water) continue;
  const link = findVillageConnection(founded, site, start, [x, bearing.topY + 1, z], reserved);
  if (!link?.forward.ok || !link.reverse.ok) continue;
  road = prepareTownRoadPlacement({ getWorld: () => founded, storage: staged, site, plots: stage.plots,
    routes: [link.route], reserved, retainNaturalApproaches: true, verifyNavigation: true });
  if (road.ok) {
    connection = link.route;
    break;
  }
}
assert.ok(road?.ok, JSON.stringify(road));
assert.ok(consecutiveVillageRoadStages(placement, road.record, scope));

const values = new Map();
const rawStorage = {
  get length() { return values.size; }, key: i => [...values.keys()][i] ?? null,
  getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
  removeItem: key => values.delete(key),
};
const storage = storageForVillageImage(seed, stage.before, mountainV8Storage(rawStorage));
const { indexedDB } = nativeJournalDatabases();
const locks = { request(name, options, run) { return run({ name, mode: options.mode }); } };
Object.defineProperty(navigator, 'locks', { value: locks });
const verifyWriteAuthority = candidate => candidate.seed === seed && candidate.generator === generator && candidate.isolated === true;
const host = { storage: rawStorage, indexedDB, verifyWriteAuthority };
const draft = await withVillagePlacementOwner({ ...host, scope, isolated: true }, owner =>
  owner.prepare(placement, { pavingRecord: road.record }));
assert.equal(draft.state, 'prior');
const recovered = await recoverReviewedVillagePlacement({ ...host, seed, generator,
  verifyReview: row => row.record === placement && row.scope.site === scope.site });
assert.ok(recovered.ok);
const storesBeforeWork = [...values];
let world = reopen(storage);
const ports = {
  indexedDB, storage, locks, getWorld: () => world, isCurrent: () => true, canTrade: () => true,
  readPlayer: () => null, readCitizen: () => null,
};
const receipts = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, includePaving: true, isCurrent: () => true });
assert.deepEqual([receipts.placementSha256, receipts.pavedStageSha256], [placementSha256, sha(road.record)]);
const receiving = { scope, placement: receipts.receipt, placementSha256: '0'.repeat(64) };
assert.deepEqual(await openVillageWorkplaces(ports, receiving, { biome, contracts: [contract] }), []);

const active = await openOrdinarySettlement(ports, scope);
const [citizen] = active.citizens;
const citizenId = scope.site + ':' + contract.key + ':' + contract.occupation;
assert.deepEqual(active.citizens.map(row => row.id), [citizenId]);
assert.equal(active.isTradeAvailable(), false);
const walk = citizen.createWorkday();
const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
  observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
const engine = new MobEngine(query, seed, { resolveSpecies: () => citizen.species });
const actorId = engine.spawn(citizen.species.id, walk.start);
const intents = new Set();
let frames = 0;
for (; frames < 2800 && !contract.intents.rest.every(intent => intents.has(intent)); frames++) {
  engine.advance(1 / 60, actor => walk.command(actor, 1 / 60, () => true), actorId);
  assert.equal(engine.get(actorId)?.grounded, true);
  intents.add(walk.intent);
}
assert.ok(contract.intents.rest.every(intent => intents.has(intent)), JSON.stringify([...intents]));
const movementSnapshot = walk.snapshot(engine.get(actorId).position);
assert.ok(citizen.saveWorkday(movementSnapshot));

const changedAnchor = [19, 2, 5].map((coordinate, axis) => coordinate + plot.origin[axis]);
assert.equal(world.get(...changedAnchor), BLOCK.WOOD);
assert.ok(world.set(...changedAnchor, BLOCK.AIR));
assert.equal(citizen.isCurrent(), false);
assert.deepEqual(inspectVillageWorkplaces(world, [plot], [contract]), []);
world = reopen(storage);
const cold = await openOrdinarySettlement(ports, scope);
const [restored] = cold.citizens;
assert.deepEqual([restored.id, restored.registrationRevision, restored.placementRevision],
  [citizen.id, citizen.registrationRevision, citizen.placementRevision]);
const coldWorkday = restored.createWorkday();
assert.ok(coldWorkday.restored);
assert.deepEqual(coldWorkday.snapshot(coldWorkday.start), movementSnapshot);
assert.deepEqual(storesBeforeWork, storesBeforeWork.map(([key]) => [key, values.get(key)]));
console.log(JSON.stringify({ scope, plot, placementSha256, pavingSha256: sha(road.record), connection, citizenId, frames,
  intents: [...intents], movementSnapshot, registrationRevision: citizen.registrationRevision,
  placementRevision: citizen.placementRevision, sameColdWorkday: true, originalStoreBytesPreserved: true,
  installed: false, productionQualified: false, milliseconds: Math.round(performance.now() - started) }));
