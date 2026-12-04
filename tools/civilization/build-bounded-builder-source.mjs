import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, open, readFile, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';

const [builder, producerPath, producerExport, directory, ...extra] = process.argv.slice(2);
assert.ok(builder && producerPath && producerExport && directory && !extra.length &&
  /^src\/building-pool\/[a-z0-9-]+\/[a-z0-9-]+\.mjs$/.test(producerPath),
  'Pass detached Builder checkout, producer path, export name and a fresh output directory');
const builderHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const git = (...args) => execFileSync('git', args, { cwd: builder, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), builderHead);
assert.equal(git('status', '--porcelain'), '');
const builderTree = git('rev-parse', 'HEAD^{tree}');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const { createBuildingCatalog, openUnifiedBuildingCatalog } = await import(pathToFileURL(resolve(builder,
  'src/building-pool/unified/catalog.mjs')));

// Observe the same metadata payloads the original catalog validates and applies.
const sources = new Map();
let ledger, repairs;
const inherited = await openUnifiedBuildingCatalog({ async readJson(url) {
  const data = JSON.parse(await readFile(url, 'utf8'));
  const file = basename(url.pathname);
  if (file === 'ownership-ledger.json') ledger = data;
  else if (file === 'physical-source-repairs.json') repairs = data.rows;
  else for (const source of data.rows) sources.set(source.canonicalId, source);
  return data;
} });
for (const repair of repairs) {
  const original = sources.get(repair.canonicalId);
  sources.set(repair.canonicalId, {
    ...repair, evidencePath: original.evidencePath ?? original.sourcePath, evidenceBlob: original.evidenceBlob ?? original.sourceBlob,
  });
}
const eager = [...sources.values()].filter(source => source.sourceSelection === 'array' || source.sourceSelection === 'object');
const effective = eager.filter(source => source.sourcePath === producerPath && source.sourceExport === producerExport)
  .sort((a, b) => a.canonicalId.localeCompare(b.canonicalId, 'en'));
assert.ok(effective.length, 'The effective catalog has no such eager producer');
const producerBlob = git('rev-parse', builderHead + ':' + producerPath);
assert.ok(effective.every(source => source.sourceBlob === producerBlob));
assert.equal(inherited.query().length, 3030);

await mkdir(directory);
const originals = new Map(), records = [];
for (const { canonicalId, version, sourceBlob, sourcePath, sourceExport, producerId = canonicalId } of effective) {
  const blueprint = await inherited.inspectBlueprint(canonicalId, version);
  assert.equal(blueprint?.id, producerId);
  const encoded = Buffer.from(JSON.stringify(blueprint));
  assert.equal(sha256(encoded), version);
  await writeFile(join(directory, version + '.json'), encoded, { flag: 'wx' });
  originals.set(canonicalId, encoded);
  records.push({ canonicalId, version, sourceBlob, sourcePath, sourceExport, producerId, bytes: encoded.length });
}

// Never read more than the declared size plus the one byte needed to detect overflow.
async function readBoundedFile(name, expectedBytes) {
  const input = await open(join(directory, name), 'r');
  const bytes = Buffer.alloc(expectedBytes + 1);
  let offset = 0;
  try {
    while (offset < bytes.length) {
      const result = await input.read(bytes, offset, bytes.length - offset, offset);
      if (!result.bytesRead) break;
      offset += result.bytesRead;
    }
  } finally { await input.close(); }
  return bytes.subarray(0, offset);
}

const manifest = { schema: 'mythwrought.bounded-builder-source.v1', builderHead, builderTree, records };
const reads = [];
const loadSource = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, async readBytes(name, size) {
  reads.push({ name, size });
  return readBoundedFile(name, size);
} });
const boundedSources = effective.map(source => ({ ...source, sourceSelection: 'bounded' }));
const bounded = createBuildingCatalog(ledger, { sources: boundedSources, loadSource });
assert.equal(bounded.query().length, 3030);
assert.deepEqual(reads, []);

const [first, second, third] = records;
const firstRequest = bounded.inspectBlueprint(first.canonicalId, first.version);
const duplicate = bounded.inspectBlueprint(first.canonicalId, first.version);
const secondRequest = second && bounded.inspectBlueprint(second.canonicalId, second.version);
if (third) await assert.rejects(bounded.inspectBlueprint(third.canonicalId, third.version), /load limit/);
const [firstResult, duplicateResult, secondResult] = await Promise.all([firstRequest, duplicate, secondRequest]);
assert.equal(firstResult, duplicateResult);
assert.deepEqual(reads, records.slice(0, second ? 2 : 1).map(row => ({ name: row.version + '.json', size: row.bytes })));
assert.equal(JSON.stringify(firstResult), originals.get(first.canonicalId).toString());
if (second) assert.equal(JSON.stringify(secondResult), originals.get(second.canonicalId).toString());
for (const record of records.slice(second ? 2 : 1)) {
  const reopened = await bounded.inspectBlueprint(record.canonicalId, record.version);
  assert.equal(JSON.stringify(reopened), originals.get(record.canonicalId).toString());
}
assert.equal(reads.length, records.length);
assert.equal(await bounded.inspectBlueprint(first.canonicalId, '0'.repeat(64)), null);
assert.equal(await bounded.loadBlueprint(first.canonicalId, { settlement: 'village', version: first.version }), null);
assert.equal(bounded.planPlacement(first.canonicalId, { settlement: 'village', version: first.version }, {}), null);
assert.equal(reads.length, records.length);
await assert.rejects(loadSource({ ...boundedSources[0], sourceBlob: '0'.repeat(40) }), /identity mismatch/);
assert.equal(reads.length, records.length);

const wrongBytes = Buffer.from(originals.get(first.canonicalId));
wrongBytes[wrongBytes.length - 1] ^= 1;
const unreadable = readBytes => createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, readBytes });
await assert.rejects(unreadable(() => wrongBytes)(boundedSources[0]), /content mismatch/);
await assert.rejects(unreadable(() => Buffer.concat([wrongBytes, Buffer.from([0])]))(boundedSources[0]), /size mismatch/);

const manifestBytes = JSON.stringify(manifest) + '\n';
await writeFile(join(directory, 'manifest.json'), manifestBytes, { flag: 'wx' });
console.log(JSON.stringify({ ...manifest, producerPath, producerExport, manifestSha256: sha256(manifestBytes),
  catalogIdentities: bounded.query().length, independentlyVerifiedVersions: reads.length,
  eagerVersions: eager.length, eagerProducerGroups: new Set(eager.map(source => source.sourcePath + ':' + source.sourceExport)).size,
  totalGeometryBytes: records.reduce((total, row) => total + row.bytes, 0),
  largestReadBytes: Math.max(...records.map(row => row.bytes)), metadataReadWithoutGeometry: true,
  duplicateDispatchesOnce: true, concurrentBoundChecked: Boolean(third), staleCorruptOversizeRefused: true,
  productionAdmissions: bounded.query({ settlement: 'village' }).length }, null, 2));
