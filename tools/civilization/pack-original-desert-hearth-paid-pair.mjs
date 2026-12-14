import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { originalDesertHearthWorkplaces } from '../../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { barnProductionForStockPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { openVillagePlacementStage, consecutiveVillageRoadStages } from '../../src/civilization/placement-stage.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, paidPath, reviewPath, transfer, ...extra] = process.argv.slice(2);
assert.ok(builder && production && output && paidPath && reviewPath && !extra.length,
  'Pass BUILDER CURRENT_PRODUCTION PRIVATE_OUTPUT PAID_REPORT APPROVED_VISUAL_REVIEW and optionally an authenticated geometry transfer directory');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function read(path) {
  const bytes = await readFile(path);
  return { sha256: sha(bytes), row: JSON.parse(gunzipIfNeeded(bytes)) };
}
function gunzipIfNeeded(bytes) {
  return bytes[0] === 31 && bytes[1] === 139 ? gunzipSync(bytes) : bytes;
}
const through = filename => read(new URL(filename, evidence));
const names = [
  'mythwrought-v1198-original-hearth-runtime-binding-final-native.json.gz',
  'original-sunbreak-sunharp-copperfold-joint-native-stage.json.gz',
  'original-sunbreak-sunharp-copperfold-native-visual-plan.json.gz',
  'original-four-desert-hearth-copperfold-1417612859-native.json.gz',
  'original-two-desert-hearth-1518278573-independent-native.json.gz',
];
const [{ builderHead, builderTree, inherited, sources }, paid, review, native, pair, plan, ...terrains] = await Promise.all([
  openPinnedBuilderSources(builder), read(paidPath), read(reviewPath), ...names.map(through),
]);
const [{ catalog, packet, geometry }, { fixtureOverlays }] = await Promise.all([
  openOriginalServiceProduction(production, { builderHead, builderTree }),
  import(pathToFileURL(resolve(production, 'service-receiving.mjs'))),
]);
const candidateReceiving = { ...fixtureOverlays };
const { qualification, placement, paving } = pair.row, { scope, plots } = qualification;
const { release, cold, grain, bathService } = paid.row;
assert.deepEqual([qualification.builderHead, qualification.builderTree, qualification.intrinsicSha256], [builderHead, builderTree, native.sha256]);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
assert.deepEqual([paid.row.scope, paid.row.receipts, paid.row.errors, paid.row.stage],
  [scope, { placementSha256: sha(placement), pavedStageSha256: sha(paving) }, [],
    'original Sunbreak grain trade and Sunharp bath recovered offline in scoped Desert service fixture']);
assert.deepEqual([cold.exactLedger, cold.exactReceipts, cold.offline, cold.glError, cold.contextLost, bathService.exactColdLandmark,
    paid.row.productionQualified, paid.row.wholeSettlementQualified],
  [true, true, true, 0, false, true, false, false]);
assert.deepEqual([review.row.scope, review.row.release, review.row.paidEvidenceSha256, review.row.status,
    review.row.visualApproval, review.row.productionQualified],
  [scope, release, paid.sha256, 'original-visual-coverage-approved', true, false]);
assert.equal(plan.row.fixtureSha256, pair.sha256);
assert.deepEqual(plan.row.selections.map(({ plot }) => plot), plots);
const approved = review.row.entries;
assert.ok(approved.length && new Set(approved.map(({ plot }) => plot.canonicalId)).size === approved.length,
  'Visual review must cover distinct original versions');
