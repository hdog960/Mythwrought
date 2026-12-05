import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, cityEvidence, cityStage, boundedDirectory, ...extra] = process.argv.slice(2);
assert.ok(builder && cityEvidence && cityStage && !extra.length,
  'Pass pinned Builder, the city native evidence, its exact stage and an optional bounded source directory.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ builderHead, inherited, eager }, { createPlacementContract }, { hearthsDoorCrossing },
  { scope, selection, stockEntrances, native }, { paved }, manifest] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), read(cityEvidence), read(cityStage),
  boundedDirectory && read(resolve(boundedDirectory, 'manifest.json')),
]);
assert.ok(Array.isArray(stockEntrances) && stockEntrances.length > 0);
assert.equal(sha(paved), native.paved.stageSha256);
const { stage } = openVillagePlacementStage(paved, scope);
assert.deepEqual(stage.plots, selection);
const bounded = manifest && createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead,
  readBytes: path => readFile(resolve(boundedDirectory, path)) });
const institutions = await Promise.all(stockEntrances.map(async ({ canonicalId, anchor }) => {
  const plot = stage.plots.find(row => row.canonicalId === canonicalId);
  assert.ok(plot);
  const source = eager.find(row => row.canonicalId === canonicalId);
  const blueprint = manifest?.records.some(row => row.canonicalId === canonicalId) ?
    await bounded({ ...source, sourceSelection: 'bounded' }) : await inherited.inspectBlueprint(canonicalId, plot.sourceVersion);
  assert.equal(sha(JSON.stringify(blueprint)), plot.sourceVersion);
  return { plan: { ...plot, entrances: [anchor] }, blueprint,
    institution: prepareOriginalInstitution(blueprint, plot.sourceVersion, createPlacementContract) };
}));
const verified = await inspectSavedVillageStage(paved, world => institutions.map(({ blueprint, institution, plan }) => {
  const { rooms, fixtures } = verifyOriginalInstitution(world, blueprint, institution, plan, hearthsDoorCrossing);
  return { id: plan.canonicalId, sourceVersion: plan.sourceVersion, rooms, fixtures };
}));
console.log(JSON.stringify({ builderHead, scope, pavedSha256: sha(paved), institutions: verified }, null, 2));
