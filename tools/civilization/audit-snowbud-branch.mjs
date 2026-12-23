import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { review as predecessor } from '../../assets/civilization/seed38612-v55-snow/review.mjs';
import { review as sourceReview } from '../../assets/civilization/seed27193-v55-snow/review.mjs';
import { openReviewedBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { encodeVillagePlacementStage, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { prepareVillageRoadPlacement } from '../../src/civilization/road-placement.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementBearingColumn } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection, verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { scanFoundationBearingWindow } from './foundation-survey-centers.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { storageForVillageImage, verifyOpenHearthAccess } from './village-plot-replay.mjs';

const [builder, output, searchMode] = process.argv.slice(2);
assert.ok(builder && output && (!searchMode || searchMode === '--survey'),
  'Pass the pinned Builder checkout and a fresh JSON report. Add --survey to repeat the original terrain search.');
const sourceId = 'r1:greenhouse:snow:small:001';
const version = '8d236275eadd1806e2bf26b5ec3f353c0e900ebde3e54871329a5e0f2155c1cd';
const assets = new URL('../../assets/civilization/', import.meta.url);
const approvedArchive = new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-12/v814-snow-38612-supplemental-stage.json.gz', import.meta.url);
const sha = value => createHash('sha256').update(value).digest('hex');
const { scope, placementSha256, pavedStageSha256 } = predecessor;
const { seed } = scope;
const originalBytes = await readFile(approvedArchive);
const { placement, paved } = JSON.parse(gunzipSync(originalBytes));
assert.equal(sha(placement), placementSha256);
assert.equal(sha(paved), pavedStageSha256);
const { stage: prior } = openVillagePlacementStage(paved, scope);
assert.deepEqual(prior.plots, predecessor.selection);

const { builderHead, createBuildingCatalog } = await openPinnedBuilderSources(builder);
const { buildHearthsDoorSuccessor } = await import(new URL(
  'src/building-pool/builder-b-hearths/session08-door-successors.mjs', pathToFileURL(builder + '/')));
const origin = new URL('http://civilization-audit.invalid/');
const { catalog } = await openReviewedBoundedSettlementCatalog(new URL('seed27193-v55-snow/', origin), {
  expectedBuilderHead: builderHead, expectedScope: sourceReview.scope, expectedIndexBytes: sourceReview.indexBytes,
  expectedIndexSha256: sourceReview.indexSha256, expectedApprovalBytes: sourceReview.approvalBytes,
  expectedApprovalSha256: sourceReview.approvalSha256, createBuildingCatalog, payloadDirectory: new URL('seed180-snow/', origin),
  async fetchGeometry(url) {
    assert.equal(url.origin, origin.origin);
    const path = url.pathname.slice(1);
    assert.match(path, /^(?:seed27193-v55-snow|seed180-snow)\/(?:approvals|catalog|[a-f0-9]{64})\.json$/);
    return new Response(gunzipSync(await readFile(new URL(path + '.gz', assets))));
  },
});
const contract = catalog.get(sourceId).placement;
assert.deepEqual(contract.orientations, [0]);
const blueprint = await catalog.loadBlueprint(sourceId, { settlement: 'village', version });
assert.equal(sha(JSON.stringify(blueprint)), version);
const overlay = buildReviewedHearthOverlay(blueprint, version, sourceReview, buildHearthsDoorSuccessor);

function open(image) {
  const storage = storageForVillageImage(seed, image);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(seed)));
  assert.equal(source, 'primary');
  const layers = mountSettlementConstruction(world, storage, { includePack3: true });
  return { world, storage, layers };
}

const old = open(prior.staged);
const site = discoverProceduralSettlementSite(old.world, -4, 2);
assert.equal(site.id, scope.site);
const priorBuilt = await Promise.all(prior.plots.map(async plan => {
  const payload = gunzipSync(await readFile(new URL(
    'seed38612-v55-snow/' + plan.sourceVersion + '.json.gz', assets)));
  assert.equal(sha(payload), plan.sourceVersion);
  const { width, depth } = JSON.parse(payload).footprint;
  return { a: plan.origin[0], b: plan.origin[2], width: plan.turns % 2 ? depth : width, depth: plan.turns % 2 ? width : depth };
}));
const key = (x, z) => x + ',' + z;
const oldRoad = new Map(prior.road.map(({ at: [x, y, z] }) => [key(x, z), y]));
const oldReserved = (x, z) => oldRoad.has(key(x, z)) ||
  priorBuilt.some(({ a, b, width, depth }) => x >= a && x < a + width && z >= b && z < b + depth);
