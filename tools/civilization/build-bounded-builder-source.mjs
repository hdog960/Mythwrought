import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { link, mkdir, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const args = process.argv.slice(2);
const resume = args.at(-1) === '--resume';
if (resume) args.pop();
const [builder, producerPath, producerExport, producerDirectory, ...extra] = args;
const cohortPath = producerPath?.startsWith('--cohort=') ? producerPath.slice('--cohort='.length) : null;
const fullCatalog = producerPath === '--catalog';
const catalogFamily = /^--catalog-family=(r[124]|r3a?)$/.exec(producerPath ?? '')?.[1];
const catalogSelection = fullCatalog || catalogFamily;
const directory = cohortPath || catalogSelection ? producerExport : producerDirectory;
assert.ok(builder && directory && !extra.length && (cohortPath || catalogSelection ? !producerDirectory :
  producerExport && /^src\/building-pool\/[a-z0-9-]+\/[a-z0-9-]+\.mjs$/.test(producerPath)),
  'Pass detached Builder and a producer path and export, --cohort=REPORT, --catalog, or --catalog-family=r1|r2|r3|r3a|r4, followed by an output directory. Add --resume to reuse verified files.');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const { builderHead, builderTree, inherited, createBuildingCatalog, ledger, sources, eager } =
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
} else if (catalogFamily) {
  effective = [...sources.values()].filter(source => source.canonicalId.startsWith(catalogFamily + ':'));
} else {
  effective = [...sources.values()].filter(source => source.sourcePath === producerPath && source.sourceExport === producerExport);
}
effective.sort((a, b) => a.canonicalId.localeCompare(b.canonicalId, 'en'));
assert.ok(effective.length, 'The effective catalog has no such geometry source');
const sourcePaths = [...new Set(effective.map(({ sourcePath }) => sourcePath))];
const treeObjects = execFileSync('git', ['cat-file', '--batch-check=%(objectname) %(objecttype)'], {
  cwd: builder, encoding: 'utf8', input: sourcePaths.map(path => `${builderHead}:${path}`).join('\n') + '\n',
}).trim().split(/\r?\n/);
assert.equal(treeObjects.length, sourcePaths.length);
const sourceBlobs = new Map(sourcePaths.map((path, index) => {
  const object = /^([0-9a-f]{40}) blob$/.exec(treeObjects[index]);
  assert.ok(object, 'The pinned Builder tree has no producer blob at ' + path);
  return [path, object[1]];
}));
for (const { sourcePath, sourceBlob } of effective) {
  assert.equal(sourceBlob, sourceBlobs.get(sourcePath), sourcePath);
}

async function readExisting(name) {
  if (!resume) return null;
  return readFile(join(directory, name)).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
}

async function publishFile(name, bytes, existing) {
  const target = join(directory, name);
  if (existing?.equals(bytes)) return;
  const temporary = target + '.resume-' + process.pid;
  await writeFile(temporary, bytes, { flag: 'wx' });
  try {
    if (existing) {
      await rename(temporary, target);
      return;
    }
    try {
      await link(temporary, target);
    } catch (error) {
      if (error.code !== 'EEXIST' || !(await readFile(target)).equals(bytes)) throw error;
    }
  } finally {
    await rm(temporary, { force: true });
  }
}

await mkdir(directory, { recursive: resume });
const existingManifest = await readExisting('manifest.json');
if (existingManifest) {
  const prior = JSON.parse(existingManifest);
  assert.equal(prior.builderHead, builderHead);
  assert.equal(prior.builderTree, builderTree);
  assert.deepEqual(prior.records.map(({ canonicalId, version }) => [canonicalId, version]),
    effective.map(({ canonicalId, version }) => [canonicalId, version]), 'Existing manifest belongs to a different source selection');
}
const records = [];
let reusedPayloads = 0;
const batches = new Map();
for (const source of effective) {
  const key = source.sourceSelection === 'cohort' ? source.sourcePath + '#' + source.sourceExport : source.canonicalId;
  const batch = batches.get(key) ?? [];
  batch.push(source);
  batches.set(key, batch);
}
for (const batch of batches.values()) {
  let cohort;
  for (const { canonicalId, version, sourceBlob, sourcePath, sourceExport, producerId = canonicalId,
    versionBasis, signature } of batch) {
    const name = version + '.json', compiled = versionBasis === 'compiled-cells-and-source';
    const existing = await readExisting(name);
    const reused = !compiled && existing && sha256(existing) === version;
    let blueprint;
    if (reused) {
      blueprint = JSON.parse(existing);
    } else if (batch.length === 1) {
      blueprint = await inherited.inspectBlueprint(canonicalId, version);
    } else {
      // The original catalog selects each row from the same authored cohort.
      // Generate that cohort once and retain only the current producer's rows.
      if (!cohort) {
        const module = await import(pathToFileURL(resolve(builder, sourcePath)));
        const originals = module[sourceExport]();
        assert.ok(Array.isArray(originals), 'Expected the pinned Builder cohort array');
        cohort = new Map(originals.map(original => [original.id, original]));
      }
      blueprint = cohort.get(canonicalId);
    }
    assert.equal(blueprint?.id, producerId);
    const encoded = reused ? existing : Buffer.from(JSON.stringify(blueprint));
    const payloadSha256 = reused ? version : sha256(encoded);
    if (compiled) {
      const geometry = blueprint.cells ?? blueprint.voxels ?? blueprint.placements;
      assert.ok(Array.isArray(geometry));
      assert.equal(sha256(JSON.stringify(geometry)), signature, canonicalId);
      assert.equal(sha256(sourceBlob + '\n' + signature), version, canonicalId);
    } else {
      assert.equal(payloadSha256, version, canonicalId);
    }
    if (reused) reusedPayloads++;
    else await publishFile(name, encoded, existing);
    records.push({ canonicalId, version, sourceBlob, sourcePath, sourceExport, producerId, bytes: encoded.length,
      ...(compiled ? { payloadSha256 } : {}) });
    if (catalogSelection && records.length % 250 === 0) console.error(`Built ${records.length} of ${effective.length} geometry files`);
  }
}
records.sort((a, b) => a.canonicalId.localeCompare(b.canonicalId, 'en'));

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

const manifestBytes = Buffer.from(JSON.stringify(manifest) + '\n');
assert.ok(!existingManifest || existingManifest.equals(manifestBytes), 'Existing manifest belongs to a different source selection');
await publishFile('manifest.json', manifestBytes, existingManifest);
console.log(JSON.stringify({ ...manifest,
  ...(cohort ? { cohortSha256: sha256(cohortBytes), cohortSite: cohort.scope?.site } :
    fullCatalog ? { fullCatalog } : catalogFamily ? { catalogFamily } : { producerPath, producerExport }),
  manifestSha256: sha256(manifestBytes),
  ...(resume ? { reusedPayloads } : {}),
  catalogIdentities: bounded.query().length, independentlyVerifiedVersions: reads.length,
  eagerVersions: eager.length, eagerProducerGroups: new Set(eager.map(source => source.sourcePath + ':' + source.sourceExport)).size,
  totalGeometryBytes: records.reduce((total, row) => total + row.bytes, 0),
  largestReadBytes: Math.max(...records.map(row => row.bytes)), metadataReadWithoutGeometry: true,
  duplicateDispatchesOnce: true, concurrentBoundChecked: Boolean(third), staleCorruptOversizeRefused: true,
  productionAdmissions: bounded.query().filter(entry => entry.settlements.length).length }, null, 2));
