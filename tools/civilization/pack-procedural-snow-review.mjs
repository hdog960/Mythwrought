import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { review as previous } from '../../assets/civilization/seed27193-v55-snow/review.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';

const [stagePath] = process.argv.slice(2);
assert.ok(stagePath, 'Pass the exact procedural Snow placement and paving stage');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-12/', import.meta.url);
const assets = new URL('../../assets/civilization/seed27193-v55-snow/', import.meta.url);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const [nativeBytes, stockBytes, fixtureBytes, catalogBytes, approvalBytes] = await Promise.all([
  readFile(new URL('v736-snow-native-cohort.json', evidence)),
  readFile(new URL('v736-snow-stock-visuals.json', evidence)), readFile(stagePath),
  readFile(new URL('catalog.json.gz', assets)).then(gunzipSync),
  readFile(new URL('approvals.json.gz', assets)).then(gunzipSync),
]);
const native = JSON.parse(nativeBytes), stock = JSON.parse(stockBytes);
const fixture = JSON.parse(stagePath.endsWith('.gz') ? gunzipSync(fixtureBytes) : fixtureBytes);
const packet = JSON.parse(approvalBytes), { scope } = previous;
assert.equal(digest(catalogBytes), previous.indexSha256);
assert.equal(digest(approvalBytes), previous.approvalSha256);
assert.deepEqual(native.scope, scope);
assert.deepEqual(packet.scope, scope);
assert.equal(native.builderHead, previous.builderHead);
assert.equal(packet.builderHead, previous.builderHead);
assert.equal(packet.indexSha256, previous.indexSha256);
assert.equal(stock.seed, scope.seed);
assert.equal(stock.generator, scope.generator);
assert.equal(stock.site, scope.site);
const placementSha256 = digest(fixture.placement), pavedStageSha256 = digest(fixture.paved);
assert.equal(native.materialized.placementSha256, placementSha256);
assert.equal(native.materialized.paved.stageSha256, pavedStageSha256);
assert.equal(stock.placementSha256, placementSha256);
assert.ok(stock.exactColdWorld && stock.snowVillage.exactColdSidecars && stock.snowVillage.exactPavingAfterStockSave &&
  stock.snowVillage.exactRoadReceiptRetry && stock.primaryPlacementIdentities.foreignPoseRefused);
assert.deepEqual([stock.placementReceiptRevision, stock.road.receiptRevision], [1, 2]);
const { stage: placement } = openVillagePlacementStage(fixture.placement, scope);
const { stage: paving } = openVillagePlacementStage(fixture.paved, scope);
assert.equal(digest(JSON.stringify(placement.before)), previous.priorSaveSha256);
assert.deepEqual(placement.plots, stock.primaryPlacementIdentities.recordedPlacements);
assert.deepEqual(placement.plots, native.plotted.map(({ id, version, origin, turns }) =>
  ({ canonicalId: id, sourceVersion: version, origin, turns })));
assert.equal(placement.plots.length, 6);
assert.equal(native.linkLengths.length, 5);
assert.equal(paving.road.length, 457);
assert.equal(paving.road.length, stock.road.pavingCells);
assert.equal(stock.snowCaptures.length, placement.plots.length);
assert.deepEqual(new Map(previous.selection.map(row => [row.canonicalId, row.sourceVersion])),
  new Map(placement.plots.map(row => [row.canonicalId, row.sourceVersion])));

const receipts = await Promise.all(placement.plots.map(async plot => {
  const { canonicalId, sourceVersion } = plot;
  const approach = native.materialized.buildings.find(row => row.id === canonicalId);
  assert.ok(approach?.exteriorWalk.frames > 0);
  const capture = stock.snowCaptures.find(row => row.canonicalId === canonicalId);
  assert.equal(capture.sourceVersion, sourceVersion);
  assert.deepEqual(capture.origin, plot.origin);
  assert.equal(capture.turns, plot.turns);
  assert.equal(capture.render.glError, 0);
  assert.equal(capture.render.contextLost, false);
  assert.equal(capture.render.pose.onGround, true);
  assert.match(capture.file, /^[a-z0-9-]+\.png$/);
  const image = await readFile(new URL('v736-snow-visuals/' + capture.file, evidence));
  assert.equal(image.length, capture.bytes);
  assert.equal(digest(image), capture.sha256);
  return { ...plot, approach, capture };
}));
const reviewBytes = Buffer.from(JSON.stringify({
  scope, admission: 'reviewed-native-snow-scope', builderHead: previous.builderHead,
  placementSha256, pavedStageSha256, native: digest(nativeBytes), installed: digest(stockBytes), receipts,
}, null, 2) + '\n');
const admissions = receipts.map(({ canonicalId, sourceVersion, capture }) => {
  const source = packet.admissions.find(row => row.canonicalId === canonicalId);
  assert.equal(source.sourceVersion, sourceVersion);
  return { ...source, receipts: {
    structural: source.receipts.structural,
    functional: 'sha256:' + digest(nativeBytes) + '#' + canonicalId,
    visual: 'sha256:' + capture.sha256,
    placement: 'sha256:' + placementSha256,
    approval: 'sha256:' + digest(reviewBytes) + '#' + canonicalId,
  } };
});
const nextPacket = Buffer.from(JSON.stringify({ ...packet, placementSha256, pavedStageSha256, admissions }));
const metadata = {
  procedural: true, placementSha256, pavedStageSha256, selection: placement.plots,
  approvalName: 'procedural-approvals.json', approvalBytes: nextPacket.length, approvalSha256: digest(nextPacket),
};
const reviewFile = "import { review as previous } from './review.mjs';\n\nexport const review = {\n  ...previous,\n" +
  JSON.stringify(metadata, null, 2).slice(2, -2) + '\n};\n';
await Promise.all([
  writeFile(new URL('procedural-approvals.json.gz', assets), gzipSync(nextPacket, { level: 9 })),
  writeFile(new URL('procedural-review.mjs', assets), reviewFile),
  writeFile(new URL('v745-procedural-snow-scoped-review.json', evidence), reviewBytes),
]);
console.log('Packed the six exact Snow source approvals against the reviewed procedural placement and roads.');
