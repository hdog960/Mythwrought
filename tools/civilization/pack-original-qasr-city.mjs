import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { originalDesertHearthWorkplaces } from '../../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, reviewPath, transfer, ...extra] = process.argv.slice(2);
assert.ok(builder && production && output && reviewPath && !extra.length,
  'Pass the pinned Builder, prior production catalog, fresh private output, exact visual approval and optional geometry transfer');
const canonicalId = 'r1:bathhouse:desert:large:001';
const sourceVersion = '07cf6befd8e57c83d4e0562e0e89e02e0dd474918c6fd4a7f7f1aa0e5e742e1e';
const release = '20261214-qasr-sungate-private-rc1';
const scope = { site: 'civ:surface-v1:1467945716:3:-1', seed: 1467945716, generator: 'mythwrought-world-ascension-v120' };
const other = { site: 'civ:surface-v1:1775983142:1:2', seed: 1775983142, generator: scope.generator };
const exactPlot = { canonicalId, sourceVersion, origin: [2736, 10, -333], turns: 0 };
const original = { canonicalId, sourceVersion, turns: 0 };
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function decode(path) {
  const bytes = await readFile(path);
  const raw = bytes[0] === 31 && bytes[1] === 139 ? gunzipSync(bytes) : bytes;
  return { sha256: sha(bytes), rawSha256: sha(raw), data: JSON.parse(raw) };
}
const read = name => decode(new URL(name, evidence));
const firstPath = 'qasr-v125612-sungate-visual-first/capture-report.json.gz';
const correctionPath = 'qasr-v125612-sungate-visual-threshold/capture-report.json.gz';
const [{ builderHead, builderTree, inherited, sources }, intrinsic, fixture, native, installed, bath, cold, review, first,
  correction, firstPlan, correctionPlan] = await Promise.all([openPinnedBuilderSources(builder),
  read('mythwrought-v1198-original-hearth-runtime-binding-final-native.json.gz'),
  read('original-large-desert-hearth-1467945716-joint-city-native-stage.json.gz'),
  read('original-qasr-city-native-workplace-binding.json'), read('original-qasr-v125612-stock-bath-and-independent-cold.json'),
  read('original-qasr-v125612-stock-bath-first-action.json.gz'), read('original-qasr-v125612-independent-cold.json.gz'),
  decode(reviewPath), read(firstPath), read(correctionPath), read('original-qasr-sungate-native-visual-plan.json.gz'),
  read('original-qasr-sungate-native-threshold-plan.json.gz')]);
const source = sources.get(canonicalId);
const row = intrinsic.data.results.find(result => result.canonicalId === canonicalId);
const contract = originalDesertHearthWorkplaces.find(result => result.canonicalId === canonicalId);
const { placement, paving, qualification } = fixture.data;
const receipts = { placementSha256: sha(placement), pavedStageSha256: sha(paving) };
assert.deepEqual([qualification.scope, qualification.classification, qualification.builderHead, qualification.builderTree,
  qualification.intrinsicSha256, source.version, row.producer, contract],
[scope, 'city', builderHead, builderTree, intrinsic.sha256, sourceVersion,
  { path: source.sourcePath, blob: source.sourceBlob }, { ...row.workday.nativeBinding, publicService: 'bathhouse' }]);
assert.deepEqual([row.state, row.sourceVersion, row.turns, row.placement.orientations, row.fixtureOverrides,
  contract.occupation, contract.routeOffset.length], ['native-compatible', sourceVersion, 0, [0], [], 'bath-attendant', 38]);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { stage } = openVillagePlacementStage(paving, scope);
