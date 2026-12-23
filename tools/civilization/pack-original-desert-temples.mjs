import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { desertTempleServices } from '../../src/civilization/settlement-temple.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, transfers, first, independent, readbacks, ...evidenceFiles] = process.argv.slice(2);
const additionalTerrain = evidenceFiles.filter(value => value.startsWith('--terrain='));
const installedFiles = evidenceFiles.filter(value => !additionalTerrain.includes(value));
const terrainFiles = [first, independent, ...additionalTerrain.map(value => value.slice('--terrain='.length))];
assert.ok(builder && production && output && transfers && first && independent && readbacks && installedFiles.length > 0 &&
  installedFiles.length <= desertTempleServices.length - 1 && new Set(installedFiles).size === installedFiles.length &&
  terrainFiles.every(Boolean) && new Set(terrainFiles).size === terrainFiles.length,
'Pass BUILDER PRODUCTION OUTPUT TRANSFERS FIRST_SITE SECOND_SITE NATIVE_ALTARS, optional --terrain=REPORT and one installed report per original temple.');
const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const receipt = (bytes, id) => 'sha256:' + sha(bytes) + '#' + id;
const openEvidence = async path => {
  const bytes = await readFile(path);
  return { bytes, data: JSON.parse(bytes) };
};
const [{ builderHead, builderTree, git, inherited, sources }, terrain, altars, installed] = await Promise.all([
  openPinnedBuilderSources(builder), Promise.all(terrainFiles.map(openEvidence)), openEvidence(readbacks),
  Promise.all(installedFiles.map(openEvidence)),
]);
assert.ok(new Set(terrain.map(({ data }) => data.seed)).size >= 2);
assert.equal(new Set(installed.map(({ data }) => data.canonicalId)).size, installed.length);
assert.equal(new Set(installed.map(({ data }) => data.release)).size, 1);
for (const { data } of terrain) {
  assert.deepEqual([data.builderHead, data.builderTree], [builderHead, builderTree]);
  assert.ok(data.saveUnchanged && data.site.biome === 'desert' && settlementClassForSite(data.site.id) === 'city');
}
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
const { createTradeFixtureContract } = await import(pathToFileURL(resolve(builder, 'tools/building-pool/fixture-placement-contracts.mjs')));
const entries = [], payloads = new Map();
let archiveReads = 0;

for (const { bytes: installedBytes, data: proof } of installed) {
  const { canonicalId, sourceVersion } = proof;
  const contract = desertTempleServices.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  assert.ok(contract?.fitting);
  const original = sources.get(canonicalId), metadata = inherited.get(canonicalId);
  assert.deepEqual([metadata.category, metadata.biome], ['temple', 'desert']);
  assert.ok(['medium', 'large'].includes(metadata.size));
  assert.deepEqual([original.version, git('rev-parse', builderHead + ':' + original.sourcePath)], [sourceVersion, original.sourceBlob]);
  assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !packet.admissions.some(row => row.canonicalId === canonicalId));
  const [{ blueprint, archiveRead }, visual] = await Promise.all([
    readPinnedBlueprint(inherited, original, transfers),
    openEvidence(resolve(builder, 'docs/building-pool/unified', original.visualEvidence)),
  ]);
  archiveReads += Number(archiveRead);
  const { captures, sourceRef, sourceBlob, version } = visual.data;
  assert.deepEqual([sourceRef, sourceBlob, version], [original.sourceRef, original.sourceBlob, sourceVersion]);
  assert.ok(captures.length >= 6 && captures.every(row => row.mode === 'physical' && row.gpuError === 0 && row.foreground > 0));
  assert.deepEqual([blueprint.extents.x, blueprint.extents.z], [contract.extents.x, contract.extents.z]);
  const [x, y, z] = contract.altar;
  const same = (first, second) => first.every((coordinate, axis) => coordinate === second[axis]);
  assert.ok(blueprint.routeTargets.some(row => same([row.x, row.y, row.z], contract.altar)));
  assert.ok(blueprint.voxels.some(row => same([row.x, row.y, row.z], contract.fitting.point) &&
    row.kind === 'fixture' && row.material === 'pack1:002' && row.role.endsWith('altar')));
  assert.ok(blueprint.nativeMaterialOverrides.some(row => row.asset === 'live:wood' && same(row.at, [x, y - 1, z])));
  assert.ok(blueprint.nativeMaterialOverrides.some(row => row.asset === 'live:stone' && same(row.at, contract.fitting.point)));

  const placement = createTradeFixtureContract(blueprint, { sourceVersion, turns: 0, maxFoundationCells: 3000 });
  assert.deepEqual([placement.dimensions, placement.orientations], [metadata.dimensions, [0]]);
  const placements = terrain.flatMap(({ bytes, data }) => {
    const row = data.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
    if (row?.state !== 'native-placement') return [];
    const { accepted } = row;
    assert.ok(accepted.turns === 0 && accepted.foundations > 0 && accepted.mountedEntrances.length === placement.entrances.length &&
      accepted.interiors.reachedPositions >= blueprint.routeTargets.length && accepted.interiors.clearRouteEdges > 0);
    const point = tradePlacementTransform(blueprint, accepted)(contract.altar);
    assert.deepEqual(altars.data.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion &&
      row.seed === data.seed && (row.site === undefined || row.site === data.site.id) &&
      (row.stageSha256 === undefined || row.stageSha256 === accepted.stageSha256))?.point, point);
    return [{ seed: data.seed, site: data.site.id, generator: data.generator, point, ...accepted, evidence: receipt(bytes, canonicalId) }];
  });
  assert.ok(new Set(placements.map(row => row.seed)).size >= 2, 'Original temple needs verified placements on two independent seeds');
  const active = placements.find(row => row.seed === proof.identity.seed && row.site === proof.identity.site &&
    row.generator === proof.identity.generator && row.stageSha256 === proof.stageSha256);
  assert.ok(active && proof.temple.worldExact && proof.cold.offline && proof.cold.exactLedger);
  assert.deepEqual([proof.stage, proof.errors, proof.temple.visit.point, proof.temple.key, proof.temple.covenant],
    ['original temple discovery and covenant recovered byte for byte offline', [], active.point,
      contract.temple.discoveryKey, contract.temple.covenant]);
  assert.equal(JSON.parse(proof.temple.joined.state).divinity.core.active, contract.temple.covenant);

  const payload = Buffer.from(JSON.stringify(blueprint));
  assert.equal(sha(payload), sourceVersion);
  catalog.sources.push({ ...original, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: original.sourcePath,
    sourceExport: original.sourceExport, sourceBlob: original.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  payloads.set(sourceVersion, payload);
  entries.push({ canonicalId, sourceVersion, classes: ['city'], turns: 0, role: 'original temple and Religion service',
    native: active.evidence, installedStage: active.stageSha256, originalAltar: receipt(altars.bytes, canonicalId),
    versionScopedPlacements: placements, originalVisual: receipt(visual.bytes, canonicalId), functional: receipt(installedBytes, canonicalId),
    covenant: contract.temple.covenant, source: { path: original.sourcePath, blob: original.sourceBlob }, placement });
}

const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
console.log(JSON.stringify({ ...result, archiveReads, transferReads: payloads.size - archiveReads,
  milliseconds: Math.round(performance.now() - began) }));