const chosen = [-2831, 11, 1794];
const search = searchMode ? scanFoundationBearingWindow(old.world, site, contract, [-2890, 1770, -2580, 2065],
  { isReserved: oldReserved }) : null;
if (search) assert.ok(search.eligible.some(([x, z]) => x === chosen[0] && z === chosen[2]));
const [width, , depth] = contract.dimensions;
const { candidate } = surveyHearthVillagePlot(old.world, site, contract,
  (contract, pose, terrain) => catalog.planPlacement(sourceId, { settlement: 'village', version, ...pose }, terrain), {
    centers: [[chosen[0] + Math.floor(width / 2), chosen[1], chosen[2] + Math.floor(depth / 2)]],
    radius: 1, stride: 1, isReserved: oldReserved, supportApproach: true, detourApproach: true,
    acceptPlacement: ({ plan }) => plan.origin.every((value, axis) => value === chosen[axis]),
  });
assert.ok(candidate);
const { plan } = candidate;
const survey = { site, plots: [{ candidate }], isCurrent: () => true };
const materializer = await prepareSettlementMaterializer({
  world: old.world, survey, catalog, buildHearthsDoorSuccessor: () => overlay, priorSave: prior.staged,
});
const draft = materializer.stage(old.storage);
assert.equal(draft.ok, true);
const placed = open(openVillagePlacementStage(draft.record, scope).stage.staged);
const plotReserve = hearthPlotReservation(candidate);
const reserved = (x, z) => oldReserved(x, z) || plotReserve(x, z);
const start = candidate.approaches[0].at(-1), junction = [-2782, 12, 1781];
const route = findVillageConnection(placed.world, site, start, junction, reserved, {
  bearingColumnAt(x, z) {
    const height = oldRoad.get(key(x, z));
    return height === undefined ? readSettlementBearingColumn(placed.world, x, z) : { topY: height };
  },
});
assert.ok(route?.forward.ok && route.reverse.ok);
const road = prepareVillageRoadPlacement({ getWorld: () => placed.world, storage: placed.storage, site,
  plots: [...prior.plots, plan], routes: [route.route], reserved, retainNaturalApproaches: true, verifyNavigation: true });
assert.equal(road.ok, true, JSON.stringify(road));
const { stage: final } = openVillagePlacementStage(road.record, scope);
const cold = open(final.staged);
assert.deepEqual(verifyPavedVillageConnections(cold.world, [route.route]), { ok: true });
for (const { at, state } of prior.road) assert.deepEqual(cold.world.getPack2State(...at), state);
const [entry] = candidate.approaches[0];
const exterior = [entry[0] + .5, entry[1], entry[2] + .5];
const access = verifyOpenHearthAccess(cold.world, blueprint, plan, exterior);
assert.equal(access.walkableCellsChecked, 210);
assert.equal(plan.foundationCells, 649);
assert.equal(final.road.length, 45);
assert.equal(sha(await readFile(approvedArchive)), sha(originalBytes));
const { at } = housePositions(overlay, plan);
assert.equal(cold.layers.pack3.runtime.serialize(), old.layers.pack3.runtime.serialize());
const standing = ([x, feet, z]) => {
  const { feet: height } = cold.world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID ? pavedRoadPosition(cold.world, x, feet, z) : { feet };
  return [x + .5, height, z + .5];
};
const branch = route.route.toReversed().map(standing);
const approach = candidate.approaches[0].toReversed().map(standing);
const extension = 'snowbud-01';
const extensionRecord = encodeVillagePlacementStage({
  ...scope, plans: final.plots, before: prior.staged, staged: final.staged, extension,
});
assert.equal(openVillagePlacementStage(extensionRecord, scope).stage.extension, extension);
const authoredCells = overlay.staticPlacements.map(({ at: local, asset, orientation }) => ({
  at: at(local), asset, ...(orientation === undefined ? {} : { orientation }),
}));
const report = {
  scope, sourceId, sourceVersion: version, predecessor: { placementSha256, pavedStageSha256, unchanged: true },
  newPlot: { origin: chosen, turns: 0, foundationCells: plan.foundationCells }, access,
  road: { first: junction, cells: final.road.length, priorCells: prior.road.length, branch, approach, sha256: sha(road.record) },
  authoredCells, cobbles: final.road, extensionRecord, placementSha256: sha(draft.record),
  productionAdmitted: false, ...(search ? { search } : {}),
};
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ scope, id: sourceId, plot: chosen, nativeCoverage: access.walkableCellsChecked,
  roadCells: final.road.length, retainedRoad: prior.road.length, originalRoofCells: cold.layers.pack3.runtime.size(),
  record: sha(road.record) }));
