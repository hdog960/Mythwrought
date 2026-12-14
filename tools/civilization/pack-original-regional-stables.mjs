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

const [builder, production, output, nativePath, ...witnessPaths] = process.argv.slice(2);
assert.ok(builder && production && output && nativePath && witnessPaths.length >= 2 && witnessPaths.length <= 12 &&
  witnessPaths.length % 2 === 0,
  'Pass the pinned Builder, prior packet, new output, native shelter and pairs of mounted terrain and installed shelter evidence');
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
const [{ catalog, packet, geometry }, nativeBytes, existingFixtures, ...witnessBytes] = await Promise.all([
  openOriginalServiceProduction(production, { builderHead, builderTree }), readFile(nativePath), priorFixtures,
  ...witnessPaths.map(path => readFile(path)),
]);
const native = readReport(nativePath, nativeBytes);
assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
const witnesses = new Map();
for (let index = 0; index < witnessPaths.length; index += 2) {
  const [terrainBytes, installedBytes] = witnessBytes.slice(index, index + 2);
  const stages = readReport(witnessPaths[index], terrainBytes);
  const installed = readReport(witnessPaths[index + 1], installedBytes);
  assert.equal(installed.stage, 'original regional stable sheltered the same owned animal offline');
  assert.deepEqual(installed.errors, []);
  assert.ok(installed.untamedRefused && installed.exactOfflineOwnership);
  assert.equal(installed.recoveredId, installed.cow.entityId);
  const { canonicalId, sourceVersion, turns, origin } = installed.stable;
  const representative = originalRegionalStableShelters.find(stable => stable.canonicalId === canonicalId);
  assert.deepEqual([sourceVersion, turns], [representative.sourceVersion, representative.turns]);
  const { placement, paving = stages.paved } = stages;
  const { stage } = openVillagePlacementStage(placement, installed.identity);
  const { stage: road } = openVillagePlacementStage(paving, installed.identity);
  assert.ok(stage && road.road.length);
  assert.deepEqual(installed.receipts, [sha(placement), sha(paving)]);
  const plot = stage.plots.find(row => row.canonicalId === canonicalId);
  assert.deepEqual([plot.sourceVersion, plot.turns, plot.origin], [sourceVersion, turns, origin]);
  assert.ok(!witnesses.has(canonicalId), 'Use one exact installed receipt per original shelter');
  witnesses.set(canonicalId, { representative, installed, terrainBytes, installedBytes });
}

const payloads = new Map(), entries = [], fixtureOverlays = { ...existingFixtures };
const admitted = new Set(packet.admissions.map(({ canonicalId }) => canonicalId));
for (const stable of originalRegionalStableShelters) {
  const { canonicalId, sourceVersion, turns } = stable;
  if (admitted.has(canonicalId)) continue;
  const row = native.results.find(entry => entry.canonicalId === canonicalId);
  if (!row) continue;
  const mixedRoof = stable.roofAsset === undefined;
  const indexedRoof = stable.roofAsset?.startsWith('pack3:');
  const witness = witnesses.get(canonicalId) ?? (!mixedRoof && !stable.penNames && [...witnesses.values()].find(({ representative }) =>
    indexedRoof ? representative.roofAsset?.startsWith('pack3:') : representative.roofAsset === stable.roofAsset));
  if (!witness) continue;
  const source = sources.get(canonicalId);
  assert.deepEqual([row.state, row.sourceVersion, row.turns, row.producer.path, row.producer.blob],
    ['native-compatible', sourceVersion, turns, source.sourcePath, source.sourceBlob]);
  assert.equal(source.version, sourceVersion);
  assert.deepEqual(row.placement.orientations, [turns]);
  assert.ok(row.nativeSnapshot && row.nativeAccess.walkableCellsChecked > 0 && row.roofAlignment.peak <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
  assert.equal(row.shelter.animal, 'cow');
  assert.equal(row.shelter.liveCoverage, true);
  assert.equal(row.shelter.pens.length, stable.penNames?.length ?? 4);
  if (stable.penNames) assert.deepEqual(row.shelter.pens.map(({ room }) => room), stable.penNames);
  assert.ok(row.shelter.pens.every(pen => pen.certified.length > 0 && pen.certified.every(cell =>
    cell.floor === stable.floor && (mixedRoof || cell.roofAsset === stable.roofAsset))));
  const payload = gunzipSync(await readFile(resolve(nativePath + '.geometry', sourceVersion + '.json.gz')));
  const blueprint = JSON.parse(payload);
  assert.deepEqual([sha(payload), blueprint.id, blueprint.category], [sourceVersion, canonicalId, 'stable']);
  if (mixedRoof) {
    const order = (a, b) => a[0] - b[0] || a[1] - b[1];
    const verifiedColumns = row.shelter.pens.flatMap(({ certified }) => certified.map(cell =>
      [cell.at[0], cell.at[2], cell.roof[1], cell.roofAsset, cell.roofYaw]));
    assert.deepEqual(verifiedColumns.sort(order), stable.columns.toSorted(order));
    const roofs = new Map(blueprint.placements.filter(cell => cell.role === 'roof').map(cell => [cell.at.join(','), cell]));
    for (const [x, z, y, asset, yaw] of stable.columns) {
      const roof = roofs.get([x, y, z].join(','));
      assert.equal(roof?.asset, asset);
      if (asset.startsWith('pack3:')) {
        const orientation = roof.orientation === 'none' ? 'north' : roof.orientation;
        const authoredYaw = ['north', 'east', 'south', 'west'].indexOf(orientation);
        assert.ok(authoredYaw >= 0);
        assert.equal((authoredYaw + turns) % 4, yaw);
      }
    }
  }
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
    native: 'sha256:' + sha(nativeBytes) + '#' + canonicalId,
    functional: 'sha256:' + sha(witness.installedBytes) + '#' + witness.representative.canonicalId,
    installedRepresentativeTerrain: 'sha256:' + sha(witness.terrainBytes) + '#' + witness.installed.identity.site,
    source: row.producer, placement: row.placement });
}
assert.ok(entries.length > 0, 'The native report has no newly qualified version in the installed shelter family');
const outcome = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
if (Object.keys(fixtureOverlays).length)
  await writeFile(resolve(output, 'service-receiving.mjs'), 'export const fixtureOverlays = ' + JSON.stringify(fixtureOverlays, null, 2) + ';\n');
console.log(JSON.stringify({ ...outcome, milliseconds: Math.round(performance.now() - started) }));
