import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { link, readFile, rm, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { reuseFrozenBuilderCohorts } from './frozen-builder-cohorts.mjs';
import { architectureEvidenceContract, architectureFamily, classificationContractSha256, classifyOriginalBuilding }
  from './original-building-architecture.mjs';

const [builder, output, offsetText = '0', limitText = '200', ...priorPaths] = process.argv.slice(2);
const offset = Number(offsetText), limit = Number(limitText);
assert.ok(builder && output && Number.isSafeInteger(offset) && offset >= 0 && Number.isSafeInteger(limit) && limit > 0 && limit <= 480,
  'Pass BUILDER OUTPUT OFFSET LIMIT and any prior architecture reports.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const context = await openPinnedBuilderSources(builder);
const { builderHead, builderTree, inherited, sources } = context;
const fingerprintModules = [import.meta.url, ...['./pinned-builder-sources.mjs', './frozen-builder-cohorts.mjs',
  './original-building-architecture.mjs'].map(path => new URL(path, import.meta.url))];
const extractorSha256 = sha(JSON.stringify(await Promise.all(fingerprintModules.map(async url => sha(await readFile(new URL(url)))))));
const previous = new Map();
for (const path of priorPaths) {
  const bytes = await readFile(path);
  const report = JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
  if (report.schema !== 'mythwrought.original-building-architecture.v1' || report.builderHead !== builderHead ||
      report.builderTree !== builderTree || architectureEvidenceContract(report) !== classificationContractSha256) continue;
  for (const row of report.rows) {
    if (row.state !== 'classified') continue;
    if (previous.has(row.canonicalId)) assert.deepEqual(previous.get(row.canonicalId), row);
    previous.set(row.canonicalId, row);
  }
}

const begun = performance.now(), cpu = process.cpuUsage();
const rows = [];
let geometryReads = 0, reused = 0;
const original = inherited.query(), candidates = original.slice(offset, offset + limit);
const producer = reuseFrozenBuilderCohorts({ builder, ...context, candidates });
for (const entry of candidates) {
  const { canonicalId, category, biome, size, dimensions, sourceVersion } = entry;
  const source = sources.get(canonicalId);
  assert.equal(source.version, sourceVersion);
  const old = previous.get(canonicalId);
  if (old?.sourceVersion === sourceVersion && old.producer.blob === source.sourceBlob) {
    rows.push(old);
    reused++;
    continue;
  }
  const identity = { canonicalId, category, biome, size, dimensions, sourceVersion,
    producer: { path: source.sourcePath, blob: source.sourceBlob, export: source.sourceExport ?? null },
    inheritedCatalogClasses: entry.settlements ?? [] };
  try {
    geometryReads++;
    const { blueprint } = await readPinnedBlueprint(producer.catalog, source);
    const architecture = classifyOriginalBuilding(blueprint);
    const family = architectureFamily(category, architecture);
    rows.push({ ...identity, state: 'classified', family, ...architecture });
  } catch (error) {
    rows.push({ ...identity, state: 'exception', reason: String(error.message).split('\n')[0] });
  }
}
const used = process.cpuUsage(cpu);
const report = { schema: 'mythwrought.original-building-architecture.v1', builderHead, builderTree, extractorSha256, classificationContractSha256, producerReuse: producer.stats(),
  originalVersions: original.length, nextOffset: offset + rows.length, inspected: rows.length, geometryReads, reused,
  families: new Set(rows.filter(row => row.state === 'classified').map(row => row.family)).size,
  authoredCellRecords: rows.reduce((total, row) => total + (row.authoredCellRecords ?? 0), 0),
  exceptions: rows.filter(row => row.state === 'exception').length, milliseconds: Math.round(performance.now() - begun),
  cpuMilliseconds: Math.round((used.user + used.system) / 1000), rows };
const temporary = output + '.' + process.pid + '.writing';
const body = JSON.stringify(report, null, 2) + '\n';
await writeFile(temporary, output.endsWith('.gz') ? gzipSync(body) : body, { flag: 'wx' });
try { await link(temporary, output); }
finally { await rm(temporary, { force: true }); }
console.log(JSON.stringify({ ...report, rows: undefined }));
