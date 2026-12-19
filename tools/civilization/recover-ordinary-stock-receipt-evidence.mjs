import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { readProductionResidenceCatalog } from '../../src/civilization/desert-village-residents.mjs';
import { inspectProductionVillageServices } from '../../src/civilization/ordinary-desert-production.mjs';
import { consecutiveVillageRoadStages, encodeVillagePlacementStage, openVillagePlacementStage, readVillageCohortPlacements }
  from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { prepareVillageRoad, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [capturePath, priorReportPath, priorPairPath, retainedPath, output, stagesOutput, ...extra] = process.argv.slice(2);
assert.ok(capturePath && priorReportPath && priorPairPath && retainedPath && output && stagesOutput && !extra.length,
  'Pass COLD_STOCK_OBSERVATION ORIGINAL_NATIVE_REPORT ORIGINAL_STAGE_PAIR RETAINED_POSES NEW_REPORT NEW_STAGE_PAIR.gz.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => {
  const bytes = await readFile(path);
  const raw = path.endsWith('.gz') ? gunzipSync(bytes) : bytes;
  return { bytes, raw, value: JSON.parse(raw) };
};
const [capture, prior, priorPair, retained] = await Promise.all([capturePath, priorReportPath, priorPairPath, retainedPath].map(read));
const { scope, observation } = capture.value;
const { location, placement: receipt, ownerSnapshot, indexVerified, online } = observation;
const { seed, generator } = scope;
assert.ok(capture.value.fromServiceWorker && !capture.value.failure && indexVerified && receipt.ok);
assert.deepEqual(capture.value.errors, []);
assert.equal(online, false);
assert.deepEqual(location.scope, scope);
assert.deepEqual([receipt.receipt.revision, receipt.paving.revision], [1, 2]);
assert.deepEqual([location.placementSha256, location.pavedStageSha256], [receipt.placementSha256, receipt.pavedStageSha256]);

assert.equal(prior.value.state, 'ready');
assert.deepEqual(prior.value.scope, scope);
assert.equal(sha(priorPair.bytes), prior.value.ready.stagePairSha256);
const [original] = prior.value.rows;
assert.equal(original.site.biome, 'desert');
assert.equal(original.site.classification, 'village');
assert.equal(original.site.id, scope.site);
const { stage: originalStage } = openVillagePlacementStage(priorPair.value.placement, scope);
const other = retained.value.rows.find(row => row.site.id === scope.site && row.state === 'native-draft');
assert.ok(other?.verifiedServices.ok);
const plots = readVillageCohortPlacements(receipt.receipt.request.evidence, receipt.receipt.outcome);
const identity = ({ canonicalId, sourceVersion, origin, turns }) => [canonicalId, sourceVersion, origin, turns];
const byId = plots => new Map(plots.map(plot => [plot.canonicalId, identity(plot)]));
assert.deepEqual(byId(plots), byId(other.plots));

const firstRoads = original.travel.streets, retainedRoads = other.travel.streets;
assert.equal(firstRoads.length, plots.length - 1);
assert.equal(firstRoads.length, retainedRoads.length);
assert.ok(firstRoads.length > 0 && firstRoads.length <= 7);
const roadImage = routes => [...new Set(routes.flatMap(route => route.slice(1, -1).map(([x, y, z]) => [x, y - 1, z].join(','))))];
const roadBytes = JSON.stringify(location.roads);
let routes;
for (let mask = 0; mask < (1 << firstRoads.length); mask++) {
  const candidate = firstRoads.map((road, i) => mask & (1 << i) ? retainedRoads[i] : road);
  if (JSON.stringify(roadImage(candidate)) !== roadBytes) continue;
  routes = candidate;
  break;
}
assert.ok(routes, 'The full ordered stock paving image must match the seven native connection witnesses.');

const before = originalStage.before;
const { pack3, ...paved } = ownerSnapshot;
assert.deepEqual(pack3, [null, null]);
assert.ok(!Object.hasOwn(before, 'pack3'));
const afterPlacement = storageForVillageImage(seed, {
  ...before, base: [paved.base[2], null, before.base[0]],
  pack2: [paved.pack2[2], null, before.pack2[0]], manual14: paved.manual14, pack5: paved.pack5,
});
const open = storage => {
  const opened = openM2World(storage, planM2WorldChoice(String(seed)));
  assert.equal(opened.source, 'primary');
  assert.equal(opened.base.generationProfile.generator, generator);
  return opened.world;
};
const unpaved = open(afterPlacement);
assert.ok(saveM2World(afterPlacement, unpaved).ok, 'Canonical journals must be recreated on the private native copy.');
const staged = readVillagePlacementSave(afterPlacement, seed);
mountSettlementConstruction(unpaved, afterPlacement, { allowCompactPack1: true });
const reconstructedRoad = prepareVillageRoad(unpaved, {
  site: original.site, routes, reserved: () => false, retainNaturalApproaches: true,
});
assert.ok(reconstructedRoad);
assert.deepEqual(reconstructedRoad.cells.map(cell => cell.at.join(',')), location.roads);
const placement = encodeVillagePlacementStage({ ...scope, plans: plots, before, staged });
const paving = encodeVillagePlacementStage({
  ...scope, plans: plots, before: staged, staged: paved, road: reconstructedRoad.cells,
});
assert.deepEqual([sha(placement), sha(paving)], [receipt.placementSha256, receipt.pavedStageSha256]);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));

const coldStorage = storageForVillageImage(seed, paved);
const cold = open(coldStorage);
mountSettlementConstruction(cold, coldStorage, { allowCompactPack1: true });
const snapshot = () => [JSON.stringify(cold.save()), JSON.stringify(cold.pack2Snapshot()),
  readVillagePlacementSave(coldStorage, seed)];
const unchanged = snapshot();
assert.ok(reconstructedRoad.cells.every(({ at }) => cold.get(...at) === VILLAGE_ROAD_PAVING_ID));
assert.deepEqual(verifyPavedVillageConnections(cold, routes), { ok: true });
const { templates } = await readProductionResidenceCatalog();
const verifiedServices = inspectProductionVillageServices(cold, original.site, plots, templates);
assert.ok(verifiedServices.ok);
assert.deepEqual(snapshot(), unchanged);
const bytes = gzipSync(JSON.stringify({ placement, paving }), { level: 9 });
const report = {
  scope, state: 'ready', unchangedSource: true, catalog: prior.value.catalog,
  execution: { method: 'exact installed stock receipt reconstruction and native road readback', release: capture.value.release,
    coldStockObservationSha256: sha(capture.raw), originalNativeReportSha256: sha(prior.bytes),
    originalStagePairSha256: sha(priorPair.bytes), retainedPoseReportSha256: sha(retained.bytes) },
  ready: { name: location.name, stagePairSha256: sha(bytes), roadCells: location.roads.length,
    roadLengths: routes.map(road => road.length), placementSha256: sha(placement), pavingSha256: sha(paving) },
  rows: [{ seed, generator, site: original.site, state: 'native-draft', verifiedServices, plots,
    placementSha256: sha(placement), pavingSha256: sha(paving), travel: { streets: routes } }],
};
await writeFile(stagesOutput, bytes, { flag: 'wx' });
const reportBytes = Buffer.from(JSON.stringify(report) + '\n');
await writeFile(output, output.endsWith('.gz') ? gzipSync(reportBytes, { level: 9 }) : reportBytes, { flag: 'wx' });
console.log(JSON.stringify({ site: scope.site, ...report.ready }));
