import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage, verifyOpenHearthAccess } from './village-plot-replay.mjs';

const [builder, bounded, stagePath] = process.argv.slice(2);
assert.ok(builder && bounded && stagePath && process.argv.length === 5, 'Pass the pinned Builder, exact bounded directory and seed 42 city archive.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const sha = value => createHash('sha256').update(value).digest('hex');
const prior = new URL('../../docs/developer-checkpoints/evidence/', import.meta.url);
const [{ builderHead, sources, ledger, createBuildingCatalog }, manifest, { placement, paved }, intake, native, technical] = await Promise.all([
  openPinnedBuilderSources(builder), read(join(bounded, 'manifest.json')), read(stagePath),
  read(new URL('2026-12-05/v337-original-catalog-city-admission.json', prior)),
  read(new URL('2026-12-04/v335-original-catalog-adaptive-city-native.json', prior)),
  read(new URL('2026-12-05/v337-original-catalog-city-technical-candidates.json', prior)),
]);
const scope = villagePlacementStageScope(placement);
assert.deepEqual(scope, intake.scope);
assert.deepEqual(scope, native.scope);
assert.equal(builderHead, intake.builderHead);
assert.equal(builderHead, native.builderHead);
assert.equal(sha(placement), intake.cityStageSha256);
assert.equal(sha(paved), intake.pavedStageSha256);
assert.equal(sha(paved), native.native.paved.stageSha256);
const { stage: primary } = openVillagePlacementStage(placement, scope);
const { stage: roads } = openVillagePlacementStage(paved, scope);
assert.deepEqual(roads.before, primary.staged);
assert.deepEqual(roads.plots, primary.plots);
assert.deepEqual(primary.plots, native.selection);
assert.deepEqual(primary.plots, technical.selection);
assert.equal(technical.builderHead, builderHead);
assert.equal(technical.placementSha256, sha(placement));
assert.equal(technical.pavedStageSha256, sha(paved));
assert.ok(technical.candidates.length === primary.plots.length && technical.candidates.every(candidate => !candidate.receipts.approval));
const pending = intake.buildings.filter(({ builderNative }) => !builderNative);
assert.equal(pending.length, 3);
const load = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, readBytes: name => readFile(join(bounded, name)) });
const offeredSources = primary.plots.map(({ canonicalId }) => ({ ...sources.get(canonicalId), sourceSelection: 'bounded' }));
assert.throws(() => createBuildingCatalog(ledger, { sources: offeredSources, loadSource: load, admissions: technical.candidates }),
  /Admission evidence is incomplete or stale/);
const originals = await Promise.all(pending.map(async ({ canonicalId, sourceVersion, stockVisual }) => {
  const plot = roads.plots.find(building => building.canonicalId === canonicalId);
  const original = sources.get(canonicalId);
  assert.equal(original.version, sourceVersion);
  assert.equal(plot.sourceVersion, sourceVersion);
  assert.ok(stockVisual?.sha256);
  assert.equal(sha(await readFile(new URL('2026-12-04/' + stockVisual.path, prior))), stockVisual.sha256);
  const baseline = native.native.buildings.find(building => building.id === canonicalId);
  assert.equal(baseline.doorPairsChecked, 0);
  const blueprint = await load({ ...original, sourceSelection: 'bounded' });
  return { plot, blueprint, baseline, stockVisual, sourceBlob: original.sourceBlob };
}));
const buildings = await inspectSavedVillageStage(paved, world => originals.map(({ plot, blueprint, baseline, stockVisual, sourceBlob }) => {
  const access = verifyOpenHearthAccess(world, blueprint, plot, baseline.exteriorWalk.from);
  assert.equal(access.walkableCellsChecked, baseline.walkableCellsChecked);
  assert.deepEqual(access.exteriorWalk, baseline.exteriorWalk);
  return { ...plot, sourceBlob, native: access, stockVisual };
}));
console.log(JSON.stringify({ builderHead, scope, placementSha256: sha(placement), pavedStageSha256: sha(paved),
  previouslyArchivedBuilderNative: intake.exactBuilderNativeVersions, supplementalNative: buildings.length,
  technicalCandidates: technical.candidates.length, originalCatalogRejectedMissingApproval: true,
  originalApproachesAndWalkableCells: buildings }, null, 2));
