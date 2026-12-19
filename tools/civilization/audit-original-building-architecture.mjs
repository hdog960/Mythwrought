import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { link, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { visitFrozenBuilderCohorts } from './frozen-builder-cohorts.mjs';
import { architectureEvidenceContract, architectureFamily, classificationContractSha256, classifyOriginalBuilding }
  from './original-building-architecture.mjs';

const [builder, output, offsetText = '0', limitText = '200', ...options] = process.argv.slice(2);
const journals = options.filter(option => option.startsWith('--progress='));
const journal = journals[0]?.slice('--progress='.length);
const priorPaths = options.filter(option => !option.startsWith('--progress='));
const offset = Number(offsetText), limit = Number(limitText);
assert.ok(builder && output && Number.isSafeInteger(offset) && offset >= 0 && Number.isSafeInteger(limit) && limit > 0 && limit <= 480,
  'Pass BUILDER OUTPUT OFFSET LIMIT and any prior architecture reports or --progress=DIRECTORY.');
assert.ok(journals.length <= 1 && (journal === undefined || journal.length > 0));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const context = await openPinnedBuilderSources(builder);
const { builderHead, builderTree, inherited, sources } = context;
const fingerprintModules = [import.meta.url, ...['./pinned-builder-sources.mjs', './frozen-builder-cohorts.mjs',
  './original-building-architecture.mjs'].map(path => new URL(path, import.meta.url))];
const extractorSha256 = sha(JSON.stringify(await Promise.all(fingerprintModules.map(async url => sha(await readFile(new URL(url)))))));
const reportIdentity = { schema: 'mythwrought.original-building-architecture.v1', builderHead, builderTree,
  extractorSha256, classificationContractSha256 };
let progressNumber = 0;
if (journal) {
  await mkdir(journal, { recursive: true });
  const progress = (await readdir(journal)).filter(name => /^batch-\d{6}\.json\.gz$/.test(name)).sort();
  if (progress.length) progressNumber = Number(progress.at(-1).slice(6, 12)) + 1;
  priorPaths.push(...progress.map(name => resolve(journal, name)));
}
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
const classified = new Map(), pending = [];
let geometryReads = 0, reused = 0;
const original = inherited.query(), candidates = original.slice(offset, offset + limit);
const progressRows = [];
async function publishProgress() {
  if (!journal || !progressRows.length) return;
  const filename = resolve(journal, 'batch-' + String(progressNumber).padStart(6, '0') + '.json.gz');
  await publishReport(filename, { ...reportIdentity, originalVersions: original.length, rows: progressRows });
  progressRows.length = 0;
  progressNumber++;
}
for (const entry of candidates) {
  const { canonicalId, sourceVersion } = entry;
  const source = sources.get(canonicalId);
  assert.equal(source.version, sourceVersion);
  const old = previous.get(canonicalId);
  if (old?.sourceVersion === sourceVersion && old.producer.blob === source.sourceBlob) {
    classified.set(canonicalId, old);
    reused++;
  } else pending.push(entry);
}
const producerReuse = await visitFrozenBuilderCohorts({ builder, ...context, candidates: pending }, async (entry, catalog) => {
  const { canonicalId, category, biome, size, dimensions, sourceVersion } = entry;
  const source = sources.get(canonicalId);
  const identity = { canonicalId, category, biome, size, dimensions, sourceVersion,
    producer: { path: source.sourcePath, blob: source.sourceBlob, export: source.sourceExport ?? null },
    inheritedCatalogClasses: entry.settlements ?? [] };
  try {
    geometryReads++;
    const { blueprint } = await readPinnedBlueprint(catalog, source);
    const architecture = classifyOriginalBuilding(blueprint);
    const family = architectureFamily(category, architecture);
    const row = { ...identity, state: 'classified', family, ...architecture };
    classified.set(canonicalId, row);
    if (journal) progressRows.push(row);
  } catch (error) {
    classified.set(canonicalId, { ...identity, state: 'exception', reason: String(error.message).split('\n')[0] });
  }
  if (progressRows.length >= 32) await publishProgress();
});
await publishProgress();
const rows = candidates.map(({ canonicalId }) => classified.get(canonicalId));
const used = process.cpuUsage(cpu);
const report = { ...reportIdentity, producerReuse,
  originalVersions: original.length, nextOffset: offset + rows.length, inspected: rows.length, geometryReads, reused,
  families: new Set(rows.filter(row => row.state === 'classified').map(row => row.family)).size,
  authoredCellRecords: rows.reduce((total, row) => total + (row.authoredCellRecords ?? 0), 0),
  exceptions: rows.filter(row => row.state === 'exception').length, milliseconds: Math.round(performance.now() - begun),
  cpuMilliseconds: Math.round((used.user + used.system) / 1000), rows };
async function publishReport(filename, record) {
  const temporary = filename + '.' + process.pid + '.writing';
  const body = JSON.stringify(record, null, 2) + '\n';
  try {
    await writeFile(temporary, filename.endsWith('.gz') ? gzipSync(body) : body, { flag: 'wx' });
    await link(temporary, filename);
  } finally { await rm(temporary, { force: true }); }
}

await publishReport(output, report);
console.log(JSON.stringify({ ...report, rows: undefined }));
