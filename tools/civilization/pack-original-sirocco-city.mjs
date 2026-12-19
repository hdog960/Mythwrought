import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { originalDesertHearthWorkplaces } from '../../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { fixtureOverlays } from '../../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, reviewPath, transfer, ...extra] = process.argv.slice(2);
assert.ok(builder && production && output && reviewPath && !extra.length,
  'Pass frozen Builder, prior production catalog, new private output, canonical review and optional original geometry directory');
const canonicalId = 'r1:bathhouse:desert:large:002';
const sourceVersion = '603cce996b46dd0a7726872d5c9140f0d9c625e87fe61c29a573e3e0e0088fce';
const scope = { site: 'civ:surface-v1:1775983142:1:2', seed: 1775983142, generator: 'mythwrought-world-ascension-v120' };
const release = '20261214-sirocco-ochrekeep-private-rc1';
const plot = { canonicalId, sourceVersion, origin: [1129, 12, 1881], turns: 0 };
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const sha = value => createHash('sha256').update(value).digest('hex');
async function decode(path) {
  const bytes = await readFile(path);
  const raw = bytes[0] === 31 && bytes[1] === 139 ? gunzipSync(bytes) : bytes;
  return { sha256: sha(bytes), rawSha256: sha(raw), data: JSON.parse(raw) };
}
const read = name => decode(new URL(name, evidence));
const firstPath = 'sirocco-v125912-ochrekeep-visual-first/capture-report.json.gz';
const correctionPath = 'sirocco-v125912-ochrekeep-visual-grade/capture-report.json.gz';
const [pins, intrinsic, native, installed, stock, cold, review, first, correction, firstPlan, correctionPlan] = await Promise.all([
  openPinnedBuilderSources(builder), read('mythwrought-v1198-original-hearth-runtime-binding-final-native.json.gz'),
  read('original-sirocco-city-native-workplace-binding.json'), read('original-sirocco-v125912-stock-bath-and-independent-cold.json'),
  read('original-sirocco-v125912-stock-bath-first-action.json.gz'), read('original-sirocco-v125912-independent-cold.json.gz'),
  decode(reviewPath), read(firstPath), read(correctionPath), read('original-sirocco-ochrekeep-native-visual-plan.json.gz'),
  read('original-sirocco-ochrekeep-native-grade-plan.json.gz'),
]);
const { builderHead, builderTree, inherited, sources } = pins;
const source = sources.get(canonicalId);
const row = intrinsic.data.results.find(result => result.canonicalId === canonicalId);
const contract = originalDesertHearthWorkplaces.find(result => result.canonicalId === canonicalId);
assert.deepEqual([native.data.source.builderHead, native.data.source.builderTree, native.data.historicalSourceEvidence.sha256,
  row.state, source.version, row.sourceVersion, row.producer, contract, row.placement.orientations, row.fixtureOverrides],
[builderHead, builderTree, intrinsic.sha256, 'native-compatible', sourceVersion, sourceVersion,
  { path: source.sourcePath, blob: source.sourceBlob }, { ...row.workday.nativeBinding, publicService: 'bathhouse',
    fixtures: [{ at: [24, 1, 7], asset: 'pack5:080', variant: 'hearth-running-bond', orientation: 0 }] },
  [0], [[4045, { variant: 'hearth-running-bond' }]]]);
assert.deepEqual(fixtureOverlays[canonicalId], { sourceVersion, overrides: row.fixtureOverrides });
assert.equal(contract.routeOffset.length, 71);
assert.deepEqual(native.data.sites.map(site => site.scope.seed), [1467945716, scope.seed]);
const terrainEvidence = await Promise.all(native.data.sites.map(async site => {
  const [terrain, pair] = await Promise.all([read(site.terrainEvidence), read(site.pairEvidence)]);
  const proof = terrain.data.results.find(candidate => candidate.canonicalId === canonicalId);
  const { placement, paving } = pair.data;
  assert.deepEqual([terrain.sha256, pair.sha256, terrain.data.site.id, terrain.data.generator, terrain.data.hearthEvidenceSha256,
    settlementClassForSite(site.scope.site), terrain.data.saveUnchanged, proof.state, proof.sourceVersion,
    proof.accepted.stageSha256, proof.accepted.pavedStageSha256, sha(placement), sha(paving)],
  [site.terrainSha256, site.pairSha256, site.scope.site, scope.generator, intrinsic.sha256, 'city', true, 'native-placement',
    sourceVersion, site.placementSha256, site.pavingSha256, site.placementSha256, site.pavingSha256]);
  assert.ok(consecutiveVillageRoadStages(placement, paving, site.scope));
  const { stage } = openVillagePlacementStage(paving, site.scope);
  assert.deepEqual([stage.plots, site.routePositions, site.forward.ok, site.reverse.ok, site.saveUnchanged,
    site.wrongTurnRefused, site.wrongSourceRefused, site.wrongFixtureRefused],
  [[site.plot], 71, true, true, true, true, true, true]);
  return { seed: site.scope.seed, report: terrain.sha256, stage: pair.sha256 };
}));
const ochrekeep = native.data.sites[1];
assert.deepEqual([ochrekeep.scope, ochrekeep.plot], [scope, plot]);
const receipts = { placementSha256: ochrekeep.placementSha256, pavedStageSha256: ochrekeep.pavingSha256 };
const ledger = stock.data.cold.ledgerSha256;
assert.deepEqual([stock.data.release, stock.data.scope, stock.data.original, stock.data.fixtureSha256, stock.data.receipts,
  stock.data.errors, stock.data.action, stock.data.worker.intent, stock.data.worker.actor.grounded, stock.data.mountedFixture,
  stock.data.cold.offline, stock.data.cold.exactReceipts, stock.data.cold.exactLandmark, stock.data.cold.commerceActions],
[release, scope, plot, ochrekeep.pairSha256, receipts, [], { label: 'Use the bathing court', once: true }, 'attend-bathing-court',
  true, ochrekeep.mountedFixture, true, true, true, 0]);
