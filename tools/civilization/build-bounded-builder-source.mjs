import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, open, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, producerPath, producerExport, producerDirectory, ...extra] = process.argv.slice(2);
const cohortPath = producerPath?.startsWith('--cohort=') ? producerPath.slice('--cohort='.length) : null;
const fullCatalog = producerPath === '--catalog';
const directory = cohortPath || fullCatalog ? producerExport : producerDirectory;
assert.ok(builder && directory && !extra.length && (cohortPath || fullCatalog ? !producerDirectory :
  producerExport && /^src\/building-pool\/[a-z0-9-]+\/[a-z0-9-]+\.mjs$/.test(producerPath)),
  'Pass detached Builder and a producer path and export, --cohort=REPORT, or --catalog, followed by a fresh output directory.');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const { builderHead, builderTree, git, inherited, createBuildingCatalog, ledger, sources, eager } =
  await openPinnedBuilderSources(builder);
const cohortBytes = cohortPath ? await readFile(cohortPath) : null;
const cohort = cohortBytes ? JSON.parse(cohortBytes) : null;
let effective;
if (cohort) {
  assert.equal(cohort.builderHead, builderHead);
  assert.ok(Array.isArray(cohort.selection) && cohort.selection.length >= 1 && cohort.selection.length <= 30);
  assert.equal(new Set(cohort.selection.map(row => row.canonicalId)).size, cohort.selection.length);
  effective = cohort.selection.map(({ canonicalId, sourceVersion }) => {
    const source = sources.get(canonicalId);
    assert.ok(source && source.version === sourceVersion, 'Pinned cohort source changed for ' + canonicalId);
    return source;
  });
} else if (fullCatalog) {
  effective = [...sources.values()];
} else {
  effective = [...sources.values()].filter(source => source.sourcePath === producerPath && source.sourceExport === producerExport);
}
effective.sort((a, b) => a.canonicalId.localeCompare(b.canonicalId, 'en'));
assert.ok(effective.length, 'The effective catalog has no such geometry source');
const sourceBlobs = new Map();
for (const { sourcePath, sourceBlob } of effective) {
  if (!sourceBlobs.has(sourcePath)) sourceBlobs.set(sourcePath, git('rev-parse', builderHead + ':' + sourcePath));
  assert.equal(sourceBlob, sourceBlobs.get(sourcePath));
}

await mkdir(directory);
const records = [];
for (const { canonicalId, version, sourceBlob, sourcePath, sourceExport, producerId = canonicalId,
  versionBasis, signature } of effective) {
  const blueprint = await inherited.inspectBlueprint(canonicalId, version);
  assert.equal(blueprint?.id, producerId);
  const encoded = Buffer.from(JSON.stringify(blueprint));
  const payloadSha256 = sha256(encoded), compiled = versionBasis === 'compiled-cells-and-source';
  if (compiled) {
    const geometry = blueprint.cells ?? blueprint.voxels ?? blueprint.placements;
    assert.ok(Array.isArray(geometry));
    assert.equal(sha256(JSON.stringify(geometry)), signature, canonicalId);
    assert.equal(sha256(sourceBlob + '\n' + signature), version, canonicalId);
  } else {
    assert.equal(payloadSha256, version, canonicalId);
  }
  await writeFile(join(directory, version + '.json'), encoded, { flag: 'wx' });
  records.push({ canonicalId, version, sourceBlob, sourcePath, sourceExport, producerId, bytes: encoded.length,
    ...(compiled ? { payloadSha256 } : {}) });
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

function verifyReopened(record, reopened) {
  assert.equal(sha256(JSON.stringify(reopened)), record.payloadSha256 ?? record.version, record.canonicalId);
}
const [first, second, third] = records;
const firstRequest = bounded.inspectBlueprint(first.canonicalId, first.version);
const duplicate = bounded.inspectBlueprint(first.canonicalId, first.version);
const secondRequest = second && bounded.inspectBlueprint(second.canonicalId, second.version);
if (third) await assert.rejects(bounded.inspectBlueprint(third.canonicalId, third.version), /load limit/);
const [firstResult, duplicateResult, secondResult] = await Promise.all([firstRequest, duplicate, secondRequest]);
assert.equal(firstResult, duplicateResult);
assert.deepEqual(reads, records.slice(0, second ? 2 : 1).map(row => ({ name: row.version + '.json', size: row.bytes })));
verifyReopened(first, firstResult);
if (second) verifyReopened(second, secondResult);
for (const record of records.slice(second ? 2 : 1)) {
  const reopened = await bounded.inspectBlueprint(record.canonicalId, record.version);
  verifyReopened(record, reopened);
}
assert.equal(reads.length, records.length);
assert.equal(await bounded.inspectBlueprint(first.canonicalId, '0'.repeat(64)), null);
assert.equal(await bounded.loadBlueprint(first.canonicalId, { settlement: 'village', version: first.version }), null);
assert.equal(bounded.planPlacement(first.canonicalId, { settlement: 'village', version: first.version }, {}), null);
assert.equal(reads.length, records.length);
await assert.rejects(loadSource({ ...boundedSources[0], sourceBlob: '0'.repeat(40) }), /identity mismatch/);
assert.equal(reads.length, records.length);

const wrongBytes = await readBoundedFile(first.version + '.json', first.bytes);
wrongBytes[wrongBytes.length - 1] ^= 1;
const unreadable = readBytes => createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, readBytes });
await assert.rejects(unreadable(() => wrongBytes)(boundedSources[0]), /content mismatch/);
await assert.rejects(unreadable(() => Buffer.concat([wrongBytes, Buffer.from([0])]))(boundedSources[0]), /size mismatch/);

const manifestBytes = JSON.stringify(manifest) + '\n';
await writeFile(join(directory, 'manifest.json'), manifestBytes, { flag: 'wx' });
console.log(JSON.stringify({ ...manifest,
  ...(cohort ? { cohortSha256: sha256(cohortBytes), cohortSite: cohort.scope?.site } :
    fullCatalog ? { fullCatalog } : { producerPath, producerExport }),
  manifestSha256: sha256(manifestBytes),
  catalogIdentities: bounded.query().length, independentlyVerifiedVersions: reads.length,
  eagerVersions: eager.length, eagerProducerGroups: new Set(eager.map(source => source.sourcePath + ':' + source.sourceExport)).size,
  totalGeometryBytes: records.reduce((total, row) => total + row.bytes, 0),
  largestReadBytes: Math.max(...records.map(row => row.bytes)), metadataReadWithoutGeometry: true,
  duplicateDispatchesOnce: true, concurrentBoundChecked: Boolean(third), staleCorruptOversizeRefused: true,
  productionAdmissions: bounded.query().filter(entry => entry.settlements.length).length }, null, 2));
