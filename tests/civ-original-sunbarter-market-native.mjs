import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { inspectVillageWorkplaces, openVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { hasOriginalSunbarterMarket, sunbarterMarketWorkdays } from '../src/civilization/original-sunbarter-market.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementSiteWorldId, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { prepareCityRoadPlacement } from '../src/civilization/road-placement.mjs';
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
import { runtimeSectionForY } from '../src/world-height.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const [output, stageOnly, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length && (stageOnly === undefined || stageOnly === '--prepare-stages'),
  'Pass a new native report, or a new gzip fixture with --prepare-stages');
const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const [placementRaw, exactRoutes, exactTerrain] = await Promise.all([
  readFile(new URL('original-sunbarter-v1276-city-current-stalls-native.stage.json.gz', evidence)),
  readFile(new URL('original-sunbarter-v1276-city-stock-route-native.json', evidence)),
  readFile(new URL('original-sunbarter-v1276-city-current-stalls-native.json', evidence)),
]);
const placement = gunzipSync(placementRaw).toString();
const scope = villagePlacementStageScope(placement);
const { seed, generator } = scope;
const { stage } = openVillagePlacementStage(placement, scope);
const [plot] = stage.plots;
const routeWitness = JSON.parse(exactRoutes);
assert.deepEqual([scope, plot, sha(placement), sha(exactRoutes)], [routeWitness.scope, routeWitness.plot,
  'e4abb4dabd7e6bd3245b4599b71c0ee679a027e31a66de47dd3df9c8be5796b3',
  '1a166b1541864efa63f3cc811af58ea548139d7b700678e70fb5dde0641afbba']);
assert.ok(hasOriginalSunbarterMarket(plot));
assert.equal(hasOriginalSunbarterMarket({ ...plot, turns: 0 }), false);
assert.equal(hasOriginalSunbarterMarket({ ...plot, sourceVersion: '0'.repeat(64) }), false);
for (let i = 0; i < sunbarterMarketWorkdays.length; i++) {
  const contract = sunbarterMarketWorkdays[i], witness = routeWitness.stalls[i];
  assert.deepEqual([contract.stall, contract.floor, contract.publicCell, contract.route, contract.fixtures],
    [witness.visitor.name, witness.visitor.floor, witness.visitor.cell, witness.localRoute, witness.fixtures]);
}

const choice = planM2WorldChoice(String(seed));
function reopen(storage) {
  const { source, world } = openM2World(storage, choice);
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  return world;
}
const stagedStore = storageForVillageImage(seed, stage.staged);
const mounted = reopen(stagedStore), sourceSite = JSON.parse(exactTerrain).rows[0];
const site = discoverProceduralSettlementSite(mounted, 3, -1);
const { bearingSamples: builtBearingSamples, ...builtSite } = site;
const { bearingSamples: naturalBearingSamples, ...naturalSite } = sourceSite.site;
assert.deepEqual(builtSite, naturalSite);
assert.deepEqual([naturalBearingSamples, builtBearingSamples], [25, 23]);
const offices = inspectVillageWorkplaces(mounted, [plot], sunbarterMarketWorkdays);
assert.equal(offices.length, 2);
const approach = sourceSite.results[0].tested[0].approach;
const [left, , north] = plot.origin;
const { x: localWidth, z: localDepth } = sunbarterMarketWorkdays[0].extents;
const start = approach.at(-1);
const reserve = (x, z) => (
  x >= left - 1 && x < left + localDepth + 1 && z >= north - 1 && z < north + localWidth + 1
) || approach.some(([px, , pz]) => x === px && z === pz);
let road;
for (const [dx, dz] of [[1, 0], [0, -1], [0, 1], [-1, 0]]) {
  const targetX = start[0] + dx * 6, targetZ = start[2] + dz * 6;
  const bearing = readSettlementPlotBearing(mounted, targetX, targetZ, site.biome);
  if (!bearing || bearing.water) continue;
  const link = findVillageConnection(mounted, site, start, [targetX, bearing.topY + 1, targetZ], reserve);
  if (!link?.forward.ok || !link.reverse.ok) continue;
  road = prepareCityRoadPlacement({ getWorld: () => mounted, storage: stagedStore, site, plots: stage.plots,
    routes: [link.route], reserved: reserve, retainNaturalApproaches: true, verifyNavigation: true });
  if (road.ok) break;
}
assert.ok(road?.ok, JSON.stringify(road));
const paving = road.record;
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
assert.equal(sha(paving), '0ccb4b68305bbe633e6b97a4c31cda39e4b54f99f3c86bd583e07469e9d10d24');
if (stageOnly) {
  await writeFile(output, gzipSync(JSON.stringify({ placement, paved: paving })), { flag: 'wx' });
  console.log(JSON.stringify({ scope, placementSha256: sha(placement), pavingSha256: sha(paving), fixtureOnly: true }));
  process.exit(0);
}

