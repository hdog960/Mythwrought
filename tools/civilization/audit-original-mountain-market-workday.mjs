import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { originalStallMerchantId } from '../../src/civilization/market-stall-identity.mjs';
import { openOrdinarySettlement } from '../../src/civilization/ordinary-desert-village.mjs';
import { switchbackCliffOreWorkday as contract } from '../../src/civilization/original-mountain-market-workday.mjs';
import { withVillagePlacementOwner } from '../../src/civilization/placement-owner.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope }
  from '../../src/civilization/placement-stage.mjs';
import { prepareTownRoadPlacement } from '../../src/civilization/road-placement.mjs';
import { inspectCombinedVillagePlacement, recoverReviewedVillagePlacement } from '../../src/civilization/service-placement.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { mountainV8Storage } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { MobEngine } from '../../src/mobs/engine.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { waterImmersion } from '../../src/physics.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { nativeJournalDatabases } from '../../tests/helpers/duplicative-rpg-native-journal-db.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [builder, output, stages, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Supply original Builder checkout, new report, and optionally new native fixture');
const started = performance.now();
const sha = raw => createHash('sha256').update(raw).digest('hex');
const { canonicalId, sourceVersion, stall } = contract;
const artifacts = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const [historical, signed] = await Promise.all([
  readFile(new URL('original-mountain-markets-v1180-archive-pose-replay-native.json', artifacts)),
  readFile(new URL('original-switchback-market-v120-cliff-ore-placement.json.gz', artifacts)),
]);
const previous = JSON.parse(historical);
const [{ site: earlierSite, results }] = previous.rows;
const earlier = results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion).tested[0];
const witness = earlier.stalls.find(row => row.visitor.name === stall);
assert.deepEqual(witness.route.map(([x, y, z]) => [Math.floor(x), y, Math.floor(z)]), contract.route);
assert.deepEqual([witness.visitor.cell, witness.visitor.floor, witness.sourceAnchors.counter, witness.sourceAnchors.stock],
  [contract.publicCell, contract.floor, ...contract.fixtures.map(fixture => fixture.at)]);

const { seed, generator } = previous;
const scope = { site: earlierSite.id, seed, generator };
const placement = gunzipSync(signed).toString();
assert.deepEqual(villagePlacementStageScope(placement), scope);
assert.equal(sha(placement), earlier.stageSha256);
const { stage } = openVillagePlacementStage(placement, scope);
const [plot] = stage.plots;
assert.deepEqual(stage.plots, [{ canonicalId, sourceVersion, origin: earlier.origin, turns: earlier.turns }]);

const original = await openPinnedBuilderSources(builder);
const producer = original.sources.get(canonicalId);
assert.equal(original.git('rev-parse', original.builderHead + ':' + producer.sourcePath), producer.sourceBlob);
const blueprint = await original.inherited.inspectBlueprint(canonicalId, sourceVersion);
const payload = authenticatePinnedBlueprint(blueprint, producer);
const choice = planM2WorldChoice(String(seed));
const stagedStore = storageForVillageImage(seed, stage.staged);
const { world: mounted, source } = openM2World(stagedStore, choice);
assert.equal(source, 'primary');
assert.equal(mounted.base.generationProfile.generator, generator);
mountSettlementConstruction(mounted, stagedStore, { includePack3: true, allowCompactPack1: true });
const site = discoverProceduralSettlementSite(mounted, 0, -4);
assert.deepEqual(site, earlierSite);
const offices = inspectVillageWorkplaces(mounted, [plot], [contract]);
assert.deepEqual(offices.map(office => office.contract), [contract]);
assert.deepEqual(inspectVillageWorkplaces(mounted, [{ ...plot, sourceVersion: '0'.repeat(64) }], [contract]), []);
assert.deepEqual(inspectVillageWorkplaces(mounted, [{ ...plot, turns: 1 }], [contract]), []);

const [left, , north] = plot.origin;
const { x: width, z: depth } = contract.extents;
const start = earlier.approach.at(-1);
const reserve = (x, z) => x >= left - 1 && x < left + width + 1 && z >= north - 1 && z < north + depth + 1 ||
  earlier.approach.some(([px, , pz]) => x === px && z === pz);
let road;
for (const [dx, dz] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
  const targetX = start[0] + dx * 6, targetZ = start[2] + dz * 6;
  const bearing = readSettlementPlotBearing(mounted, targetX, targetZ, site.biome);
  if (!bearing || bearing.water) continue;
  const link = findVillageConnection(mounted, site, start, [targetX, bearing.topY + 1, targetZ], reserve);
  if (!link?.forward.ok || !link.reverse.ok) continue;
  road = prepareTownRoadPlacement({ getWorld: () => mounted, storage: stagedStore, site, plots: stage.plots,
    routes: [link.route], reserved: reserve, retainNaturalApproaches: true, verifyNavigation: true });
  if (road.ok) break;
}
assert.ok(road?.ok, JSON.stringify(road));
const paving = road.record;
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));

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
const pending = await withVillagePlacementOwner({ ...host, scope, isolated: true }, owner => owner.prepare(placement, { pavingRecord: paving }));
assert.equal(pending.state, 'prior');
const recovered = await recoverReviewedVillagePlacement({ ...host, seed, generator, verifyReview: draft =>
  draft.record === placement && draft.scope.site === scope.site });
