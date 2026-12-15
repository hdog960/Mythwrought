import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { decodeManual14ExpandedDocument } from '../src/builder-assets/manual14-expanded-documents.mjs';
import { openManual14ExpandedStore, prepareManual14Expansion } from '../src/builder-assets/manual14-expanded-store.mjs';
import { prepareCombinedSettlementRoad } from '../src/civilization/combined-settlement-region.mjs';
import { openManual14ConstructionWorldStorage } from '../src/civilization/manual14-construction-world-storage.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave, writeReviewedVillageSave }
  from '../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, encodeVillagePlacementStage, openVillagePlacementStage }
  from '../src/civilization/placement-stage.mjs';
import { writeStagedVillagePaving } from '../src/civilization/road-placement.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite } from '../src/civilization/site-discovery.mjs';
import { hasWalkableSettlementEntrance, verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { surveyHearthVillagePlot } from '../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK } from '../src/voxel.mjs';

const started = performance.now();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const scope = { seed: 167826651, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:167826651:9:8' };
const { seed, generator } = scope;
const choice = planM2WorldChoice(String(seed));
const pin = '29b522fed7503c16f9c05ee64a3aec13c7372cdfaee849d475f8353965583542';
const canonicalId = 'r1:house:mountain:small:001';
const origin = [7350, 17, 6460];
const legacyOptions = { includePack3: false, allowCompactPack1: true };
const resolver = { resolveSource: () => assert.fail('This original round trip uses placed Manual 1/4 rows') };
const locks = { request: (name, { mode }, run) => run({ name, mode }) };
const assertStage = (result, expected) => assert.equal(result.state, expected, JSON.stringify(result));
const raw = (storage, image) => readVillagePlacementSave(storage, seed, {
  includePack3: Object.hasOwn(image, 'pack3'), includeConstructionFence: Object.hasOwn(image, 'constructionFence'),
});

const signedFile = await readFile(new URL('screeledge-craggrove-v120-native/native-stage-pair.json.gz', evidence));
assert.equal(hash(signedFile), '485cded643a14ce5e4aad96ff00741a314cddc68e87ec7772d0591b1a22f3d00');
const { placement: exactPrior } = JSON.parse(gunzipSync(signedFile));
const { stage: signed } = openVillagePlacementStage(exactPrior, scope);
const storage = draftVillagePlacementStorage(seed, signed.before);
const { world, source } = openM2World(storage, choice);
assert.equal(source, 'primary');
mountSettlementConstruction(world, storage, { ...legacyOptions, includePack3: true });
const site = discoverProceduralSettlementSite(world, 9, 8);
assert.deepEqual([site.id, site.classification, site.biome], [scope.site, 'village', 'mountain']);
const assets = new URL('../assets/civilization/', import.meta.url);
const catalogURL = new URL('http://localhost/assets/civilization/');
const { catalog, buildHearthsDoorSuccessor } = await openOrdinaryDesertProduction({
  assets: catalogURL,
  async fetcher(url) {
    return new Response(await readFile(new URL(new URL(url).pathname.slice(catalogURL.pathname.length), assets)));
  },
});
const entry = catalog.get(canonicalId);
assert.equal(entry.sourceVersion, pin);
const blueprint = await catalog.inspectBlueprint(canonicalId, pin);
assert.equal(hash(JSON.stringify(blueprint)), pin);
const contract = entry.placement;
const [width, , depth] = contract.dimensions;
const plan = (_contract, pose, terrain) => catalog.planPlacement(canonicalId,
  { ...pose, settlement: site.classification, version: pin }, terrain);
const [x, y, z] = origin;
const terrain = {
  centers: [[x + Math.floor(width / 2), y + 1, z + Math.floor(depth / 2)]],
  radius: 1, stride: 1, supportApproach: true, detourApproach: true, adaptFootprintTerrain: true,
  screenFoundation: (px, pz, turns) => px === x && pz === z && turns === 0 ? undefined : 'other-pose',
};
const { candidate, refusals } = surveyHearthVillagePlot(world, site, contract, plan, terrain);
assert.ok(candidate, JSON.stringify(refusals));
assert.deepEqual(candidate.plan.origin, origin);
assert.equal(candidate.footprintCuts.length, 22);
const route = Array.from({ length: 7 }, (_, index) => [7355, 17, 6455 - index]);
const survey = { site, plots: [{ contract, candidate, ...terrain }], links: [route],
  isCurrent: () => signed.before.base[0] === JSON.stringify(world.save()) &&
    signed.before.base[0] === raw(storage, signed.before).base[0] };
const materializer = await prepareSettlementMaterializer({ world, survey, catalog, buildHearthsDoorSuccessor });
const legacy = await materializer.stageForWorld(storage, { resolveManual14Source: resolver.resolveSource });
assert.ok(legacy.ok, legacy.state);
const archivedLegacy = gunzipSync(await readFile(new URL('craggrove-original-house-bounded-footprint-stage.json.gz', evidence))).toString();
assert.equal(hash(archivedLegacy), '970230cc1ab56fbf2cf8abdd5145cec770b241e729b9f56e404239c20f5055c6');
assert.equal(legacy.record, archivedLegacy, 'The default materializer preserves the historical original placement bytes');
const legacyStage = openVillagePlacementStage(legacy.record, scope).stage;

let readback;
const expanded = await materializer.stageExpanded(storage, resolver, result => { readback = result; });
assert.ok(expanded.ok, JSON.stringify(expanded));
assert.deepEqual(raw(storage, signed.before), signed.before);
assert.equal(JSON.parse(expanded.record).version, 12);
const { stage: placing } = openVillagePlacementStage(expanded.record, scope);
assert.ok(placing);
assert.deepEqual(placing.plots, legacyStage.plots);
for (const owner of ['base', 'profile', 'pack2', 'pack3', 'pack5']) {
  assert.deepEqual(placing.before[owner], legacyStage.before[owner], owner);
  assert.deepEqual(placing.staged[owner], legacyStage.staged[owner], owner);
}
const [primary, previousGood] = placing.staged.manual14;
assert.deepEqual([primary, previousGood].map(bytes => decodeManual14ExpandedDocument(bytes, scope).revision), [1, 0]);
assert.equal(placing.before.constructionFence[0], null);
const originalRows = JSON.parse(legacyStage.staged.manual14[0]).entries;
assert.ok(originalRows.length > 0);
assert.equal(readback.expandedManual14Store.view.count, originalRows.length);
for (const original of originalRows) assert.deepEqual(readback.expandedManual14Store.view.readRow(original.at), original);

const road = prepareCombinedSettlementRoad({ ...expanded, survey, verifyNavigation: true }, readback);
assert.ok(road.ok, JSON.stringify(road));
assert.equal(JSON.parse(road.record).version, 12);
assert.ok(consecutiveVillageRoadStages(expanded.record, road.record, scope));
const { stage: paving } = openVillagePlacementStage(road.record, scope);
assert.deepEqual(paving.before, placing.staged);
assert.equal(paving.road.length, 5);
for (const owner of ['profile', 'manual14', 'constructionFence', 'pack3', 'pack5'])
  assert.deepEqual(paving.staged[owner], placing.staged[owner], owner);
assert.deepEqual(raw(storage, signed.before), signed.before);

const ownerOptions = disk => ({ storage: disk, scope, isolated: false, locks,
  verifyWriteAuthority: identity => identity.seed === seed && identity.generator === generator && identity.site === scope.site });
const disk = draftVillagePlacementStorage(seed, placing.before);
await withVillagePlacementOwner(ownerOptions(disk), async owner => {
  assertStage(await owner.prepare(expanded.record, { pavingRecord: road.record }), 'prior');
  assertStage(await owner.apply(port => assert.equal(writeReviewedVillageSave(port, placing), true)), 'staged');
});
assert.deepEqual(raw(disk, placing.staged), placing.staged);

const pavedDisk = draftVillagePlacementStorage(seed, raw(disk, placing.staged));
await withVillagePlacementOwner(ownerOptions(pavedDisk), async owner => {
  assertStage(await owner.prepare(road.record), 'prior');
  assertStage(await owner.apply(port => writeStagedVillagePaving(port, scope, road.record)), 'staged');
});
assert.deepEqual(raw(pavedDisk, paving.staged), paving.staged);
const coldDisk = draftVillagePlacementStorage(seed, raw(pavedDisk, paving.staged));
assert.throws(() => openM2World(coldDisk, choice), /Authored terrain source does not match/);
const coldStore = await openManual14ExpandedStore(coldDisk, { seed, generator, ...resolver });
assert.equal(coldStore.state, 'current');
assert.equal(coldStore.view.raw, primary);
const coldPort = openManual14ConstructionWorldStorage(coldDisk, {
  seed, generator, constructionFence: paving.staged.constructionFence[0], manual14: paving.staged.manual14,
});
const cold = openM2World(coldPort, choice);
assert.equal(cold.source, 'primary');
mountSettlementConstruction(cold.world, coldPort, { ...legacyOptions, includePack3: Object.hasOwn(paving.staged, 'pack3'),
  expandedManual14Store: coldStore });
assert.ok(hasWalkableSettlementEntrance(cold.world, candidate));
assert.deepEqual(verifyPavedVillageConnections(cold.world, [route]), { ok: true });
for (const original of originalRows) assert.deepEqual(coldStore.view.readRow(original.at), original);
for (const { at } of paving.road) assert.equal(cold.world.get(...at), VILLAGE_ROAD_PAVING_ID);
assert.deepEqual(raw(coldDisk, paving.staged), paving.staged);

// Start with a fenced save that already contains a verified live construction edit.
// Reuse this same approved house because the separate signed bath is a restricted source.
const migratedDisk = draftVillagePlacementStorage(seed, placing.before);
const baseline = await prepareManual14Expansion(migratedDisk, scope);
const converted = { ...placing.before, constructionFence: [baseline.staged.fence],
  manual14: [baseline.staged.primary, baseline.staged.previousGood] };
const conversion = encodeVillagePlacementStage({ ...scope, plans: placing.plots, before: placing.before, staged: converted });
await withVillagePlacementOwner(ownerOptions(migratedDisk), async owner => {
  assertStage(await owner.prepare(conversion), 'prior');
  const { stage } = openVillagePlacementStage(conversion, scope);
  assertStage(await owner.apply(port => assert.equal(writeReviewedVillageSave(port, stage), true)), 'staged');
});
const priorDisk = draftVillagePlacementStorage(seed, raw(migratedDisk, converted));
const priorStore = await openManual14ExpandedStore(priorDisk, { seed, generator, ...resolver, hasWriteAuthority: () => true });
assert.equal(priorStore.state, 'current');
const priorPort = openManual14ConstructionWorldStorage(priorDisk, {
  seed, generator, constructionFence: converted.constructionFence[0], manual14: converted.manual14,
});
const prior = openM2World(priorPort, choice);
assert.equal(prior.source, 'primary');
const priorLayers = mountSettlementConstruction(prior.world, priorPort, { ...legacyOptions, includePack3: true,
  expandedManual14Store: priorStore });
const editAt = Array.from({ length: 21 }, (_, index) => [7328, 32 - index, 6448]).find(([px, py, pz]) =>
  prior.world.get(px, py, pz) === BLOCK.AIR && prior.world.get(px, py - 1, pz) !== BLOCK.AIR);
assert.ok(editAt);
const edit = { asset: 'pack1:002', numericId: 10, at: editAt, orientation: 0, variant: 'lower' };
const edited = priorLayers.manual14.placeMany([edit]);
assert.ok(edited.ok, edited.reason);
const priorImage = raw(priorDisk, converted);
assert.deepEqual(priorImage.manual14.map(bytes => decodeManual14ExpandedDocument(bytes, scope).revision), [1, 0]);
assert.deepEqual(priorStore.view.readRow(editAt), edit);
const priorSurvey = { ...survey, isCurrent: () => priorImage.base[0] === JSON.stringify(prior.world.save()) &&
  priorImage.manual14[0] === priorStore.view.raw };
const subsequent = await prepareSettlementMaterializer({ world: prior.world, survey: priorSurvey, catalog, buildHearthsDoorSuccessor });
let nextReadback;
const continued = await subsequent.stageForWorld(priorDisk, { manual14Expansion: resolver }, result => { nextReadback = result; });
assert.ok(continued.ok, JSON.stringify(continued));
const { stage: next } = openVillagePlacementStage(continued.record, scope);
assert.deepEqual(next.before, priorImage);
assert.deepEqual(next.staged.constructionFence, priorImage.constructionFence);
assert.equal(next.staged.manual14[1], priorImage.manual14[0]);
assert.deepEqual(next.staged.manual14.map(bytes => decodeManual14ExpandedDocument(bytes, scope).revision), [2, 1]);
assert.equal(nextReadback.expandedManual14Store.view.count, originalRows.length + 1);
assert.deepEqual(nextReadback.expandedManual14Store.view.readRow(editAt), edit);
for (const original of originalRows) assert.deepEqual(nextReadback.expandedManual14Store.view.readRow(original.at), original);
assert.deepEqual(raw(priorDisk, converted), priorImage);
await withVillagePlacementOwner(ownerOptions(priorDisk), async owner => {
  assertStage(await owner.prepare(continued.record), 'prior');
  assertStage(await owner.apply(port => assert.equal(writeReviewedVillageSave(port, next), true)), 'staged');
});
const nextColdDisk = draftVillagePlacementStorage(seed, raw(priorDisk, next.staged));
assert.deepEqual(raw(nextColdDisk, next.staged), next.staged);
const nextColdStore = await openManual14ExpandedStore(nextColdDisk, { seed, generator, ...resolver });
assert.equal(nextColdStore.state, 'current');
assert.equal(nextColdStore.view.revision, 2);
assert.deepEqual(nextColdStore.view.readRow(editAt), edit);

console.log(JSON.stringify({
  scope, canonicalId, version: pin, origin, legacyPlacement: hash(legacy.record),
  expandedPlacement: hash(expanded.record), expandedPaving: hash(road.record),
  expandedRecordBytes: [Buffer.byteLength(expanded.record), Buffer.byteLength(road.record)],
  constructionBytes: [primary, previousGood].map(raw => Buffer.byteLength(raw)),
  manual14Rows: originalRows.length, pavers: paving.road.length,
  existingConstruction: { placement: hash(continued.record), editAt, retainedRevision: 1, stagedRevision: 2 },
  elapsedMs: Math.round(performance.now() - started),
}));
