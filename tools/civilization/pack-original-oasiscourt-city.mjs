import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { originalDesertHearthWorkplaces } from '../../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { barnProductionForStockPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, paidPath, reviewPath, transfer, ...extra] = process.argv.slice(2);
assert.ok(builder && production && output && paidPath && reviewPath && !extra.length,
  'Pass the pinned Builder, prior production catalog, fresh private output, paid report, exact canonical visual review and optionally a verified geometry transfer directory');
const canonicalId = 'r1:farm-barn:desert:large:001';
const sourceVersion = '49a7f293703bb405fd9d4b423ee415f90b0d9f146c26831516b67edc46531344';
const scope = { site: 'civ:surface-v1:1467945716:3:-1', seed: 1467945716, generator: 'mythwrought-world-ascension-v120' };
const otherCity = { site: 'civ:surface-v1:1775983142:1:2', seed: 1775983142, generator: scope.generator };
const exactPlot = { canonicalId, sourceVersion, origin: [2677, 10, -299], turns: 0 };
const release = '20261214-oasiscourt-sungate-private-rc1';
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function read(path) {
  const bytes = await readFile(path);
  return { sha256: sha(bytes), data: JSON.parse(bytes[0] === 31 && bytes[1] === 139 ? gunzipSync(bytes) : bytes) };
}
const from = name => read(new URL(name, evidence));
const body = 'original-oasiscourt-sungate-native-';
const firstVisualPath = 'oasiscourt-v125212-sungate-visual/capture-report.json.gz';
const supplementPath = 'oasiscourt-v125212-sungate-visual-supplement/capture-report.json.gz';
const [{ builderHead, builderTree, inherited, sources }, native, fixture, paid, review, plan, supplementPlan, first, supplement] =
  await Promise.all([openPinnedBuilderSources(builder), from('mythwrought-v1198-original-hearth-runtime-binding-final-native.json.gz'),
    from('original-large-desert-hearth-1467945716-joint-city-native-stage.json.gz'), read(paidPath), read(reviewPath),
    from(body + 'visual-plan.json.gz'), from(body + 'supplement-plan.json.gz'), from(firstVisualPath), from(supplementPath)]);
const source = sources.get(canonicalId);
const row = native.data.results.find(result => result.canonicalId === canonicalId);
const contract = originalDesertHearthWorkplaces.find(result => result.canonicalId === canonicalId);
const { stockPolicyRevision, ...nativeBinding } = contract;
const { placement, paving, qualification } = fixture.data;
const receipts = { placementSha256: sha(placement), pavedStageSha256: sha(paving) };
assert.deepEqual([qualification.scope, qualification.classification, qualification.builderHead, qualification.builderTree,
  qualification.intrinsicSha256, source.version, row.producer, row.workday.nativeBinding],
[scope, 'city', builderHead, builderTree, native.sha256, sourceVersion, { path: source.sourcePath, blob: source.sourceBlob }, nativeBinding]);
assert.deepEqual([row.state, row.sourceVersion, row.turns, row.placement.orientations, row.fixtureOverrides], ['native-compatible', sourceVersion, 0, [0], []]);
assert.ok(row.nativeSnapshot && row.workday.verifiedMovementTicks.every(ticks => ticks > 0));
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { stage } = openVillagePlacementStage(paving, scope);
assert.deepEqual([stage.plots.find(plot => plot.canonicalId === canonicalId), stage.road.length], [exactPlot, 91]);
const { cold, grain } = paid.data;
assert.deepEqual([paid.data.stage, paid.data.scope, paid.data.classification, paid.data.release, paid.data.receipts, paid.data.errors,
  paid.data.productionQualified, paid.data.wholeSettlementQualified, paid.data.scopedOriginal, paid.data.bathService],
['original Oasiscourt grain trade recovered offline in scoped Sungate City fixture', scope, 'city', release, receipts, [],
  false, false, { canonicalId, sourceVersion, turns: 0 }, undefined]);
assert.deepEqual([cold.exactLedger, cold.exactReceipts, cold.offline, cold.glError, cold.contextLost, cold.stockTransactions,
  paid.data.worldLease.saveLease, paid.data.productionCatalog.barnEligible], [true, true, true, 0, false, 1, true, false]);
const sale = JSON.parse(grain.purchase.outcome);
assert.deepEqual([barnProductionForStockPolicy(stockPolicyRevision), sale.merchantId, sale.itemId, sale.side, sale.quantity, sale.totalUnits,
  grain.account.wallet, grain.restock.merchantId, grain.restock.cycle, grain.restock.quantity, paid.data.barnWorkday.actor.grounded],
[{ canonicalId, itemId: 'artifice:material:threshed-grain', capacity: 8 }, canonicalId, 'artifice:material:threshed-grain', 'buy', 1, 120,
  880, canonicalId, 1, 1, true]);