assert.deepEqual([stage.plots.find(plot => plot.canonicalId === canonicalId), stage.road.length], [exactPlot, 91]);
assert.deepEqual([bath.data.release, bath.data.scope, bath.data.receipts, bath.data.scopedOriginal, bath.data.errors,
  bath.data.firstBathTap.label, bath.data.resumedFrom.purchaseReplayed, bath.data.bathWorkday.intent,
  bath.data.bathWorkday.actor.grounded, bath.data.productionCatalog.bathEligible, bath.data.bathService.exactColdLandmark],
[release, scope, receipts, original, [], 'Use the bathing court', false, 'attend-bathing-court', true, false, true]);
assert.deepEqual([cold.data.release, cold.data.scope, cold.data.receipts, cold.data.scopedOriginal, cold.data.errors],
  [release, scope, receipts, original, []]);
const reopened = cold.data.independentCold, ledger = bath.data.cold.ledgerSha256;
assert.deepEqual([reopened.installedBathProofSha256, reopened.ledgerSha256, reopened.offline, reopened.receiptSetUnchanged,
  reopened.purchaseReplayed, reopened.bathReplayed, reopened.glError, reopened.contextLost, reopened.bathService.landmark],
[bath.rawSha256, ledger, true, true, false, false, 0, false, bath.data.bathService.landmark]);
assert.deepEqual([installed.data.scopedOriginal, installed.data.release, installed.data.receipts, installed.data.productionQualified,
  installed.data.attempts[1].report.gzipSha256, installed.data.attempts[2].report.gzipSha256],
[original, release, receipts, false, bath.sha256, cold.sha256]);

assert.equal(review.data.visualApproval, true, 'Qasr requires the scoped canonical visual approval');
assert.deepEqual([review.data.status, review.data.visualApproval, review.data.productionQualified, review.data.scope,
  review.data.release, review.data.classes, review.data.paidEvidenceSha256, review.data.paidLedgerSha256,
  review.data.firstCaptureSha256, review.data.correctionCaptureSha256, review.data.preservedFirstEntrance?.accepted],
['original-visual-coverage-approved', true, false, scope, release, ['city'], bath.sha256, ledger, first.sha256, correction.sha256, false]);
assert.deepEqual(review.data.entries.map(entry => [entry.plot, entry.originalsMounted]), [[exactPlot, 781]]);
for (const [capture, plan] of [[first, firstPlan], [correction, correctionPlan]]) {
  const { data } = capture, { visual } = data;
  assert.deepEqual([plan.data.scope, plan.data.fixtureSha256, plan.data.pavingSha256, plan.data.sungateQasr,
    plan.data.selections[0].plot, plan.data.selections[0].visibleSources.length],
  [scope, fixture.sha256, receipts.pavedStageSha256, true, exactPlot, 781]);
  assert.deepEqual([data.scope, data.release, data.receipts, data.errors, visual.planSha256, visual.paidEvidenceSha256,
    visual.paidLedgerSha256, visual.exactPaidLedgerAndBathLandmarkRetained, visual.pendingCanonicalReview, visual.viewport],
  [scope, release, receipts, [], plan.sha256, bath.sha256, ledger, true, true, { width: 932, height: 430 }]);
  assert.deepEqual(visual.selections.map(({ plot, mountedOriginals }) => [plot, mountedOriginals]), [[exactPlot, 781]]);
  assert.deepEqual(visual.selections[0].captures.map(view => view.id), plan.data.selections[0].views.map(view => view.id));
}
assert.equal(correction.data.visual.initialVisualProofSha256, first.sha256);
assert.equal(correctionPlan.data.qasrThreshold, true);
const correctiveViews = correctionPlan.data.selections[0].views.map(view => view.id);
assert.deepEqual(correctiveViews, ['entrance-sill', 'paved-grade', 'front-base']);
const accepted = review.data.entries[0].views;
assert.deepEqual(accepted.map(view => view.id),
  [...firstPlan.data.selections[0].views.map(view => view.id).filter(id => id !== 'entrance'), ...correctiveViews]);