assert.deepEqual([cold.data.scope, cold.data.release, cold.data.original, cold.data.receipts, cold.data.errors, cold.data.landmark,
  cold.data.cold, cold.data.independentCold, installed.data.reports.firstActualStockAndInContextCold.gzipSha256,
  installed.data.reports.separateDisconnectedCold.gzipSha256, installed.data.cold.ledgerSha256],
[scope, release, plot, receipts, [], stock.data.landmark, stock.data.cold,
  { stockProofSha256: stock.rawSha256, bathReplayed: false, commerceReplayed: false, exactWorker: stock.data.worker.id },
  stock.sha256, cold.sha256, ledger]);
assert.deepEqual([review.data.schema, review.data.visualApproval, review.data.productionQualified, review.data.scope,
  review.data.release, review.data.classes, review.data.stockEvidenceSha256, review.data.firstCaptureSha256,
  review.data.correctionCaptureSha256, review.data.preservedInitialHolds.map(hold => [hold.id, hold.resolvedBy]),
  review.data.entries.map(entry => [entry.plot, entry.originalsMounted])],
['mythwrought.original-sirocco-canonical-visual-review.v1', true, false, scope, release, ['city'], stock.sha256, first.sha256,
  correction.sha256, [['front', 'front-base'], ['entrance', 'paved-grade']], [[plot, 1148]]]);
const reviewed = review.data.entries[0].views;
assert.deepEqual(reviewed.map(view => view.id),
  [firstPlan, correctionPlan].flatMap(plan => plan.data.selections[0].views.map(view => view.id)));
assert.equal(correction.data.visual.firstVisualProofSha256, first.sha256);
assert.equal(correctionPlan.data.ochrekeepSiroccoGrade, true);
for (const [path, capture, plan] of [[firstPath, first, firstPlan], [correctionPath, correction, correctionPlan]]) {
  const { data } = capture;
  const { visual } = data;
  const selection = plan.data.selections[0];
  assert.deepEqual([plan.data.scope, plan.data.fixtureSha256, plan.data.pavingSha256, selection.plot, selection.visibleSources.length,
    data.scope, data.original, data.release, data.receipts, data.errors, data.cold.ledgerSha256, visual.plot,
    visual.nativePlanSha256, visual.stockProofSha256, visual.exactLedgerAndLandmarkRetained,
    visual.pendingCanonicalReview, visual.originalCells, visual.viewport],
  [scope, ochrekeep.pairSha256, receipts.pavedStageSha256, plot, 1148, scope, plot, release, receipts, [], ledger, plot,
    plan.sha256, stock.sha256, true, true, 1148, { width: 932, height: 430 }]);
  assert.deepEqual(visual.captures.map(view => view.id), selection.views.map(view => view.id));
  for (const { id, filename, sha256, observed } of visual.captures) {
    const view = reviewed.find(candidate => candidate.id === id);
    assert.deepEqual([view.captureReport, view.reportSha256, view.screenshotSha256], [path, capture.sha256, sha256]);
    assert.equal(filename, canonicalId.replaceAll(':', '-') + '-' + id + '.png');
    const png = await readFile(new URL(filename, new URL(path, evidence)));
    assert.deepEqual([sha(png), png.subarray(0, 8).toString('hex'), png.readUInt32BE(16), png.readUInt32BE(20),
      observed.pose.seed, observed.pose.onGround, observed.pose.creative, observed.offline,
      observed.faults, observed.glError, observed.contextLost], [sha256, '89504e470d0a1a0a', 932, 430,
      scope.seed, true, false, true, [], 0, false]);
    assert.ok(observed.phaseMs >= 720000 && observed.phaseMs < 750000 && observed.sunAltitude > .25);
  }
}
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
assert.equal(packet.admissions.length, 198);
assert.ok(!packet.admissions.some(entry => entry.canonicalId === canonicalId) &&
  !catalog.sources.some(entry => entry.canonicalId === canonicalId) && !Object.hasOwn(geometry, sourceVersion));
const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
const payload = Buffer.from(JSON.stringify(blueprint));
assert.deepEqual([sha(payload), blueprint.id, blueprint.category], [sourceVersion, canonicalId, 'bathhouse']);
catalog.sources.push({ ...source, sourceSelection: 'bounded' });
catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath,
  sourceExport: source.sourceExport, sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
geometry[sourceVersion] = 'ordinary-desert-production/services';
const candidate = { canonicalId, sourceVersion, turns: 0, classes: ['city'], role: 'staffed original bathing court',
  source: row.producer, placement: row.placement, terrainEvidence, native: 'sha256:' + native.sha256 + '#' + canonicalId,
  placementReceipt: 'sha256:' + ochrekeep.pairSha256 + '#' + canonicalId, functional: 'sha256:' + installed.sha256 + '#' + canonicalId,
  originalVisual: 'sha256:' + review.sha256 + '#' + canonicalId };
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry,
  entries: [candidate], payloads: new Map([[sourceVersion, payload]]), candidateOnly: true });
console.log(JSON.stringify({ ...result, priorProductionVersions: 198, archiveReads: Number(archiveRead), transferReads: Number(!archiveRead) }));
