import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { compareHearthsHistory } from '../../src/building-pool/builder-b-hearths/session48-history-metrics.mjs';
import { structuralFingerprint } from '../../src/building-pool/roadmap-1b/legacy-stable-schema.mjs';
import { buildOchreshadeStable, buildReedglassQuayOffice } from '../../src/building-pool/unified/regional-service-originals.mjs';
import { buildRidgeAndWaterOverlays } from '../../src/building-pool/unified/ridge-and-water-services.mjs';
import { buildWoodlandAndHighlandOverlays } from '../../src/building-pool/unified/woodland-and-highland-services.mjs';
import { buildRegionalLighthouseOverlays } from '../../src/building-pool/unified/regional-lighthouses.mjs';
import { buildReleasedLighthouseOverlay, buildReleasedServiceOverlays } from '../../src/building-pool/unified/last-regional-services.mjs';
import { loadInheritedBuilding } from '../../src/building-pool/unified/source-loader.mjs';

const root = new URL('../../', import.meta.url);
const docs = new URL('docs/building-pool/unified/', root);
const regional = process.argv.includes('--ridge-and-water');
const highland = process.argv.includes('--woodland-and-highland');
const released = process.argv.includes('--released-services');
const lighthouse = released || process.argv.includes('--lighthouses');
const recordFiles = [
  'bound-roadmap-1b.json', 'bound-roadmap-1b-successors.json', 'recovered-regional-services.json', 'authored-rimebank.json',
];
if (regional || highland || lighthouse) recordFiles.push('authored-ochreshade.json', 'authored-reedglass.json');
if (highland || lighthouse) recordFiles.push('authored-cairnspring.json', 'authored-netwillow.json', 'authored-stonebridle.json', 'authored-tidalroot.json');
if (lighthouse) recordFiles.push('authored-cliffnet.json', 'authored-greenhalter.json', 'authored-highfetter.json', 'authored-mossbasin.json', 'authored-palecreel.json');
if (released) recordFiles.push('authored-briarwatch.json', 'authored-moonbark.json', 'authored-slatecrown.json',
  'authored-gritsill.json', 'authored-palegale.json', 'authored-celandine.json');
const records = await Promise.all(recordFiles.map(async name => JSON.parse(await readFile(new URL(name, docs)))));
const sources = records.flatMap(record => record.rows).filter(row => row.slot.startsWith('roadmap-1b/'));
assert.equal(sources.length, released ? 432 : lighthouse ? 426 : highland ? 421 : regional ? 417 : 415);
assert.equal(new Set(sources.map(row => row.canonicalId)).size, sources.length);

const digest = blueprint => createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
const candidates = released ? [buildReleasedLighthouseOverlay(), ...buildReleasedServiceOverlays()].map(overlay => overlay.original)
  : lighthouse ? buildRegionalLighthouseOverlays().map(overlay => overlay.original)
  : highland ? buildWoodlandAndHighlandOverlays().map(overlay => overlay.original)
  : regional ? buildRidgeAndWaterOverlays().map(overlay => overlay.original)
  : [buildOchreshadeStable(), buildReedglassQuayOffice()];
function forComparison(blueprint) {
  return {
    id: blueprint.id,
    voxels: blueprint.placements.map(({ at: [x, y, z], role }) => ({ x, y, z, kind: role })),
    fingerprint: structuralFingerprint(blueprint),
  };
}
const geometry = candidates.map(forComparison);
const rows = candidates.map(() => []);
function compare(prior, priorVersion) {
  const results = compareHearthsHistory(geometry.filter(candidate => candidate.id !== prior.id)
    .map(b => ({ b, version: 'original' })), [prior], candidate => candidate.fingerprint);
  for (const result of results) {
    const index = candidates.findIndex(candidate => candidate.id === result.id);
    rows[index].push({ ...result.records[0], priorVersion });
  }
}
const jobs = Map.groupBy(sources, row => [row.sourcePath, row.sourceExport, row.sourceSelection].join('|'));
for (const cohort of jobs.values()) {
  const { sourcePath, sourceExport, sourceSelection } = cohort[0];
  let blueprints;
  if (['cohort', 'effective', 'array'].includes(sourceSelection)) {
    const producer = (await import(new URL(sourcePath, root)))[sourceExport];
    const output = sourceSelection === 'array' ? producer : producer();
    const group = Array.isArray(output) ? output : [output];
    blueprints = new Map(group.map(item => [item.id, sourceSelection === 'effective' ? item.effective : item]));
  }
  for (const source of cohort) {
    const blueprint = blueprints ? blueprints.get(source.canonicalId) : await loadInheritedBuilding(source);
    assert.equal(blueprint.id, source.canonicalId);
    assert.equal(digest(blueprint), source.version);
    compare(forComparison(blueprint), source.version);
  }
}
for (const [index, blueprint] of candidates.entries()) compare(geometry[index], digest(blueprint));

const output = {
  scope: released
    ? 'Each released service compared with 432 versioned Roadmap 1B sources and both other services in the batch.'
    : lighthouse
    ? 'Each lighthouse compared with 426 versioned regional-service sources and the other five lighthouses in the batch.'
    : highland
    ? 'Each original compared with 421 versioned regional-service sources and the other four buildings in the batch.'
    : regional
    ? 'Each original compared with 417 versioned regional-service sources and the other three buildings in the batch.'
    : 'Each original compared to the 415 versioned historical regional-service sources and the other new original.',
  thresholds: { d4: 0.89, silhouette: 0.975, wall: 0.88 },
  rows: candidates.map((blueprint, index) => {
    const comparisons = rows[index].sort((a, b) => a.id.localeCompare(b.id));
    assert.equal(comparisons.length, sources.length + candidates.length - 1);
    assert.equal(new Set(comparisons.map(row => row.id)).size, comparisons.length);
    return {
      canonicalId: blueprint.id, version: digest(blueprint), comparisonCount: comparisons.length,
      maxima: Object.fromEntries(['d4', 'silhouette', 'wall'].map(metric =>
        [metric, Math.max(...comparisons.map(comparison => comparison[metric]))])),
      failures: comparisons.filter(comparison => !comparison.within), comparisons,
    };
  }),
};
const target = new URL(released ? 'qualification/last-regional-services-history.json'
  : lighthouse ? 'qualification/regional-lighthouses-history.json'
  : highland ? 'qualification/woodland-and-highland-services-history.json'
  : regional ? 'qualification/ridge-and-water-services-history.json'
  : 'qualification/regional-service-originals-history.json', docs);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
for (const result of output.rows) {
  assert.deepEqual(result.failures, []);
  console.log(`${result.canonicalId} passed ${result.comparisonCount} source history comparisons`);
}
