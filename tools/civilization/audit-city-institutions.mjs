import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, evidencePath, stagePath, boundedDirectory, ...extra] = process.argv.slice(2);
assert.ok(builder && evidencePath && stagePath && !extra.length,
  'Pass pinned Builder, the native settlement evidence, its exact stage and an optional bounded source directory.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ builderHead, inherited, eager }, { createPlacementContract }, { hearthsDoorCrossing },
  { scope, site, selection, stockEntrances, native }, { layout, paved }, manifest] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), read(evidencePath), read(stagePath),
  boundedDirectory && read(resolve(boundedDirectory, 'manifest.json')),
]);
const town = site?.classification === 'town' && layout === 'natural-' + site.biome + '-town';
const townEntries = town ? native.buildings.filter(({ id }) => /^r4:(?:healers-house|library|schoolhouse):/.test(id))
  .map(({ id: canonicalId }) => ({ canonicalId })) : [];
const entrances = town ? townEntries : stockEntrances;
assert.ok(Array.isArray(entrances) && entrances.length > 0);
assert.equal(sha(paved), native.paved.stageSha256);
const { stage } = openVillagePlacementStage(paved, scope);
assert.deepEqual(stage.plots, selection);
const bounded = manifest && createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead,
  readBytes: path => readFile(resolve(boundedDirectory, path)) });
const institutions = await Promise.all(entrances.map(async ({ canonicalId, anchor }) => {
  const plot = stage.plots.find(row => row.canonicalId === canonicalId);
  assert.ok(plot);
  const source = eager.find(row => row.canonicalId === canonicalId);
  const blueprint = manifest?.records.some(row => row.canonicalId === canonicalId) ?
    await bounded({ ...source, sourceSelection: 'bounded' }) : await inherited.inspectBlueprint(canonicalId, plot.sourceVersion);
  assert.equal(sha(JSON.stringify(blueprint)), plot.sourceVersion);
  const institution = prepareOriginalInstitution(blueprint, plot.sourceVersion, createPlacementContract);
  if (town) {
    const [entry] = institution.entries;
    const facing = ['north', 'east', 'south', 'west'][plot.turns];
    const { at } = housePositions(institution.overlay, { ...plot, entrances: [{ facing }] });
    anchor = { at: at(entry.at), facing };
  }
  return { plan: { ...plot, entrances: [anchor] }, blueprint, institution };
}));
const verified = await inspectSavedVillageStage(paved, world => institutions.map(({ blueprint, institution, plan }) => {
  const { rooms, fixtures } = verifyOriginalInstitution(world, blueprint, institution, plan, hearthsDoorCrossing);
  return { id: plan.canonicalId, sourceVersion: plan.sourceVersion, rooms, fixtures };
}));
console.log(JSON.stringify({ builderHead, scope, pavedSha256: sha(paved), institutions: verified }, null, 2));
