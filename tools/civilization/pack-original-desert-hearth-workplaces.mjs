import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { originalDesertHearthWorkplaces } from '../../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { barnProductionForStockPolicy, saltwindGrainStockPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, nativePath, installedPath, ...terrainPaths] = process.argv.slice(2);
assert.ok(builder && production && output && nativePath && installedPath && terrainPaths.length >= 2);
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => {
  const bytes = await readFile(path);
  return { path, sha256: sha(bytes), report: JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes) };
};
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const [{ catalog, packet, geometry }, native, installed, ...terrains] = await Promise.all([
  openOriginalServiceProduction(production, { builderHead, builderTree }),
  read(nativePath), read(installedPath), ...terrainPaths.map(read),
]);
for (const { report } of [native, ...terrains]) assert.deepEqual([report.builderHead, report.builderTree], [builderHead, builderTree]);
for (const { report } of terrains) assert.deepEqual([report.site.biome, report.site.classification, report.saveUnchanged],
  ['desert', 'village', true]);
assert.equal(new Set(terrains.map(({ report }) => report.seed)).size, terrains.length);
const playback = installed.report;
assert.equal(playback.stage, 'ordinary placement, resident registration and offline evidence verified');
assert.deepEqual(playback.errors, []);
assert.ok(playback.offline && playback.cold.exactLedger && playback.cold.exactReceipts &&
  playback.bath.attendant.actor.grounded && playback.bath.attendant.intent === 'attend-warm-room' &&
  playback.barn.worker.actor.grounded && playback.barn.worker.completedCycles >= playback.barn.grain.cycle &&
  playback.barn.grain.cycle > 0 && playback.barn.grain.quantity > 0);
const witnessedGrain = barnProductionForStockPolicy(saltwindGrainStockPolicy);
assert.deepEqual([playback.barn.grain.merchantId, playback.barn.grain.itemId, playback.bath.label],
  [witnessedGrain.canonicalId, witnessedGrain.itemId, 'Saffron Court Bathhouse']);
assert.ok(playback.barn.inventory.stock[witnessedGrain.itemId] >= 1);

const controls = new Map([
  ['farm-barn', witnessedGrain.canonicalId],
  ['bathhouse', 'r1:bathhouse:desert:medium:001'],
]);
function materialCounts(blueprint) {
  const counts = new Map();
  for (const { asset, variant, numericId } of blueprint.placements) {
    const key = JSON.stringify([asset, variant ?? null, numericId ?? null]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
const entries = [], payloads = new Map();
const admitted = new Set(packet.admissions.map(({ canonicalId }) => canonicalId));
const representativeWorkplaces = new Set(['r1:farm-barn:desert:small:001', 'r1:bathhouse:desert:small:001']);
let archiveReads = 0, transferReads = 0;
for (const binding of originalDesertHearthWorkplaces) {
  const { canonicalId, sourceVersion, turns, stockPolicyRevision, ...workplace } = binding;
  if (admitted.has(canonicalId) || !representativeWorkplaces.has(canonicalId)) continue;
  const source = sources.get(canonicalId), row = native.report.results.find(member => member.canonicalId === canonicalId);
  assert.deepEqual([source.version, row.sourceVersion, row.state, row.turns, row.producer.path, row.producer.blob, row.fixtureOverrides],
    [sourceVersion, sourceVersion, 'native-compatible', turns, source.sourcePath, source.sourceBlob, []]);
  assert.deepEqual(row.workday.nativeBinding, { canonicalId, sourceVersion, turns, ...workplace });
  assert.ok(row.nativeSnapshot && row.workday.verifiedMovementTicks.every(ticks => ticks > 0));
  const terrainEvidence = [];
  for (const { path, sha256, report } of terrains) {
    const placement = report.results.find(member => member.canonicalId === canonicalId && member.sourceVersion === sourceVersion);
    assert.equal(placement?.state, 'native-placement');
    const { accepted } = placement;
    const stage = await readFile(path + '.' + canonicalId.replaceAll(':', '-') + '.stage.json');
    assert.equal(sha(stage), accepted.stageSha256);
    assert.deepEqual([accepted.turns, accepted.interiors.occupation], [turns, binding.occupation]);
    terrainEvidence.push({ seed: report.seed, report: sha256, stage: accepted.stageSha256 });
  }
  const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, nativePath + '.geometry');
  archiveReads += Number(archiveRead);
  transferReads += Number(!archiveRead);
  const representativeId = controls.get(blueprint.category), representative = sources.get(representativeId);
  assert.ok(representative && admitted.has(representativeId));
  const control = await readFile(resolve(production, '..', geometry[representative.version], representative.version + '.json.gz'));
  const representativeBlueprint = JSON.parse(gunzipSync(control));
  authenticatePinnedBlueprint(representativeBlueprint, representative);
  const covered = materialCounts(representativeBlueprint);
  for (const [material, count] of materialCounts(blueprint)) assert.ok(count <= covered.get(material),
    'Different original material or greater density requires its own installed evidence');
  if (stockPolicyRevision) {
    const policy = barnProductionForStockPolicy(stockPolicyRevision);
    assert.deepEqual([policy.canonicalId, policy.itemId, policy.capacity], [canonicalId, witnessedGrain.itemId, witnessedGrain.capacity]);
  } else assert.equal(binding.occupation, 'bath-attendant');
  const payload = Buffer.from(JSON.stringify(blueprint));
  assert.equal(sha(payload), sourceVersion);
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
    sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  payloads.set(sourceVersion, payload);
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  entries.push({ canonicalId, sourceVersion, turns, classes: ['village'], role: binding.occupation,
    nativeSnapshot: row.nativeSnapshot, source: row.producer, placement: row.placement, terrainEvidence,
    intrinsic: 'sha256:' + native.sha256 + '#' + canonicalId,
    native: 'sha256:' + terrainEvidence[0].report + '#' + canonicalId,
    functional: 'sha256:' + installed.sha256 + '#' + representativeId });
}
assert.ok(entries.length, 'No new original Desert workplace passed all receiving checks');
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
console.log(JSON.stringify({ ...result, archiveReads, transferReads, milliseconds: Math.round(performance.now() - started) }));