assert.ok(recovered.ok, JSON.stringify(recovered));
const originalSave = JSON.stringify([...values]);
function reopen() {
  const open = openM2World(storage, choice);
  assert.equal(open.source, 'primary');
  mountSettlementConstruction(open.world, storage, { includePack3: true, allowCompactPack1: true });
  return open.world;
}
let active = reopen(), customer, actorRead;
const ports = { indexedDB, storage, getWorld: () => active, isCurrent: () => true, canTrade: () => true,
  readPlayer: () => customer, readCitizen: id => actorRead?.id === id ? actorRead : null };
const readPlacement = () => inspectCombinedVillagePlacement({ indexedDB, identity: scope, includePaving: true, isCurrent: () => true });
const receipt = await readPlacement();
assert.deepEqual([receipt.placementSha256, receipt.pavedStageSha256], [sha(placement), sha(paving)]);
let town = await openOrdinarySettlement(ports, scope);
const [citizen] = town.citizens;
assert.equal(town.citizens.length, 1);
assert.equal(citizen.id, scope.site + ':switchback-cliff-ore-counter:market-vendor');
assert.equal(typeof town.openCommerce, 'function');
assert.equal(town.isTradeAvailable(), false);
assert.equal(await town.openCommerce(), null);

const observer = offices[0].publicCell;
customer = { x: observer[0] + .5, feet: observer[1], z: observer[2] + .5, onGround: true };
const walk = citizen.createWorkday();
const query = createWorldQuery(createM7MobCollisionReader(active), { resident: () => true, sectionAt: runtimeSectionForY,
  observe: ([x, feet, z]) => ({ hazard: waterImmersion(active, { x, feet, z }) > 0 }) });
const engine = new MobEngine(query, seed, { resolveSpecies: () => citizen.species });
const actorId = engine.spawn(citizen.species.id, walk.start);
assert.ok(actorId && engine.get(actorId).grounded);
const stationary = new Set();
let first, frame = 0;
for (; frame < 1800 && !first; frame++) {
  engine.advance(1 / 60, actor => walk.command(actor, 1 / 60, () => true), actorId);
  const actor = engine.get(actorId);
  assert.ok(actor.grounded);
  if (contract.intents.rest.includes(walk.intent)) stationary.add(walk.intent);
  actorRead = { id: citizen.id, actor, intent: walk.intent, registrationRevision: citizen.registrationRevision,
    placementRevision: citizen.placementRevision };
  if (walk.completedCycles === 0) continue;
  first = town.observe();
}
assert.ok(first && frame > 0);
assert.deepEqual([...stationary], contract.intents.rest);
const merchantId = originalStallMerchantId(canonicalId, sourceVersion, stall);
assert.deepEqual([first.point, first.stall, first.merchantId, first.sourceVersion], [observer, stall, merchantId, sourceVersion]);
assert.ok(citizen.saveWorkday(walk.snapshot(engine.get(actorId).position)));
assert.equal(citizen.readCompletedCycles(), 1);
customer.onGround = false;
assert.equal(town.observe(), null);
customer.onGround = true;
customer.x++;
assert.equal(town.observe(), null);
customer.x--;
actorRead.intent = contract.intents.rest[1];
assert.equal(town.observe(), null);
actorRead.intent = contract.intents.rest[0];
assert.equal(town.observe().merchantId, merchantId);
assert.equal(town.isTradeAvailable(), true);
const oldWorld = active;
active = reopen();
assert.equal(town.observe(), null, 'A previous world cannot retain a live station');
town = await openOrdinarySettlement(ports, scope);
assert.notEqual(active, oldWorld);
const [coldCitizen] = town.citizens;
assert.equal(coldCitizen.readCompletedCycles(), 1);
const restored = coldCitizen.createWorkday();
assert.ok(restored.restored);
assert.equal(coldCitizen.id, citizen.id);
const coldQuery = createWorldQuery(createM7MobCollisionReader(active), { resident: () => true, sectionAt: runtimeSectionForY,
  observe: ([x, feet, z]) => ({ hazard: waterImmersion(active, { x, feet, z }) > 0 }) });
const coldEngine = new MobEngine(coldQuery, seed, { resolveSpecies: () => coldCitizen.species });
const coldActor = coldEngine.get(coldEngine.spawn(coldCitizen.species.id, restored.start));
assert.ok(coldActor?.grounded);
actorRead = { id: coldCitizen.id, actor: coldActor, intent: restored.intent,
  registrationRevision: coldCitizen.registrationRevision, placementRevision: coldCitizen.placementRevision };
assert.equal(town.observe().merchantId, merchantId);

const exactSave = Object.fromEntries(JSON.parse(originalSave));
for (const [key, value] of Object.entries(exactSave)) assert.equal(values.get(key), value);
const evidence = { scope, plot, historicalSha256: sha(historical), placement: sha(placement), paving: sha(paving),
  original: { builderHead: original.builderHead, builderTree: original.builderTree, sourcePath: producer.sourcePath, sourceBlob: producer.sourceBlob, payload },
  sourceImageSha256: sha(signed), counter: first, workday: { id: citizen.id, route: offices[0].route, intents: [...stationary], groundedFrames: frame, completedCycles: 1 },
  refused: ['wrong source version', 'wrong source turn', 'airborne visitor', 'adjacent visitor', 'worker off duty', 'stale world'],
  coldWorkday: { exactCitizen: true, completedCycles: 1, sameMerchantId: true, grounded: coldActor.grounded }, offerRegistered: false,
  ordinaryTownQualified: false, nativeMilliseconds: Math.round(performance.now() - started) };
await writeFile(output, JSON.stringify(evidence, null, 2) + '\n', { flag: 'wx' });
if (stages) await writeFile(stages, gzipSync(JSON.stringify({ placement: placement, paving: paving })), { flag: 'wx' });
console.log(JSON.stringify(evidence));