for (const { plot } of approved) assert.deepEqual(plot, plots.find(entry => entry.canonicalId === plot.canonicalId));
const usedReports = new Map();
const initialVisualPath = 'sunbreak-sunharp-v1242-visual/capture-report.json.gz';
async function verifiedCapture(path) {
  if (!usedReports.has(path)) {
    assert.match(path, /^sunbreak-sunharp-v1242-visual(?:-[a-z0-9-]+)?\/capture-report\.json\.gz$/);
    const visual = await through(path), capture = visual.row.visual;
    assert.deepEqual([visual.row.scope, visual.row.release, visual.row.receipts, visual.row.errors],
      [scope, release, paid.row.receipts, []]);
    assert.match(visual.row.stage, /^original Desert workplace (?:supplemental |rear |entrance )?visual evidence captured for review$/);
    assert.deepEqual([capture.paidEvidenceSha256, capture.paidLedgerSha256, capture.pendingCanonicalReview,
      capture.exactPaidLedgerAndBathLandmarkRetained, capture.viewport],
    [paid.sha256, cold.ledgerSha256, true, true, { width: 932, height: 430 }]);
    if (/ workplace (rear|entrance) /.test(visual.row.stage)) {
      const rear = visual.row.stage.includes(' workplace rear ');
      assert.deepEqual(capture.selections.map(({ plot, captures }) => [plot, captures.map(({ id }) => id)]),
        [rear ? [plots[0], ['rear']] : [plots[1], ['entrance']]]);
      const supplement = await verifiedCapture('sunbreak-sunharp-v1242-visual-supplement/capture-report.json.gz');
      assert.equal(capture.priorSupplementSha256, supplement.sha256);
    } else assert.deepEqual(capture.selections.map(({ plot }) => plot), plots);
    if (capture.initialVisualProofSha256) {
      assert.notEqual(path, initialVisualPath, 'The initial capture cannot reference itself as an earlier visual report');
      const original = await verifiedCapture(initialVisualPath);
      assert.equal(capture.initialVisualProofSha256, original.sha256);
    } else assert.equal(capture.planSha256, plan.sha256);
    usedReports.set(path, visual);
  }
  return usedReports.get(path);
}
assert.deepEqual(terrains.map(({ row }) => [row.seed, row.site.biome, row.site.classification, row.saveUnchanged, row.builderHead, row.builderTree]),
  [[1417612859, 'desert', 'village', true, builderHead, builderTree], [1518278573, 'desert', 'village', true, builderHead, builderTree]]);
