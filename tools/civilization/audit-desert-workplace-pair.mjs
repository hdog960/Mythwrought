import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { prepareSurveyedRoadPlacement } from '../../src/civilization/combined-settlement-region.mjs';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection, hasWalkableSettlementEntrance, verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const [builder, intrinsicPath, terrainPath, barnPath, bathPath, output, ...options] = process.argv.slice(2);
const city = options.includes('--city'), transfers = options.filter(value => value !== '--city');
const [transfer] = transfers;
assert.ok(builder && intrinsicPath && terrainPath && barnPath && bathPath && output && transfers.length <= 1 &&
  options.length === transfers.length + Number(city),
  'Pass BUILDER INTRINSIC_REPORT TERRAIN_REPORT BARN_STAGE_PAIR BATH_STAGE_PAIR OUTPUT, optionally --city and a geometry transfer directory');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function read(path) {
  const bytes = await readFile(path);
  return { hash: sha(bytes), record: JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes) };
}
const start = performance.now();
const [intrinsic, terrain, ...pairs] = await Promise.all([intrinsicPath, terrainPath, barnPath, bathPath].map(read));
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const { createPlacementContract, planBuildingPlacement } = await import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')));
for (const { record } of [intrinsic, terrain]) assert.deepEqual([record.builderHead, record.builderTree], [builderHead, builderTree]);
const { seed, generator, site: { id, biome, classification }, saveUnchanged, hearthEvidenceSha256 } = terrain.record;
assert.deepEqual([biome, classification, saveUnchanged, hearthEvidenceSha256], ['desert', city ? 'city' : 'village', true, intrinsic.hash]);
const scope = { seed, generator, site: id };
const [regionX, regionZ] = id.split(':').slice(-2).map(Number);
const placed = pairs.map(({ record }) => {
  const { placement, paving } = record;
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const { stage } = openVillagePlacementStage(placement, scope);
  assert.equal(stage.plots.length, 1);
  const [plot] = stage.plots;
  const native = intrinsic.record.results.find(row => row.canonicalId === plot.canonicalId && row.sourceVersion === plot.sourceVersion);
  const scoped = terrain.record.results.find(row => row.canonicalId === plot.canonicalId && row.sourceVersion === plot.sourceVersion);
  assert.deepEqual([native.state, scoped.state, native.turns, scoped.accepted.origin, scoped.accepted.turns],
    ['native-compatible', 'native-placement', plot.turns, plot.origin, plot.turns]);
  assert.deepEqual([sha(placement), sha(paving)], [scoped.accepted.stageSha256, scoped.accepted.pavedStageSha256]);
  return { plot, native, scoped, before: stage.before };
});
assert.deepEqual(placed.map(({ native }) => native.workday.occupation), ['barn-worker', 'bath-attendant']);
assert.deepEqual(placed[0].before, placed[1].before);
const storage = storageForVillageImage(seed, placed[0].before);
const opened = openM2World(storage, planM2WorldChoice(String(seed))), { world } = opened;
assert.equal(opened.source, 'primary');
mountSettlementConstruction(world, storage, { allowCompactPack1: true });
const site = discoverProceduralSettlementSite(world, regionX, regionZ);
assert.deepEqual([site.id, site.classification], [scope.site, classification]);
const originalSave = JSON.stringify([world.save(), world.pack2Snapshot(), [...Array(storage.length).keys()].map(i => storage.getItem(storage.key(i)))]);
const buildings = await Promise.all(placed.map(async ({ plot, native, scoped }) => {
  const { canonicalId, sourceVersion, origin, turns } = plot;
  const source = sources.get(canonicalId);
  assert.deepEqual([source.version, source.sourcePath, source.sourceBlob], [sourceVersion, native.producer.path, native.producer.blob]);
  const { blueprint: authored, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
  const blueprint = authored.id === canonicalId ? authored : { ...authored, id: canonicalId };
  const overlay = buildReviewedHearthOverlay(blueprint, sourceVersion,
    { fixtureOverlays: { [canonicalId]: { sourceVersion, overrides: native.fixtureOverrides } } }, buildHearthsDoorSuccessor);
  const contract = createPlacementContract({ ...native.placement, orientations: [turns] });
  const [width, , depth] = contract.dimensions;
  const [xExtent, zExtent] = turns % 2 ? [depth, width] : [width, depth];
  const [x, y, z] = origin;
  const search = scanHearthPlot(world, site, contract, planBuildingPlacement, classification, {
    centers: [[x + Math.floor(xExtent / 2), y, z + Math.floor(zExtent / 2)]], radius: 1, stride: 1,
    supportApproach: true, detourApproach: true,
    screenFoundation: (a, b) => a === x && b === z ? undefined : 'different-retained-pose',
    acceptPlacement: ({ plan }) => plan.origin.every((point, axis) => point === origin[axis]) || 'changed-retained-pose',
  });
  let step = search.next();
  while (!step.done) step = search.next();
  const { candidate } = step.value;
  assert.ok(candidate, canonicalId + ': the retained pose refused');
  assert.deepEqual([candidate.plan.foundationCells, candidate.plan.entrances], [scoped.accepted.foundations, scoped.accepted.mountedEntrances]);
  return { candidate, plot, blueprint, overlay, native, scoped, archiveRead };
}));
const survey = { site, plots: buildings.map(({ candidate }) => ({ candidate })), isCurrent: () => true };
const writer = await prepareSettlementMaterializer({
  world, survey, catalog: { loadBlueprint: (id, { version }) => buildings.find(({ plot }) => plot.canonicalId === id && plot.sourceVersion === version)?.blueprint },
  buildHearthsDoorSuccessor: blueprint => buildings.find(row => row.blueprint === blueprint).overlay,
});
let readback;
const placedTogether = writer.stage(storage, value => { readback = value; });
assert.ok(placedTogether.ok && readback.reopened?.source === 'primary');
const built = readback.reopened.world;
mountSettlementConstruction(built, readback.storage, { allowCompactPack1: readback.allowCompactPack1 });
const [startRoad, endRoad] = buildings.map(({ candidate }) => candidate.approaches[0].at(-1));
const reservations = buildings.map(({ candidate }) => hearthPlotReservation(candidate));
const link = findVillageConnection(built, site, startRoad, endRoad, (x, z) => reservations.some(check => check(x, z)), { detourMargin: 32 });
const road = link?.forward.ok && link.reverse.ok && prepareSurveyedRoadPlacement({
  survey: { ...survey, links: [link.route] }, world: built, storage: readback.storage, retainNaturalApproaches: true, verifyNavigation: true,
}).plan;
const qualification = { scope, builderHead, builderTree, productionQualified: false, wholeSettlementQualified: false,
  ...(city && { classification }),
  installedWorkdaysVerified: false, status: 'joint-paving-refused', plots: buildings.map(({ plot }) => plot),
  intrinsicSha256: intrinsic.hash, terrainSha256: terrain.hash, retainedPairSha256s: pairs.map(({ hash }) => hash),
  archiveReads: buildings.filter(row => row.archiveRead).length, startRoad, endRoad,
};
if (road?.ok) {
  const { stage } = openVillagePlacementStage(road.record, scope);
  assert.ok(consecutiveVillageRoadStages(placedTogether.record, road.record, scope));
  const workdays = await inspectSavedVillageStage(road.record, cold => {
    assert.ok(buildings.every(({ candidate }) => hasWalkableSettlementEntrance(cold, candidate)));
    assert.ok(verifyPavedVillageConnections(cold, [link.route]).ok);
    const workers = inspectVillageWorkplaces(cold, stage.plots, buildings.map(({ native }) => native.workday.nativeBinding));
    assert.equal(workers.length, 2);
    return workers.map(({ contract, route, publicCell }) => {
      const { native, scoped } = buildings.find(({ plot }) => plot.canonicalId === contract.canonicalId);
      assert.deepEqual([route, publicCell], [scoped.accepted.interiors.route, scoped.accepted.interiors.publicCell]);
      const query = createWorldQuery(createM7MobCollisionReader(cold), { resident: () => true });
      const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === native.workday.appearance);
      const forward = walkResidentRoute(query, route, seed, species), reverse = walkResidentRoute(query, route.toReversed(), seed, species);
      assert.ok(forward.ok && reverse.ok);
      return { canonicalId: contract.canonicalId, publicCell, forward, reverse };
    });
  }, { allowCompactPack1: true });
  Object.assign(qualification, { status: 'joint-native-workdays-verified', placementSha256: sha(placedTogether.record),
    pavingSha256: sha(road.record), pavingCells: stage.road.length, routePositions: link.route.length, workdays });
} else qualification.refusal = road?.state ?? 'no-supported-two-way-route';
assert.equal(JSON.stringify([world.save(), world.pack2Snapshot(), [...Array(storage.length).keys()].map(i => storage.getItem(storage.key(i)))]), originalSave);
qualification.originalSaveUnchanged = true;
qualification.milliseconds = Math.round(performance.now() - start);
const result = { qualification, ...(road?.ok && { placement: placedTogether.record, paving: road.record }) };
const bytes = Buffer.from(JSON.stringify(result) + '\n');
await writeFile(output, output.endsWith('.gz') ? gzipSync(bytes) : bytes, { flag: 'wx' });
console.log(JSON.stringify(qualification));
