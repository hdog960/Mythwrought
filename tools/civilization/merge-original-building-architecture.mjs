import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { architectureEvidenceContract, classificationContractSha256 } from './original-building-architecture.mjs';

const [builder, approvalsPath, output, ...paths] = process.argv.slice(2);
assert.ok(builder && approvalsPath && output && paths.length && new Set(paths).size === paths.length,
  'Pass BUILDER APPROVALS OUTPUT and the independent architecture reports to combine.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => {
  const bytes = await readFile(path);
  return { file: basename(path), sha256: sha(bytes), report: JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes) };
};
const [{ builderHead, builderTree, inherited, sources }, { report: approvals, sha256: approvalsSha256 }, ...evidence] = await Promise.all([
  openPinnedBuilderSources(builder), read(approvalsPath), ...paths.map(read),
]);
assert.equal(approvals.builderHead, builderHead);
assert.equal(approvals.schema, 'mythwrought.production-building-approvals.v1');
const original = inherited.query();
const admitted = new Set();
for (const { canonicalId, sourceVersion } of approvals.admissions) {
  assert.equal(sources.get(canonicalId)?.version, sourceVersion);
  assert.ok(!admitted.has(canonicalId), 'Duplicate production approval');
  admitted.add(canonicalId);
}

const rows = new Map(), families = new Map(), routes = new Map();
const extractorSha256s = [...new Set(evidence.map(({ report }) => report.extractorSha256))].sort();
assert.ok(extractorSha256s.every(value => /^[a-f0-9]{64}$/.test(value)));
evidence.sort((a, b) => a.report.nextOffset - b.report.nextOffset);
const cpuMilliseconds = evidence.reduce((total, { report }) => total + report.cpuMilliseconds, 0);
for (const { report } of evidence) {
  const { nextOffset, inspected } = report;
  assert.ok(report.schema === 'mythwrought.original-building-architecture.v1' && report.builderHead === builderHead &&
    report.builderTree === builderTree && architectureEvidenceContract(report) === classificationContractSha256 &&
    report.originalVersions === original.length);
  assert.ok(Number.isSafeInteger(nextOffset) && Number.isSafeInteger(inspected) && nextOffset >= inspected &&
    nextOffset <= original.length && inspected === report.rows.length && inspected > 0);
  for (const [index, row] of report.rows.entries()) {
    const slot = nextOffset - inspected + index;
    const { canonicalId, category, biome, size, sourceVersion, dimensions, settlements } = original[slot];
    const source = sources.get(canonicalId);
    assert.deepEqual([row.canonicalId, row.category, row.biome, row.size, row.sourceVersion, row.producer],
      [canonicalId, category, biome, size, sourceVersion, { path: source.sourcePath, blob: source.sourceBlob, export: source.sourceExport ?? null }]);
    assert.deepEqual([row.dimensions, row.inheritedCatalogClasses], [dimensions, settlements ?? []]);
    assert.ok(!rows.has(slot), 'Overlapping architecture batches');
    rows.set(slot, row);
    if (row.state === 'exception') continue;
    assert.ok(row.state === 'classified' && row.authoredCellRecords > 0 && /^[a-f0-9]{64}$/.test(row.family));
    let family = families.get(row.family);
    if (!family) families.set(row.family, family = { category, owners: row.owners.map(([owner]) => owner), members: [], pending: 0 });
    family.members.push(canonicalId);
    family.pending += Number(!admitted.has(canonicalId));
    const route = [category, biome, size].join('/');
    if (!routes.has(route)) routes.set(route, { classified: 0, admitted: 0, pending: 0 });
    const totals = routes.get(route);
    totals.classified++;
    if (admitted.has(canonicalId)) totals.admitted++;
    else totals.pending++;
  }
}

const inspected = [...rows.keys()].sort((a, b) => a - b).map(slot => rows.get(slot));
const result = {
  schema: 'mythwrought.original-building-architecture-index.v1', builderHead, builderTree, classificationContractSha256,
  extractorSha256s, approvalsSha256,
  originalVersions: original.length, admittedVersions: admitted.size, inspected: inspected.length,
  authoredCellRecords: inspected.reduce((total, row) => total + (row.authoredCellRecords ?? 0), 0), cpuMilliseconds,
  geometryReads: evidence.reduce((total, { report }) => total + report.geometryReads, 0),
  classifications: families.size, coveredCategories: new Set(inspected.map(row => row.category)).size,
  sourceExceptions: inspected.filter(row => row.state === 'exception').map(({ canonicalId, sourceVersion, reason }) => ({ canonicalId, sourceVersion, reason })),
  reports: evidence.map(({ file, sha256, report }) => ({ file, sha256, extractorSha256: report.extractorSha256,
    nextOffset: report.nextOffset, inspected: report.inspected })),
  familyQueue: [...families].sort(([a, first], [b, second]) => second.pending - first.pending || a.localeCompare(b, 'en')),
  routes: Object.fromEntries([...routes].sort(([a], [b]) => a.localeCompare(b, 'en'))), rows: inspected,
};
const body = JSON.stringify(result, null, 2) + '\n';
await writeFile(output, output.endsWith('.gz') ? gzipSync(body) : body, { flag: 'wx' });
console.log(JSON.stringify({ ...result, reports: result.reports.length, sourceExceptions: result.sourceExceptions.length,
  familyQueue: undefined, routes: undefined, rows: undefined }));