const scopes = ['original-four-desert-hearth-copperfold-1417612859', 'original-two-desert-hearth-1518278573-independent'];
const payloads = new Map(), entries = [];
let archiveReads = 0;
for (const originalVisual of approved) {
  const { plot } = originalVisual, index = plots.findIndex(entry => entry.canonicalId === plot.canonicalId);
  const { canonicalId, sourceVersion, turns } = plot, label = canonicalId.replaceAll(':', '-');
  assert.ok(!packet.admissions.some(entry => entry.canonicalId === canonicalId), canonicalId + ' is already in production');
  const source = sources.get(canonicalId);
  const binding = originalDesertHearthWorkplaces.find(row => row.canonicalId === canonicalId);
  const row = native.row.results.find(entry => entry.canonicalId === canonicalId);
  const { stockPolicyRevision, publicService, ...workday } = binding;
  assert.deepEqual([source.version, row.sourceVersion, row.turns, row.state, row.producer.path, row.producer.blob, row.workday.nativeBinding],
    [sourceVersion, sourceVersion, turns, 'native-compatible', source.sourcePath, source.sourceBlob, workday]);
  const geometryPlan = plan.row.selections[index];
  const expectedViews = geometryPlan.views.map(view => view.id);
  if (binding.occupation === 'bath-attendant') expectedViews.push('entrance');
  assert.deepEqual(originalVisual.views.map(view => view.id).sort(), expectedViews.sort());
  for (const { id, captureReport, reportSha256, screenshotSha256 } of originalVisual.views) {
    assert.match(id, /^[a-z0-9-]+$/);
    const captured = await verifiedCapture(captureReport);
    assert.equal(captured.sha256, reportSha256);
    const capturedOriginal = captured.row.visual.selections.find(({ plot }) => plot.canonicalId === canonicalId);
    assert.equal(capturedOriginal.mountedOriginals, geometryPlan.visibleSources.length);
    const { name, sha256, observation } = capturedOriginal.captures.find(view => view.id === id);
    assert.equal(sha256, screenshotSha256);
    assert.equal(name, label + '-' + id + '.png');
    const raw = await readFile(new URL(name, new URL(captureReport, evidence)));
    assert.equal(sha(raw), sha256);
    assert.deepEqual([...raw.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.deepEqual([raw.readUInt32BE(16), raw.readUInt32BE(20)], [932, 430]);
    assert.deepEqual([observation.pose.onGround, observation.pose.creative, observation.offline,
      observation.faults, observation.glError, observation.contextLost], [true, false, true, [], 0, false]);
  }
  assert.ok(row.nativeSnapshot && row.workday.verifiedMovementTicks.every(ticks => ticks > 0));
  const terrainEvidence = [];
  for (const [i, terrain] of terrains.entries()) {
    const verified = terrain.row.results.find(entry => entry.canonicalId === canonicalId);
    assert.deepEqual([verified.sourceVersion, verified.state, verified.accepted.turns, verified.accepted.interiors.occupation],
      [sourceVersion, 'native-placement', turns, binding.occupation]);
    const receipt = await through(scopes[i] + '.' + label + '.stage-pair.json.gz');
    const individualScope = { site: terrain.row.site.id, seed: terrain.row.seed, generator: terrain.row.generator };
    assert.ok(consecutiveVillageRoadStages(receipt.row.placement, receipt.row.paving, individualScope));
    assert.deepEqual([sha(receipt.row.placement), sha(receipt.row.paving)], [verified.accepted.stageSha256, verified.accepted.pavedStageSha256]);
    assert.deepEqual(openVillagePlacementStage(receipt.row.placement, individualScope).stage.plots,
      [{ canonicalId, sourceVersion, origin: verified.accepted.origin, turns }]);
    terrainEvidence.push({ seed: individualScope.seed, report: terrain.sha256, stage: receipt.sha256 });
  }
  if (stockPolicyRevision) {
    const policy = barnProductionForStockPolicy(stockPolicyRevision);
    const purchase = JSON.parse(grain.purchase.outcome);
    assert.deepEqual([policy.canonicalId, grain.restock.merchantId, grain.restock.cycle, grain.restock.quantity,
      purchase.merchantId, purchase.itemId, purchase.side, purchase.quantity, purchase.totalUnits, grain.account.wallet],
    [canonicalId, canonicalId, 1, 1, canonicalId, policy.itemId, 'buy', 1, 120, 880]);
  } else {
    assert.equal(publicService, 'bathhouse');
    assert.deepEqual([bathService.canonicalId, bathService.sourceVersion, bathService.label], [canonicalId, sourceVersion, binding.building]);
  }
  const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
  const payload = Buffer.from(JSON.stringify(blueprint));
  assert.equal(sha(payload), sourceVersion);
  archiveReads += Number(archiveRead);
  assert.ok(row.fixtureOverrides.length && !candidateReceiving[canonicalId]);
  candidateReceiving[canonicalId] = { sourceVersion, overrides: row.fixtureOverrides };
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
    sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  payloads.set(sourceVersion, payload);
  entries.push({ canonicalId, sourceVersion, turns, classes: ['village'], role: binding.occupation, source: row.producer,
    placement: row.placement, terrainEvidence, intrinsic: 'sha256:' + native.sha256 + '#' + canonicalId,
    native: 'sha256:' + pair.sha256 + '#' + canonicalId, placementReceipt: 'sha256:' + terrainEvidence[0].stage + '#' + canonicalId,
    functional: 'sha256:' + paid.sha256 + '#' + canonicalId, originalVisual: 'sha256:' + review.sha256 + '#' + canonicalId });
}
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads, candidateReceiving });
console.log(JSON.stringify({ ...result, archiveReads, transferReads: entries.length - archiveReads }));