assert.deepEqual([review.data.status, review.data.visualApproval, review.data.productionQualified, review.data.classes,
  review.data.scope, review.data.release, review.data.paidEvidenceSha256, review.data.paidLedgerSha256],
['original-visual-coverage-approved', true, false, ['city'], scope, release, paid.sha256, cold.ledgerSha256]);
assert.deepEqual(review.data.entries.map(entry => entry.plot), [exactPlot]);
for (const respect of [plan, supplementPlan]) {
  assert.deepEqual([respect.data.scope, respect.data.fixtureSha256, respect.data.pavingSha256, respect.data.sungateOasiscourt,
    respect.data.selections[0].plot, respect.data.selections[0].visibleSources.length], [scope, fixture.sha256, receipts.pavedStageSha256, true, exactPlot, 682]);
}
assert.equal(supplementPlan.data.sungateOasiscourtSupplement, true);
for (const [report, nativePlan] of [[first, plan], [supplement, supplementPlan]]) {
  const { visual } = report.data;
  assert.deepEqual([report.data.scope, report.data.release, report.data.receipts, report.data.errors, visual.planSha256, visual.paidEvidenceSha256,
    visual.paidLedgerSha256, visual.exactPaidLedgerRetained, visual.pendingCanonicalReview, visual.viewport, visual.daylight],
  [scope, release, receipts, [], nativePlan.sha256, paid.sha256, cold.ledgerSha256, true, true, { width: 932, height: 430 },
    'Selected noon through the stock Advanced menu SET DAY control']);
  assert.deepEqual(visual.selections.map(({ plot, mountedOriginals }) => [plot, mountedOriginals]), [[exactPlot, 682]]);
}
assert.equal(supplement.data.visual.initialVisualProofSha256, first.sha256);
const correctedViews = supplementPlan.data.selections[0].views.map(view => view.id);
assert.deepEqual(correctedViews, ['rear', 'entrance', 'threshing-plinth-no-crops']);
const reviewed = review.data.entries[0].views;
assert.deepEqual(reviewed.map(view => view.id), plan.data.selections[0].views.map(view => view.id));
for (const view of reviewed) {
  const replacement = correctedViews.includes(view.id);
  const [expectedPath, report] = replacement ? [supplementPath, supplement] : [firstVisualPath, first];
  assert.deepEqual([view.captureReport, view.reportSha256], [expectedPath, report.sha256]);
  const captured = report.data.visual.selections[0].captures.find(row => row.id === view.id);
  const { name, observation } = captured;
  assert.deepEqual([name, captured.sha256, observation.pose.onGround, observation.pose.creative, observation.offline,
    observation.faults, observation.glError, observation.contextLost],
  [canonicalId.replaceAll(':', '-') + '-' + view.id + '.png', view.screenshotSha256, true, false, true, [], 0, false]);
  assert.ok(observation.sky.phaseMs >= 720000 && observation.sky.phaseMs < 750000 && observation.sky.sunAltitude > .25);
  if (view.id === 'entrance') assert.ok(captured.naturallyClearWorker.position[2] > -291);
  const png = await readFile(new URL(name, new URL(expectedPath, evidence)));
  assert.deepEqual([sha(png), png.subarray(0, 8).toString('hex'), png.readUInt32BE(16), png.readUInt32BE(20)],
    [captured.sha256, '89504e470d0a1a0a', 932, 430]);
}

const terrainEvidence = await Promise.all([scope, otherCity].map(async city => {
  const prefix = 'original-large-desert-hearth-' + city.seed + '-city';
  const [report, pair] = await Promise.all([from(prefix + '-native.json.gz'), from(prefix + '.r1-farm-barn-desert-large-001.stage-pair.json.gz')]);
  const { data } = report, proof = data.results.find(result => result.canonicalId === canonicalId);
  assert.deepEqual([data.site.id, data.generator, settlementClassForSite(data.site.id), data.hearthEvidenceSha256,
    data.builderHead, data.builderTree, data.saveUnchanged, proof.state, proof.sourceVersion, proof.accepted.turns, proof.accepted.interiors.occupation],
  [city.site, city.generator, 'city', native.sha256, builderHead, builderTree, true, 'native-placement', sourceVersion, 0, 'barn-worker']);
  if (city.seed === scope.seed) assert.equal(qualification.terrainSha256, sha(JSON.stringify(data, null, 2) + '\n'));
  const { placement, paving } = pair.data;
  assert.ok(consecutiveVillageRoadStages(placement, paving, city));
  assert.deepEqual([sha(placement), sha(paving), openVillagePlacementStage(placement, city).stage.plots[0]],
    [proof.accepted.stageSha256, proof.accepted.pavedStageSha256, { canonicalId, sourceVersion, origin: proof.accepted.origin, turns: 0 }]);
  return { seed: city.seed, report: report.sha256, stage: pair.sha256 };
}));
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.ok(!packet.admissions.some(row => row.canonicalId === canonicalId));
assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId));
const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
const payload = Buffer.from(JSON.stringify(blueprint));
assert.deepEqual([sha(payload), blueprint.id, blueprint.category], [sourceVersion, canonicalId, 'farm-barn']);
catalog.sources.push({ ...source, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
  sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = 'ordinary-desert-production/services';
const entries = [{ canonicalId, sourceVersion, turns: 0, classes: ['city'], role: 'grain production and staffed commerce', source: row.producer,
  placement: row.placement, terrainEvidence, native: 'sha256:' + fixture.sha256 + '#' + canonicalId,
  placementReceipt: 'sha256:' + terrainEvidence[0].stage + '#' + canonicalId, functional: 'sha256:' + paid.sha256 + '#' + canonicalId,
  originalVisual: 'sha256:' + review.sha256 + '#' + canonicalId }];
const packetResult = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  entries, payloads: new Map([[sourceVersion, payload]]), candidateOnly: true });
console.log(JSON.stringify({ ...packetResult, archiveReads: Number(archiveRead), transferReads: Number(!archiveRead) }));
