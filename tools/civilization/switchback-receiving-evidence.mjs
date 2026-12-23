import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';

const folder = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const generator = 'mythwrought-world-ascension-v120';
const granitestead = { seed: 1518278573, generator, site: 'civ:surface-v1:1518278573:-1:0' };
const craggrove = { seed: 167826651, generator, site: 'civ:surface-v1:167826651:9:8' };
const release = '20261214-native-ground-granary-rc1';
const visualViews = new Map([
  ['exterior-road', 'a889f00a0731b61029d883a28444babc635bf89f76481134bdb13d5e49298065'],
  ['west-cart-depot', 'a889f00a0731b61029d883a28444babc635bf89f76481134bdb13d5e49298065'],
  ['east-cart-depot', 'a889f00a0731b61029d883a28444babc635bf89f76481134bdb13d5e49298065'],
  ['repair-and-packing', 'a889f00a0731b61029d883a28444babc635bf89f76481134bdb13d5e49298065'],
  ['front-complete', '3f1fabb79911bf2432442bd8f9a2593574fe9a792e034fafb4ccc34bc1ae68e8'],
  ['opposite-facade-roof', '3f1fabb79911bf2432442bd8f9a2593574fe9a792e034fafb4ccc34bc1ae68e8'],
  ['drying-corner', '3f1fabb79911bf2432442bd8f9a2593574fe9a792e034fafb4ccc34bc1ae68e8'],
]);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const unpack = bytes => bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes;
const original = file => readFile(new URL('original-switchback-quarry-' + file + '.json.gz', folder));

export async function verifySwitchbackReceiving(reviewPath, contract, installed, nativeBytes, installedBytes) {
  const [reviewBytes, firstPair, secondPair, terrainBytes] = await Promise.all([readFile(reviewPath),
    original('granitestead-paid-native-stage'), original('craggrove-independent-native-stage-pair'),
    original('craggrove-independent-native-terrain')]);
  const { canonicalId, sourceVersion, turns } = contract;
  assert.deepEqual([sha(nativeBytes), sha(unpack(installedBytes)), sha(firstPair), sha(secondPair), sha(terrainBytes)], [
    '6fe3c0c00cd68a6d3e8839ba833bf8158a67ab4ffbbf3f3a29ccc5e03846d3e6',
    '6d310183c7ca1482fb3368123880e80c7a4fa9f23e98de2f8c2eb04cc23e362b',
    'c7d01ab4eeefddf87f2049c9e1f6592d3e4da2778a2eb5a244ef0d4ed127b38c',
    '819776d0d052877c55d5abbeaf39b37076418ad6760d79ed7f3f426871501dc1',
    '878700232dd4e1227905e629daf2492b8cca0034d97ca7c5f27810ef2c9efd6a',
  ]);
  assert.deepEqual([installed.identity, installed.release, installed.delivery.cycle, installed.worldLease, installed.cold.offline],
    [granitestead, release, 1, true, true]);
  function exactPair(bytes, scope, receipt) {
    const { placement, paving } = JSON.parse(unpack(bytes));
    assert.deepEqual([sha(placement), sha(paving)], [receipt.placementSha256, receipt.pavedStageSha256]);
    assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
    const { stage } = openVillagePlacementStage(paving, scope);
    const plot = stage.plots.find(entry => entry.canonicalId === canonicalId);
    assert.deepEqual([plot?.sourceVersion, plot?.turns], [sourceVersion, turns]);
    assert.ok(stage.road.length > 0);
    return plot;
  }
  exactPair(firstPair, granitestead, installed.receipts);
  const terrain = JSON.parse(unpack(terrainBytes));
  const { accepted } = terrain.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  const second = exactPair(secondPair, craggrove, { ...accepted, placementSha256: accepted.stageSha256 });
  const transform = tradePlacementTransform(contract, second);
  assert.deepEqual(accepted.interiors.route, contract.routeOffset.map(point => transform(point)));
  assert.deepEqual(accepted.interiors.publicCell, transform(contract.publicCell));

  const { schema, sourceVersion: reviewedVersion, views } = JSON.parse(reviewBytes);
  assert.equal(schema, 'mythwrought.switchback-canonical-visual-review.v1');
  assert.equal(reviewedVersion, sourceVersion);
  assert.deepEqual(Object.keys(views).sort(), [...visualViews.keys()].sort());
  const reviewFolder = dirname(resolve(reviewPath));
  for (const [id, plan] of visualViews) {
    const { report, reportSha256, imageSha256, image } = views[id];
    const reportPath = resolve(reviewFolder, report), location = relative(reviewFolder, reportPath);
    assert.ok(location && !isAbsolute(location) && location !== '..' && !location.startsWith('..' + sep));
    const rawReport = await readFile(reportPath);
    assert.equal(sha(rawReport), reportSha256);
    const run = JSON.parse(unpack(rawReport));
    const { visual } = run;
    assert.deepEqual([run.identity, run.receipts, run.release, run.errors, run.exactCold],
      [granitestead, installed.receipts, release, [], true]);
    assert.equal(visual.paidLedgerSha256, run.cold?.ledgerSha256);
    assert.deepEqual([visual.canonicalId, visual.sourceVersion, visual.turns, visual.nativePlanSha256, visual.viewport,
      visual.roofCells, visual.windows, visual.furnishings, visual.offline, visual.glError, visual.contextLost],
    [canonicalId, sourceVersion, turns, plan, { width: 932, height: 430 }, 483, 6, 7, true, 0, false]);
    const capture = visual.captures.find(view => view.id === id);
    assert.equal(capture.filename, id + '.png');
    const imageName = image ?? capture.filename;
    assert.ok(imageName.endsWith('.png') && imageName === basename(imageName));
    assert.ok(capture.pose.onGround && capture.vertices > 0);
    if (id === 'drying-corner') assert.ok(capture.naturalMovement?.consecutiveClear >= 3,
      'The original drying furnishings still require the unobstructed stock capture');
    if (visual.supplemental) assert.ok(capture.residency?.length && capture.residency.every(row => row.resident));
    const png = await readFile(resolve(dirname(reportPath), imageName));
    assert.deepEqual([sha(png), png.length, png.readUInt32BE(16), png.readUInt32BE(20)],
      [imageSha256, capture.bytes, 932, 430]);
    assert.equal(capture.sha256, imageSha256);
  }
  return { originalVisual: 'sha256:' + sha(reviewBytes) + '#' + canonicalId,
    placementReceipt: 'sha256:' + sha(secondPair) + '#' + canonicalId };
}
