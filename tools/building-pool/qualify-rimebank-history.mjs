import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { compareHearthsHistory } from '../../src/building-pool/builder-b-hearths/session48-history-metrics.mjs';
import { structuralFingerprint } from '../../src/building-pool/roadmap-1b/legacy-stable-schema.mjs';
import { buildRimebankNetLodge } from '../../src/building-pool/unified/rimebank-net-lodge.mjs';
import { loadInheritedBuilding } from '../../src/building-pool/unified/source-loader.mjs';

const root = new URL('../../', import.meta.url);
const docs = new URL('docs/building-pool/unified/', root);
const records = await Promise.all(['bound-roadmap-1b.json', 'bound-roadmap-1b-successors.json',
  'recovered-regional-services.json'].map(async name => JSON.parse(await readFile(new URL(name, docs)))));
const sources = records.flatMap(record => record.rows).filter(row => row.slot.startsWith('roadmap-1b/'));
assert.equal(sources.length, 414);
assert.equal(new Set(sources.map(row => row.canonicalId)).size, sources.length);
const hash = data => createHash('sha256').update(data).digest('hex');
const original = buildRimebankNetLodge();
function forComparison(blueprint) {
  return {
    id: blueprint.id,
    voxels: blueprint.placements.map(({ at: [x, y, z], role }) => ({ x, y, z, kind: role })),
    fingerprint: structuralFingerprint(blueprint),
  };
}
const current = forComparison(original);
const jobs = Map.groupBy(sources, row => [row.sourcePath, row.sourceExport, row.sourceSelection].join('|'));
const rows = [];
for (const cohort of jobs.values()) {
  const { sourcePath, sourceExport, sourceSelection } = cohort[0];
  let blueprints;
  if (sourceSelection === 'cohort' || sourceSelection === 'effective' || sourceSelection === 'array') {
    const producer = (await import(new URL(sourcePath, root)))[sourceExport];
    const output = sourceSelection === 'array' ? producer : producer();
    const group = Array.isArray(output) ? output : [output];
    blueprints = new Map(group.map(item => [item.id, sourceSelection === 'effective' ? item.effective : item]));
  }
  for (const source of cohort) {
    const blueprint = blueprints ? blueprints.get(source.canonicalId) : await loadInheritedBuilding(source);
    assert.equal(blueprint.id, source.canonicalId);
    assert.equal(hash(JSON.stringify(blueprint)), source.version);
    const [result] = compareHearthsHistory([{ b: current, version: 'original' }], [forComparison(blueprint)],
      candidate => candidate.fingerprint);
    rows.push({ ...result.records[0], priorVersion: source.version });
  }
}
rows.sort((a, b) => a.id < b.id ? -1 : 1);
const failures = rows.filter(row => !row.within);
const output = {
  scope: 'New Rimebank geometry compared to every previously sourced regional-service identity.',
  canonicalId: original.id, version: hash(JSON.stringify(original)), comparisonCount: rows.length,
  thresholds: { d4: 0.89, silhouette: 0.975, wall: 0.88 },
  maxima: Object.fromEntries(['d4', 'silhouette', 'wall'].map(metric => [metric, Math.max(...rows.map(r => r[metric]))])),
  failures, rows,
};
const target = new URL('qualification/rimebank-history.json', docs);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
assert.deepEqual(failures, []);
console.log(`Rimebank passed all ${rows.length} original historical threshold comparisons.`);
