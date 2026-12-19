import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createManual14Layer, MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { VoxelWorld } from '../../src/voxel.mjs';

const [reconciliationPath, output, ...extra] = process.argv.slice(2);
assert.ok(reconciliationPath && output && !extra.length, 'Pass the frozen reconciliation gzip and new private output directory');
const sha = value => createHash('sha256').update(value).digest('hex');
const began = performance.now();
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const bytes = await readFile(reconciliationPath);
const reconciliation = JSON.parse(gunzipSync(bytes));
const { builderHead, builderTree, architectureSha256, originalVersions, admitted } = reconciliation;
assert.deepEqual([builderHead, builderTree, originalVersions], ['adcdef7351e4c18a0129c50624cad4f7889e828b', '37724a4ae58188243c8482dc97f36ba1cdc39b37', 3030]);
assert.equal(new Set(reconciliation.reconciliation.map(row => row.canonicalId)).size, originalVersions);
const overlay = reconciliation.reconciliation.filter(row => row.dependency === 'canonical construction overlay residency');
const bounded = overlay.filter(row => row.constructionBound?.owner === 'manual14');
const adjacent = overlay.filter(row => !row.constructionBound);
assert.deepEqual([bounded.length, adjacent.length, overlay.length], [382, 14, 396]);
const excess = bounded.toSorted((a, b) => a.constructionBound.minimumCells - b.constructionBound.minimumCells ||
  a.canonicalId.localeCompare(b.canonicalId)).map(({ canonicalId, sourceVersion, eligibleClasses, family, biome, category, size,
    constructionBound, inherited, runtimeEvidence }) => {
  assert.ok(constructionBound.minimumCells > MANUAL14_MAX_CELLS && constructionBound.limit === MANUAL14_MAX_CELLS);
  return { canonicalId, sourceVersion, family, biome, category, size, eligibleClasses, constructionBound, inherited,
    ...(runtimeEvidence?.length && { runtimeEvidence }) };
});
const exceptions = adjacent.map(({ canonicalId, sourceVersion, eligibleClasses, runtimeEvidence }) => {
  assert.ok(runtimeEvidence.every(row => row.state === 'exception') && runtimeEvidence.some(row => row.reason.includes('overlay placement limit')));
  return { canonicalId, sourceVersion, eligibleClasses, runtimeEvidence };
});
const observedOwners = Object.fromEntries(Map.groupBy(exceptions, ({ runtimeEvidence }) => runtimeEvidence.find(
  row => row.reason.includes('overlay placement limit')).reason).entries().map(([reason, group]) => [reason, group.length]));
assert.deepEqual(observedOwners, { 'Pack 3 overlay placement limit': 13, 'Pack 1/4 overlay placement limit': 1 });
const queue = {
  scope: 'Source-count separation for isolated qualification',
  reconciliation: { path: basename(reconciliationPath), sha256: sha(bytes), architectureSha256, builderHead, builderTree, originalVersions, admitted },
  manual14LegacyLimit: MANUAL14_MAX_CELLS,
  minimumAndMaximumOriginalCells: [excess[0].constructionBound.minimumCells, excess.at(-1).constructionBound.minimumCells],
  manual14ByBiome: Object.fromEntries(Map.groupBy(excess, row => row.biome).entries().map(([biome, rows]) => [biome, rows.length])),
  independentlyRecordedAdjacentReasons: observedOwners,
  authoredExcess: excess,
  adjacentExceptions: exceptions,
  derivedGeometryReads: 0,
  newCompatibilityOrProductionApprovals: 0,
};