const values = new Map();
const rawStorage = {
  get length() { return values.size; }, key: i => [...values.keys()][i] ?? null,
  getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
  removeItem: key => values.delete(key),
};
const storage = storageForVillageImage(seed, stage.before, mountainV8Storage(rawStorage));
const registryKey = generation => JSON.stringify([villagePlacementSiteWorldId(scope), generator, generation]);
const registryKeys = sunbarterMarketWorkdays.map(contract => registryKey(contract.registryGeneration));
const forcedRefusals = [];
let denyEast = false;
const { indexedDB, databases } = nativeJournalDatabases({ abortPut(_name, store, key) {
  if (!denyEast || store !== GAMEPLAY_STORE || key !== registryKeys[1]) return false;
  forcedRefusals.push(key);
  return true;
} });
const locks = { request(name, options, run) { return run({ name, mode: options.mode }); } };
Object.defineProperty(navigator, 'locks', { value: locks });
const verifyWriteAuthority = candidate => candidate.seed === seed && candidate.generator === generator && candidate.isolated === true;
const host = { storage: rawStorage, indexedDB, verifyWriteAuthority };
const draft = await withVillagePlacementOwner({ ...host, scope, isolated: true }, owner =>
  owner.prepare(placement, { pavingRecord: paving }));
assert.equal(draft.state, 'prior');
const recovered = await recoverReviewedVillagePlacement({ ...host, seed, generator, verifyReview: row =>
  row.record === placement && row.scope.site === scope.site });
assert.ok(recovered.ok);
const originalStores = [...values];
let world = reopen(storage), customer;
const readbacks = new Map();
const ports = {
  indexedDB, storage, locks, getWorld: () => world, isCurrent: () => true, canTrade: () => true,
  readPlayer: () => customer, readCitizen: id => readbacks.get(id),
};
const receipts = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, includePaving: true, isCurrent: () => true });
assert.deepEqual([receipts.placementSha256, receipts.pavedStageSha256], [sha(placement), sha(paving)]);

const report = {
  scope, plot, placementSha256: sha(placement), pavementSha256: sha(paving), naturalBearingSamples, builtBearingSamples,
  initialWorkplaceIds: [], workers: [], nativeOnly: true, productionQualified: false, failures: [],
};

function registration(generation) {
  const key = JSON.stringify(registryKey(generation));
  const rows = [...databases.values()].flatMap(store => {
    const raw = store.get(GAMEPLAY_STORE)?.get(key);
    return raw ? [JSON.parse(raw)] : [];
  });
  assert.equal(rows.length, 1);
  return rows[0];
}

function verifyRegistration(generation, id, role) {
  const current = registration(generation);
  assert.equal(current.revision, 1);
  assert.equal(current.receipts.length, 1);
  assert.equal(current.receipts[0].claim, id);
  assert.deepEqual([JSON.parse(current.state).id, JSON.parse(current.state).occupation], [id, role]);
  return current;
}
function spawn(citizen) {
  const walk = citizen.createWorkday();
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
  const engine = new MobEngine(query, seed, { resolveSpecies: () => citizen.species });
  const actorId = engine.spawn(citizen.species.id, walk.start);
  function read() {
    const actor = engine.get(actorId);
    assert.ok(actor?.grounded);
    readbacks.set(citizen.id, { id: citizen.id, actor, intent: walk.intent,
      registrationRevision: citizen.registrationRevision, placementRevision: citizen.placementRevision });
    return actor;
  }
  read();
  return { walk, engine, read, actorId };
}

