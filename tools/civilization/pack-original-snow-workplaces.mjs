import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { originalSnowHearthWorkplaces } from '../../src/civilization/original-snow-hearth-workplaces.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, nativePath, ...proofPaths] = process.argv.slice(2);
assert.ok(builder && production && output && nativePath && proofPaths.length > 0 && proofPaths.length % 2 === 0,
  'Pass the frozen Builder, prior catalog, output, native cohort, and pairs of terrain and installed reports.');
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function read(path) {
  const bytes = await readFile(path);
  return { report: JSON.parse(bytes), digest: sha(bytes) };
}
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const [{ catalog, packet, geometry }, native] = await Promise.all([
  openOriginalServiceProduction(production, { builderHead, builderTree }), read(nativePath),
]);
assert.deepEqual([native.report.builderHead, native.report.builderTree], [builderHead, builderTree]);
const entries = [], payloads = new Map();
let archiveReads = 0, transferReads = 0;

for (let index = 0; index < proofPaths.length; index += 2) {
  const [terrainPath, installedPath] = proofPaths.slice(index, index + 2);
  const [terrain, installed] = await Promise.all([read(terrainPath), read(installedPath)]);
  const playback = installed.report;
  const { canonicalId, sourceVersion, occupation } = playback.original;
  const binding = originalSnowHearthWorkplaces.find(workplace => workplace.canonicalId === canonicalId);
  const { stockPolicyRevision, ...contract } = binding;
  const source = sources.get(canonicalId);
  const row = native.report.results.find(result => result.canonicalId === canonicalId);
  assert.deepEqual([source.version, row.sourceVersion, row.state, row.producer.path, row.producer.blob, row.fixtureOverrides],
    [sourceVersion, sourceVersion, 'native-compatible', source.sourcePath, source.sourceBlob, []]);
  assert.deepEqual(row.workday.nativeBinding, contract);
  assert.ok(row.nativeSnapshot && row.nativeAccess.walkableCellsChecked && row.workday.verifiedMovementTicks.every(ticks => ticks > 0));
  assert.ok(!catalog.sources.some(asset => asset.canonicalId === canonicalId));
  assert.ok(!packet.admissions.some(entry => entry.canonicalId === canonicalId));

  const { report: surveyed } = terrain;
  assert.deepEqual([surveyed.builderHead, surveyed.builderTree, surveyed.site.biome, surveyed.site.classification, surveyed.saveUnchanged],
    [builderHead, builderTree, 'snow', 'village', true]);
  assert.deepEqual(playback.scope, { site: surveyed.site.id, seed: surveyed.seed, generator: surveyed.generator });
  const placed = surveyed.results.find(result => result.canonicalId === canonicalId && result.sourceVersion === sourceVersion);
  assert.equal(placed.state, 'native-placement');
  const { accepted } = placed;
  assert.deepEqual([accepted.turns, accepted.interiors.occupation, occupation], [binding.turns, binding.occupation, binding.occupation]);
  const { placement, paving } = (await read(terrainPath + '.' + canonicalId.replaceAll(':', '-') + '.workplace.json')).report;
  assert.deepEqual([sha(placement), sha(paving)], [accepted.stageSha256, accepted.pavedStageSha256]);
  assert.deepEqual(playback.receipts, { placementSha256: accepted.stageSha256, pavedStageSha256: accepted.pavedStageSha256 });
  const plot = openVillagePlacementStage(placement, playback.scope).stage.plots.find(plot => plot.canonicalId === canonicalId);
  assert.deepEqual([plot.sourceVersion, plot.turns, plot.origin], [sourceVersion, binding.turns, accepted.origin]);
  assert.ok(openVillagePlacementStage(paving, playback.scope).stage.road.length);
  const worker = stockPolicyRevision ? playback.barnWorkday : playback.bathWorkday;
  assert.equal(playback.stage, 'original Snow workplace staffed, served its visitor and recovered offline');
  assert.deepEqual(playback.errors, []);
  assert.ok(worker.actor.grounded && worker.intent === binding.intents.rest[binding.publicShift]);
  assert.deepEqual(playback.cold, { exactLedger: true, exactReceipts: true, recoveredWorker: worker.id,
    offline: true, glError: 0, contextLost: false });
  const visitor = stockPolicyRevision ? playback.barnStance : playback.bathStance;
  const [x, y, z] = accepted.interiors.publicCell;
  assert.ok(visitor.onGround && !visitor.creative && Math.hypot(visitor.x - x - .5, visitor.feet - y, visitor.z - z - .5) < .03);
  if (stockPolicyRevision) {
    const { grain } = playback, itemId = 'artifice:material:threshed-grain';
    const purchase = JSON.parse(grain.purchase.outcome);
    assert.deepEqual([purchase.merchantId, purchase.itemId, purchase.side, purchase.quantity, purchase.totalUnits],
      [canonicalId, itemId, 'buy', 1, 120]);
    assert.deepEqual([grain.restock.merchantId, grain.restock.itemId], [canonicalId, itemId]);
    assert.ok(grain.restock.cycle > 0 && grain.restock.cycle <= worker.completedCycles && grain.inventory.stock[itemId] === 1);
  }

  const transferred = await readOriginalGeometryTransfer(inherited, source, nativePath + '.geometry');
  archiveReads += Number(transferred.archiveRead);
  transferReads += Number(!transferred.archiveRead);
  const payload = Buffer.from(JSON.stringify(transferred.blueprint));
  assert.equal(sha(payload), sourceVersion);
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
    sourceBlob: source.sourceBlob, producerId: transferred.blueprint.id, bytes: payload.length });
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  payloads.set(sourceVersion, payload);
  entries.push({ canonicalId, sourceVersion, turns: binding.turns, classes: ['village'], role: occupation,
    nativeSnapshot: row.nativeSnapshot, source: row.producer, placement: row.placement,
    intrinsic: 'sha256:' + native.digest + '#' + canonicalId, native: 'sha256:' + terrain.digest + '#' + canonicalId,
    functional: 'sha256:' + installed.digest + '#' + canonicalId });
}
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
console.log(JSON.stringify({ ...result, archiveReads, transferReads, milliseconds: Math.round(performance.now() - started) }));