const fixtures = [
  { name: 'Sunford City', site: 'civ:surface-v1:1775983142:13:-2', plots: 20, cells: 1148,
    archive: 'ordinary-sunford-city-v1188-native-construction-and-paving.json.gz',
    archiveSha256: '46a4d424df0c32f22f5f613945004b0981df2489eaf7a20befbe07a14688e605',
    pavingSha256: '1c863e7252a15a6b12a6fbf79d53e5ac6b8936642387b0d4a0c2bd05c5519350' },
  { name: 'Second Desert Town', site: 'civ:surface-v1:1775983142:-2:-2', plots: 14, cells: 987,
    archive: 'ordinary-second-desert-town-v1108-native-stages.json.gz',
    archiveSha256: '4292f395a9b5dba602671a2b883eb5eadb33c5c991031c93eac2e83b1fac4c75',
    pavingSha256: '6dd11b16235c4e902f6bf45274f871afb1081cfce2f9ab077a2d469c6bcd5f9e' },
];
const sites = await Promise.all(fixtures.map(async fixture => {
  const archive = await readFile(new URL(fixture.archive, evidence));
  assert.equal(sha(archive), fixture.archiveSha256);
  const { placement, paving } = JSON.parse(gunzipSync(archive));
  const scope = villagePlacementStageScope(paving);
  assert.deepEqual([scope.seed, scope.generator, scope.site, sha(paving)],
    [1775983142, 'mythwrought-world-ascension-v56', fixture.site, fixture.pavingSha256]);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const { stage } = openVillagePlacementStage(paving, scope);
  const [primary, previousGood] = stage.staged.manual14;
  const { format, seed, entries } = JSON.parse(primary);
  assert.deepEqual([seed, entries.length, stage.plots.length], [scope.seed, fixture.cells, fixture.plots]);
  return { ...fixture, scope, ownerFormat: format, placementSha256: sha(placement),
    separateEntryHistorySha256: sha(JSON.stringify(stage.before)),
    separateTerrainHistory: { beforeBaseSha256: sha(JSON.stringify(stage.before.base)), afterBaseSha256: sha(JSON.stringify(stage.staged.base)),
      afterPack2Sha256: sha(JSON.stringify(stage.staged.pack2)) },
    primarySha256: sha(primary), previousGoodSha256: previousGood && sha(previousGood),
    entries };
}));
assert.equal(new Set(sites.map(site => site.separateEntryHistorySha256)).size, sites.length);
assert.equal(new Set(sites.map(site => site.separateTerrainHistory.afterBaseSha256)).size, sites.length);
assert.equal(new Set(sites.map(site => site.ownerFormat)).size, 1);
const entries = sites.flatMap(site => site.entries).toSorted((a, b) =>
  a.at[1] - b.at[1] || a.at[2] - b.at[2] || a.at[0] - b.at[0]);
assert.equal(entries.length, 2135);
assert.equal(new Set(entries.map(row => row.at.join(','))).size, 2135);
const diagnostic = { format: sites[0].ownerFormat, seed: sites[0].scope.seed, entries };
const nativeRefusal = 'Foreign, damaged or oversized manual 1/4 sidecar';
const legacy = createManual14Layer(new VoxelWorld(diagnostic.seed));
assert.throws(() => legacy.restore(diagnostic), { message: nativeRefusal });
assert.equal(legacy.size(), 0);
const union = {
  scope: 'Storage-only projection of two independently accepted native receipt histories',
  sameSeed: diagnostic.seed,
  generator: sites[0].scope.generator,
  originalShapeCount: entries.length,
  rawProjectionSha256: sha(JSON.stringify(diagnostic)),
  rawProjectionCodeUnits: JSON.stringify(diagnostic).length,
  disjointCoordinates: true,
  nativeUnionRefusal: nativeRefusal,
  legacyLimit: MANUAL14_MAX_CELLS,
  sites,
  coPlacementQualified: false,
  newCompatibilityOrProductionApprovals: 0,
};
await mkdir(output);
for (const [name, report] of [['manual14-affected-frozen-queue.json.gz', queue], ['manual14-city-town-storage-control.json.gz', union]]) {
  const gzip = gzipSync(JSON.stringify(report) + '\n', { level: 9 });
  await writeFile(resolve(output, name), gzip, { flag: 'wx' });
  console.log(JSON.stringify({ name, sha256: sha(gzip), bytes: gzip.length }));
}
console.log(JSON.stringify({ elapsedMilliseconds: Math.round(performance.now() - began), disjointRows: entries.length,
  cohortRows: excess.length, adjacentRows: exceptions.length }));