try {
  const expectedIds = sunbarterMarketWorkdays.map(({ key, occupation }) => scope.site + ':' + key + ':' + occupation);
  const receiving = { scope, placement: receipts.receipt, placementSha256: receipts.placementSha256 };
  assert.deepEqual(await openVillageWorkplaces(ports, { ...receiving, placementSha256: '0'.repeat(64) },
    { biome: 'desert', contracts: sunbarterMarketWorkdays }), []);
  denyEast = true;
  const partial = await openOrdinarySettlement(ports, scope);
  assert.ok(forcedRefusals.length);
  assert.deepEqual(partial.citizens.map(row => row.id), [expectedIds[0]]);
  const westBefore = verifyRegistration(sunbarterMarketWorkdays[0].registryGeneration, expectedIds[0], 'market-vendor');
  report.partialWriteRecovery = { persistedBeforeRetry: expectedIds[0], refusedBeforeRetry: expectedIds[1],
    forcedAbortedWrites: forcedRefusals.length, westReceiptSha256: sha(JSON.stringify(westBefore)) };

  denyEast = false;
  const city = await openOrdinarySettlement(ports, scope);
  report.initialWorkplaceIds = city.citizens.map(row => row.id);
  assert.deepEqual(report.initialWorkplaceIds, expectedIds);
  const before = sunbarterMarketWorkdays.map(({ registryGeneration }, index) =>
    verifyRegistration(registryGeneration, expectedIds[index], 'market-vendor'));
  assert.deepEqual(before[0], westBefore);
  report.registrySnapshots = before.map(row => ({ scope: JSON.parse(row.scope), revision: row.revision,
    claim: row.receipts[0].claim, sha256: sha(JSON.stringify(row)) }));

  const { registryGeneration: explicit, ...legacyGeometry } = sunbarterMarketWorkdays[0];
  assert.ok(explicit);
  const legacyKey = 'sunbarter-legacy-scope-control';
  const legacyGeneration = 'civ-desert-village-market-vendor';
  const [legacy] = await openVillageWorkplaces(ports, receiving,
    { biome: 'desert', contracts: [{ ...legacyGeometry, key: legacyKey }] });
  const legacyId = scope.site + ':' + legacyKey + ':market-vendor';
  assert.equal(legacy.citizen.id, legacyId);
  verifyRegistration(legacyGeneration, legacyId, 'market-vendor');
  report.legacyScopeControl = { generation: legacyGeneration, id: legacyId, role: 'market-vendor', revision: 1 };
  assert.equal(city.isTradeAvailable(), false);
  for (let i = 0; i < city.citizens.length; i++) {
    const citizen = city.citizens[i];
    const { contract, publicCell } = offices[i];
    const [x, feet, z] = publicCell;
    customer = { x: x + .5, feet, z: z + .5, onGround: true };
    const { walk, engine, read, actorId } = spawn(citizen);
    const seen = new Set();
    let visit = null, frame = 0;
    for (; frame < 2400 && !visit; frame++) {
      engine.advance(1 / 60, actor => walk.command(actor, 1 / 60, () => true), actorId);
      read();
      seen.add(walk.intent);
      if (walk.completedCycles > 0) visit = city.observe();
    }
    assert.ok(visit?.stall === contract.stall && frame > 0);
    assert.ok(contract.intents.rest.every(intent => seen.has(intent)));
    const snapshot = walk.snapshot(read().position);
    assert.ok(citizen.saveWorkday(snapshot));
    assert.equal(citizen.readCompletedCycles(), 1);
    const liveState = readbacks.get(citizen.id);
    readbacks.set(citizen.id, { ...liveState, registrationRevision: liveState.registrationRevision + 1 });
    assert.equal(city.observe(), null);
    readbacks.set(citizen.id, { ...liveState, placementRevision: liveState.placementRevision + 1 });
    assert.equal(city.observe(), null);
    readbacks.set(citizen.id, liveState);
    customer.onGround = false;
    assert.equal(city.observe(), null);
    customer.onGround = true;
    customer.x++;
    assert.equal(city.observe(), null);
    customer.x--;
    report.workers.push({ id: citizen.id, publicCell, reached: visit, groundedFrames: frame, completedCycles: 1, snapshot });
  }
  world = reopen(storage);
  readbacks.clear();
  assert.equal(city.observe(), null);
  const cold = await openOrdinarySettlement(ports, scope);
  assert.deepEqual(cold.citizens.map(row => row.id), expectedIds);
  for (let i = 0; i < cold.citizens.length; i++) {
    const citizen = cold.citizens[i], { contract, publicCell } = offices[i];
    const [x, feet, z] = publicCell;
    customer = { x: x + .5, feet, z: z + .5, onGround: true };
    const { walk } = spawn(citizen);
    assert.ok(walk.restored);
    assert.equal(citizen.readCompletedCycles(), 1);
    assert.equal(cold.observe()?.stall, contract.stall);
  }
  for (const [key, value] of originalStores) assert.equal(values.get(key), value);
  const after = sunbarterMarketWorkdays.map(({ registryGeneration }, index) =>
    verifyRegistration(registryGeneration, expectedIds[index], 'market-vendor'));
  assert.deepEqual(after, before);
  report.independentCold = true;
  report.registrationRowsByteIdenticalAfterCold = true;
  report.refusedStale = ['wrong placement reference', 'wrong worker registration revision', 'wrong worker placement revision',
    'airborne visitor', 'adjacent visitor', 'previous world'];
  report.originalOwnerBytesPreserved = true;
} catch (error) {
  report.failures.push(error.message);
  throw error;
} finally {
  report.elapsedMilliseconds = Math.round(performance.now() - began);
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
}
console.log(JSON.stringify({ workers: report.workers.map(row => row.id), cold: report.independentCold, elapsed: report.elapsedMilliseconds }));
