import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { originalModulePlacement } from './original-module-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, installedFile, approvedVisualFile, transfer, ...extra] = process.argv.slice(2);
assert.ok(builder && production && output && installedFile && approvedVisualFile && !extra.length,
  'Pass the pinned Builder, current catalog, new private candidate directory, exact installed result and canonical visual review');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
async function proof(file) {
  const bytes = await readFile(file);
  const raw = (file instanceof URL ? fileURLToPath(file) : file).endsWith('.gz') ? gunzipSync(bytes) : bytes;
  return { body: JSON.parse(raw), digest: sha(bytes) };
}
const exactNative = new URL('original-temperate-small1-watchtower-v1272-native.json', evidence);
const exactFixture = new URL('original-temperate-small1-watchtower-v1272-town-road-fixture.json.gz', evidence);
const exactPlan = new URL('original-temperate-small1-watchtower-v1272-optics-native-final.json.gz', evidence);
const detailPlanFile = new URL('original-temperate-small1-watchtower-v1272-footing-optics-native.json.gz', evidence);
const detailInstalledFile = new URL('original-temperate-small1-watchtower-v1272-footing-optics-installed.json.gz', evidence);
const detailReadabilityFile = new URL('original-temperate-small1-watchtower-v1272-footing-readability.json', evidence);
const supportFile = new URL('original-temperate-small1-watchtower-v1276-physical-support-audit.json.gz', evidence);
const [native, fixture, plan, installed, visual, detailPlan, detail, detailReadability, support] = await Promise.all([
  proof(exactNative), proof(exactFixture), proof(exactPlan), proof(installedFile), proof(approvedVisualFile),
  proof(detailPlanFile), proof(detailInstalledFile), proof(detailReadabilityFile), proof(supportFile),
]);
const { identity: scope, tower, placement, paving, expected: receipts, native: road, walk } = fixture.body;
const { canonicalId, sourceVersion, turns } = tower;
const manifest = 'dd076254f08ebdd54fce9b890c594f8c4374343f804a7260fb4f6e7be2f51669';
assert.deepEqual([canonicalId, sourceVersion, turns, tower.origin, fixture.digest], [
  'r3:watchtower:temperate:small:1', '5130693fa9a4cea4a61056aaaf17b9b6e4dcb34e87a7191641de91ce5bc04a10',
  0, [-2702, 10, -1090], '1422e9ce8ddd14ca045bc2c88f0d9d1fc0dae9fd67da25674ee0b54438e81a6a',
]);
assert.deepEqual([scope, receipts], [{ seed: -1777979795, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:-1777979795:-4:-2' },
  [sha(placement), sha(paving)]]);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
assert.deepEqual(openVillagePlacementStage(paving, scope).stage.plots, [tower]);
assert.deepEqual(native.body.originalOwners, { manual14: 1192, pack3: 44, pack2: 28, base: 300, pack5: 0 });
const accepted = native.body.observations.find(row => row.exactStageSha256 === receipts[0]);
assert.ok(accepted?.publicEntrance && accepted.navigation.ok && accepted.manual14Preflight.busiestVertices === 11496);
assert.deepEqual([road.forward.ok, road.reverse.ok, road.forward.reached, road.reverse.reached, road.pavingCells, walk.length],
  [true, true, 52, 52, 4, 52]);
const stock = installed.body, review = visual.body;
assert.deepEqual([stock.identity, stock.tower, stock.fixtureSha256, stock.receipts, stock.errors, stock.originalRows,
  stock.originalSignal, stock.ordinaryTownQualified, stock.runtime.manifest, stock.stockLeaseMode],
[scope, tower, fixture.digest, receipts, [], 1192, 'static original mount', false, manifest, 'shared']);
assert.deepEqual(stock.cold, { offline: true, originalRows: 1192, baselineOwnerBytesExact: true, receipts, glError: 0, contextLost: false });
for (const { positions } of [stock.forward, stock.reverse]) {
  assert.equal(positions.length, 51);
  assert.ok(positions.every(({ reached }) => reached));
}
assert.deepEqual([plan.body.identity, plan.body.tower, plan.body.expected, plan.body.refusedViews], [scope, tower, receipts, []]);
assert.deepEqual([review.scope, review.tower, review.receipts, review.runtimeManifest, review.installedProofSha256,
  review.opticalPlanSha256, review.reviewed, stock.optics.nativePlanSha256, stock.optics.pending],
[scope, tower, receipts, manifest, installed.digest, plan.digest, true, plan.digest, undefined]);
const supplemental = detail.body, observedSupport = support.body, readability = detailReadability.body;
assert.deepEqual([review.classification, review.orientation, review.turns, review.productionQualified,
  review.supplementalInstalledProofSha256, review.supplementalOpticalPlanSha256, review.structuralProofSha256],
['town', 'north', 0, false, detail.digest, detailPlan.digest, support.digest]);
assert.deepEqual([supplemental.identity, supplemental.tower, supplemental.receipts, supplemental.fixtureSha256,
  supplemental.runtime.manifest, supplemental.errors, supplemental.originalStockRouteReplayed,
  supplemental.nativeOpticalPlanSha256, supplemental.optics.nativePlanSha256,
  supplemental.priorInstalledStockAndOpticsSha256],
[scope, tower, receipts, fixture.digest, manifest, [], false, detailPlan.digest, detailPlan.digest, installed.digest]);
assert.deepEqual([detailPlan.body.identity, detailPlan.body.tower, detailPlan.body.expected, detailPlan.body.refusedViews,
  detailPlan.body.firstInstalledOpticsSha256], [scope, tower, receipts, [], installed.digest]);
assert.deepEqual([readability.scope, readability.tower, readability.receipts, readability.installedResultSha256,
  readability.detailPlanSha256, readability.priorStockAndFirstOpticsSha256, readability.sourceStoreReadbackUnchanged,
  readability.originalTerrainChanged, readability.originalStockRouteReplayed],
[scope, tower, receipts, detail.digest, detailPlan.digest, installed.digest, true, false, false]);
assert.deepEqual([observedSupport.small.identity, observedSupport.small.plot, observedSupport.small.receipts,
  observedSupport.originalEvidence.stage.sha256, observedSupport.originalEvidence.stock.sha256,
  observedSupport.originalEvidence.nativeDetails.sha256, observedSupport.originalEvidence.installedDetails.sha256,
  observedSupport.small.ringWithAlternateOriginalContactPath, observedSupport.small.ringTerrainInSeam,
  observedSupport.small.footingContract.sourceFoundationContacts, observedSupport.small.planes.map(({ area }) => area)],
[scope, tower, receipts, fixture.digest, installed.digest, detailPlan.digest, detail.digest, 64, 0, 300, [19, 18]]);
const threshold = observedSupport.entranceClearance;
assert.deepEqual([threshold.clearApertureSamples, threshold.originalSourceSillTopY,
  threshold.sillCells, review.structural.sourceFoundationContacts, review.structural.clearApertureSamples,
  review.structural.stockSillTopY, review.structural.contactPlanes],
[16, 11.5, [[-2696, 11, -1071], [-2695, 11, -1071]], 300, 16, 11.5,
  [{ localY: 1.5, blocksSquared: 19 }, { localY: 2, blocksSquared: 18 }]]);
assert.ok(threshold.firstStockForwardSill.length && threshold.firstStockReverseSill.length);
const plannedFrames = [...plan.body.views, ...detailPlan.body.views];
const recordedFrames = [...stock.optics.frames, ...supplemental.optics.frames];
const details = ['threshold-sill', 'south-lowest-footing', 'north-lowest-footing'];
assert.deepEqual(detailPlan.body.views.map(({ id }) => id), details);
assert.deepEqual(supplemental.optics.frames.map(({ id }) => id), details);
assert.equal(review.views.length, 8);
for (const list of [plannedFrames, recordedFrames, observedSupport.originalEvidence.views])
  assert.deepEqual(review.views.map(({ id }) => id), list.map(({ id }) => id));
for (let index = 0; index < review.views.length; index++) {
  const view = review.views[index], recorded = recordedFrames[index], planned = plannedFrames[index];
  assert.equal(view.sha256, observedSupport.originalEvidence.views[index].sha256);
  assert.match(view.file, /^(?:[a-z\d-]+\/)?[a-z\d-]+\.png$/);
  const png = await readFile(resolve(dirname(approvedVisualFile), view.file));
  assert.deepEqual([sha(png), recorded.sha256, recorded.originalTargets, png.subarray(0, 8).toString('hex'),
    png.readUInt32BE(16), png.readUInt32BE(20), recorded.observed.framebuffer],
  [view.sha256, view.sha256, planned.targets.length, '89504e470d0a1a0a', 932, 430, [596, 369]]);
  assert.ok(recorded.observed.pose.onGround && !recorded.observed.pose.creative &&
    recorded.observed.phase >= 720000 && recorded.observed.phase < 750000 && recorded.observed.sun > .25);
  assert.deepEqual([recorded.observed.glError, recorded.observed.contextLost, recorded.observed.faults], [0, false, []]);
}
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
assert.deepEqual([native.body.builderHead, native.body.builderTree, plan.body.builderHead, plan.body.builderTree,
  detailPlan.body.builderHead, detailPlan.body.builderTree, observedSupport.builderHead, observedSupport.builderTree],
[builderHead, builderTree, builderHead, builderTree, builderHead, builderTree, builderHead, builderTree]);
const source = sources.get(canonicalId);
assert.deepEqual([source.version, source.sourceBlob, source.sourceBlob, source.sourcePath, source.sourceBlob],
[sourceVersion, plan.body.sourceBlob, detailPlan.body.sourceBlob, observedSupport.sourceProducer.path, observedSupport.sourceProducer.blob]);
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !Object.hasOwn(geometry, sourceVersion));
const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
const payload = Buffer.from(JSON.stringify(blueprint));
assert.deepEqual([sha(payload), blueprint.id, blueprint.type], [sourceVersion, canonicalId, 'watchtower']);
const placementContract = originalModulePlacement(blueprint, sourceVersion, 'temperate');
assert.equal(sha(JSON.stringify(placementContract)), observedSupport.small.footingContract.sha256);
assert.deepEqual(placementContract.orientations, [0]);
catalog.sources.push({ ...source, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
  sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = 'ordinary-desert-production/services';
const reference = digest => 'sha256:' + digest + '#' + canonicalId;
const candidate = { canonicalId, sourceVersion, turns, classes: ['town'], role: 'original public lookout',
  source: { path: source.sourcePath, blob: source.sourceBlob }, placement: placementContract,
  native: reference(native.digest), placementReceipt: reference(fixture.digest), functional: reference(installed.digest),
  originalVisual: reference(visual.digest), signal: 'static original mount' };
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  entries: [candidate], payloads: new Map([[sourceVersion, payload]]), candidateOnly: true });
console.log(JSON.stringify({ ...result, archiveReads: Number(archiveRead), transferReads: Number(!archiveRead) }));