for (const view of accepted) {
  const isCorrection = correctiveViews.includes(view.id);
  const [path, capture] = isCorrection ? [correctionPath, correction] : [firstPath, first];
  assert.deepEqual([view.captureReport, view.reportSha256], [path, capture.sha256]);
  const { name, sha256, observation } = capture.data.visual.selections[0].captures.find(candidate => candidate.id === view.id);
  assert.deepEqual([name, sha256, observation.pose.onGround, observation.pose.creative, observation.offline,
    observation.faults, observation.glError, observation.contextLost],
  [canonicalId.replaceAll(':', '-') + '-' + view.id + '.png', view.screenshotSha256, true, false, true, [], 0, false]);
  const png = await readFile(new URL(name, new URL(path, evidence)));
  assert.deepEqual([sha(png), png.subarray(0, 8).toString('hex'), png.readUInt32BE(16), png.readUInt32BE(20)],
    [sha256, '89504e470d0a1a0a', 932, 430]);
  assert.ok(observation.sky.phaseMs >= 720000 && observation.sky.phaseMs < 750000 && observation.sky.sunAltitude > .25);
}

const terrainEvidence = await Promise.all([scope, other].map(async city => {
  const prefix = 'original-large-desert-hearth-' + city.seed + '-city';
  const [report, pair] = await Promise.all([read(prefix + '-native.json.gz'),
    read(prefix + '.r1-bathhouse-desert-large-001.stage-pair.json.gz')]);
  const { data } = report, proof = data.results.find(result => result.canonicalId === canonicalId);
  const linked = native.data.sites.find(site => site.scope.site === city.site);
  assert.deepEqual([data.site.id, data.generator, settlementClassForSite(data.site.id), data.hearthEvidenceSha256,
    data.builderHead, data.builderTree, data.saveUnchanged, proof.state, proof.sourceVersion, proof.accepted.turns, proof.accepted.interiors.occupation],
  [city.site, city.generator, 'city', intrinsic.sha256, builderHead, builderTree, true, 'native-placement', sourceVersion, 0, 'bath-attendant']);
  assert.deepEqual([linked.nativeTerrainSha256, linked.routePositions, linked.forward.ok, linked.reverse.ok, linked.saveUnchanged],
    [report.sha256, 38, true, true, true]);
  if (city.seed === scope.seed) assert.equal(qualification.terrainSha256, report.rawSha256);
  const { placement, paving } = pair.data;
  assert.ok(consecutiveVillageRoadStages(placement, paving, city));
  assert.deepEqual([sha(placement), sha(paving), openVillagePlacementStage(placement, city).stage.plots[0]],
    [proof.accepted.stageSha256, proof.accepted.pavedStageSha256, { canonicalId, sourceVersion, origin: proof.accepted.origin, turns: 0 }]);
  return { seed: city.seed, report: report.sha256, stage: pair.sha256 };
}));
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.equal(packet.admissions.length, 196);
assert.ok(!packet.admissions.some(row => row.canonicalId === canonicalId) && !catalog.sources.some(row => row.canonicalId === canonicalId));
const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
const payload = Buffer.from(JSON.stringify(blueprint));
assert.deepEqual([sha(payload), blueprint.id, blueprint.category], [sourceVersion, canonicalId, 'bathhouse']);
catalog.sources.push({ ...source, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
  sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = 'ordinary-desert-production/services';
const candidate = { canonicalId, sourceVersion, turns: 0, classes: ['city'], role: 'staffed original bathing court', source: row.producer,
  placement: row.placement, terrainEvidence, native: 'sha256:' + native.sha256 + '#' + canonicalId,
  placementReceipt: 'sha256:' + fixture.sha256 + '#' + canonicalId, functional: 'sha256:' + installed.sha256 + '#' + canonicalId,
  originalVisual: 'sha256:' + review.sha256 + '#' + canonicalId };
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  entries: [candidate], payloads: new Map([[sourceVersion, payload]]), candidateOnly: true });
console.log(JSON.stringify({ ...result, archiveReads: Number(archiveRead), transferReads: Number(!archiveRead) }));
