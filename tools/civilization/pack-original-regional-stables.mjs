import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { originalRegionalStableShelters } from '../../src/civilization/original-stable-shelters.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, nativePath, terrainPath, installedPath, ...extra] = process.argv.slice(2);
assert.ok(builder && production && output && nativePath && terrainPath && installedPath && !extra.length,
  'Pass the pinned Builder, prior packet, new output, native shelter, mounted terrain and installed shelter evidence');
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const readReport = (path, bytes) => JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
const stableFurnishings = { 'stone-feed-trough': 'pack5:096', 'pantry-cupboard': 'pack5:085' };
const { builderHead, builderTree, sources } = await openPinnedBuilderSources(builder);
const receivingFile = resolve(production, 'service-receiving.mjs');
const priorFixtures = readFile(receivingFile).then(
  async () => (await import(pathToFileURL(receivingFile))).fixtureOverlays,
  error => {
    if (error.code === 'ENOENT') return {};
    throw error;
  },
);
const [{ catalog, packet, geometry }, nativeBytes, terrainBytes, installedBytes, existingFixtures] = await Promise.all([
  openOriginalServiceProduction(production, { builderHead, builderTree }), readFile(nativePath), readFile(terrainPath), readFile(installedPath),
  priorFixtures,
]);
const native = readReport(nativePath, nativeBytes), stages = readReport(terrainPath, terrainBytes);
const installed = readReport(installedPath, installedBytes);
assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
assert.equal(installed.stage, 'original regional stable sheltered the same owned animal offline');
assert.deepEqual(installed.errors, []);
assert.ok(installed.untamedRefused && installed.exactOfflineOwnership);
assert.equal(installed.recoveredId, installed.cow.entityId);
const { canonicalId: installedId, sourceVersion: installedVersion, turns: installedTurns, origin } = installed.stable;
const representative = originalRegionalStableShelters.find(stable => stable.canonicalId === installedId);
assert.deepEqual([installedVersion, installedTurns], [representative.sourceVersion, representative.turns]);
const { placement, paving = stages.paved } = stages;
const { stage } = openVillagePlacementStage(placement, installed.identity);
const { stage: road } = openVillagePlacementStage(paving, installed.identity);
assert.ok(stage && road.road.length);
assert.deepEqual(installed.receipts, [sha(placement), sha(paving)]);
const plot = stage.plots.find(row => row.canonicalId === installedId);
assert.deepEqual([plot.sourceVersion, plot.turns, plot.origin], [installedVersion, installedTurns, origin]);

const payloads = new Map(), entries = [], fixtureOverlays = { ...existingFixtures };
const indexedRoof = representative.roofAsset.startsWith('pack3:');
for (const stable of originalRegionalStableShelters) {
  if (indexedRoof ? !stable.roofAsset.startsWith('pack3:') : stable.roofAsset !== representative.roofAsset) continue;
  const { canonicalId, sourceVersion, turns } = stable;
  const row = native.results.find(entry => entry.canonicalId === canonicalId);
  if (!row) continue;
  const source = sources.get(canonicalId);
  assert.deepEqual([row.state, row.sourceVersion, row.turns, row.producer.path, row.producer.blob],
    ['native-compatible', sourceVersion, turns, source.sourcePath, source.sourceBlob]);
  assert.equal(source.version, sourceVersion);
  assert.deepEqual(row.placement.orientations, [turns]);
  assert.ok(row.nativeSnapshot && row.nativeAccess.walkableCellsChecked > 0 && row.roofAlignment.peak <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
  assert.equal(row.shelter.animal, 'cow');
  assert.equal(row.shelter.liveCoverage, true);
  assert.equal(row.shelter.pens.length, 4);
  assert.ok(row.shelter.pens.every(pen => pen.certified.length > 0 && pen.certified.every(cell =>
    cell.floor === stable.floor && cell.roofAsset === stable.roofAsset)));
  const payload = gunzipSync(await readFile(resolve(nativePath + '.geometry', sourceVersion + '.json.gz')));
  const blueprint = JSON.parse(payload);
  assert.deepEqual([sha(payload), blueprint.id, blueprint.category], [sourceVersion, canonicalId, 'stable']);
  for (const [index, fixture] of row.fixtureOverrides) {
    const original = blueprint.placements[index];
    assert.equal(original.role, 'furnishing');
    assert.deepEqual([original.asset, Object.keys(fixture)], [stableFurnishings[fixture.variant], ['variant']]);
  }
  if (indexedRoof) assert.equal(row.fixtureOverrides.filter(([, patch]) => patch.variant === 'stone-feed-trough').length, row.shelter.pens.length);
  else assert.equal(row.fixtureOverrides.length, 0);
  assert.ok(!catalog.sources.some(entry => entry.canonicalId === canonicalId));
  assert.ok(!packet.admissions.some(entry => entry.canonicalId === canonicalId));
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
    sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  payloads.set(sourceVersion, payload);
  geometry[sourceVersion] = canonicalId === 'r1:stable:enchanted-forest:small:004' ?
    'negative743-woodland' : 'ordinary-desert-production/services';
  if (row.fixtureOverrides.length) fixtureOverlays[canonicalId] = { sourceVersion, overrides: row.fixtureOverrides };
  entries.push({ canonicalId, sourceVersion, turns, classes: ['village'], role: 'owned animal shelter',
    nativeSnapshot: row.nativeSnapshot, coveredPens: row.shelter.pens.map(({ room }) => room),
    roofPeakVertices: row.roofAlignment.peak, fixtureOverrides: row.fixtureOverrides,
    native: 'sha256:' + sha(nativeBytes) + '#' + canonicalId, functional: 'sha256:' + sha(installedBytes) + '#' + installedId,
    installedRepresentativeTerrain: 'sha256:' + sha(terrainBytes) + '#' + installed.identity.site,
    source: row.producer, placement: row.placement });
}
assert.ok(entries.length > 0, 'The native report has no newly qualified version in the installed shelter family');
const outcome = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
if (Object.keys(fixtureOverlays).length)
  await writeFile(resolve(output, 'service-receiving.mjs'), 'export const fixtureOverlays = ' + JSON.stringify(fixtureOverlays, null, 2) + ';\n');
console.log(JSON.stringify({ ...outcome, milliseconds: Math.round(performance.now() - started) }));
