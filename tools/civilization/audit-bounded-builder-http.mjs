import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createBoundedBuildingSource, openBoundedBuildingCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, directory, mode, ...extra] = process.argv.slice(2);
const readIndex = mode === '--index';
assert.ok(builder && directory && (!mode || readIndex) && !extra.length,
  'Pass pinned Builder and a bounded geometry directory. Add --index to check the HTTP catalog and representative geometry.');
const [{ builderHead, builderTree, createBuildingCatalog, ledger, sources }, manifestBytes] = await Promise.all([
  openPinnedBuilderSources(builder), readFile(join(directory, 'manifest.json'), 'utf8'),
]);
const manifest = JSON.parse(manifestBytes);
assert.equal(manifest.builderTree, builderTree);
assert.ok(manifest.records.length >= 3);
const records = new Map(manifest.records.map(record => [record.version + '.json', record]));
const boundedSources = manifest.records.map(({ canonicalId, version }) => {
  const source = sources.get(canonicalId);
  assert.equal(source?.version, version);
  return { ...source, sourceSelection: 'bounded' };
});
const sample = readIndex ? [...new Set([
  manifest.records.find(record => record.producerId !== record.canonicalId),
  manifest.records.find(record => record.payloadSha256),
  manifest.records.reduce((largest, row) => row.bytes > largest.bytes ? row : largest),
  ...manifest.records.slice(0, 3),
].filter(Boolean))].slice(0, 3) : manifest.records;
const [first, second, third] = sample;
const firstPayload = await readFile(join(directory, first.version + '.json'));
const firstSource = boundedSources.find(source => source.canonicalId === first.canonicalId);
const index = readIndex ? await readFile(join(directory, 'catalog.json')) : null;
const expectedIndexSha256 = index && createHash('sha256').update(index).digest('hex');
let truncated = false, unavailable = false;
let indexRequests = 0;
const requests = [];
const server = createServer(async (request, response) => {
  const prefix = '/geometry/';
  const name = request.url.startsWith(prefix) ? request.url.slice(prefix.length) : '';
  if (index && name === 'catalog.json') {
    indexRequests++;
    response.end(index);
    return;
  }
  const record = records.get(name);
  if (!record || unavailable) {
    response.writeHead(404).end();
    return;
  }
  requests.push(name);
  if (truncated) {
    response.end(firstPayload.subarray(0, -1));
    return;
  }
  await pipeline(createReadStream(join(directory, name)), response).catch(() => {});
});
await new Promise((ready, reject) => server.listen(0, '127.0.0.1', ready).once('error', reject));

try {
  const geometryDirectory = 'http://127.0.0.1:' + server.address().port + '/geometry';
  const openIndex = digest => openBoundedBuildingCatalog(geometryDirectory, { expectedBuilderHead: builderHead,
    expectedIndexSha256: digest, expectedIndexBytes: index.length, createBuildingCatalog });
  if (readIndex) await assert.rejects(openIndex('0'.repeat(64)), /catalog content mismatch/);
  const catalog = readIndex ? await openIndex(expectedIndexSha256) : createBuildingCatalog(ledger, {
    sources: boundedSources, loadSource: createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, geometryDirectory }),
  });
  assert.equal(catalog.query().length, 3030);
  assert.equal(requests.length, 0);
  assert.equal(await catalog.loadBlueprint(first.canonicalId, { settlement: 'city', version: first.version }), null);
  assert.equal(requests.length, 0);
  const read = record => catalog.inspectBlueprint(record.canonicalId, record.version);
  const firstRead = read(first), duplicate = read(first), secondRead = read(second);
  await assert.rejects(read(third), /load limit/);
  const [firstBlueprint, duplicateBlueprint, secondBlueprint] = await Promise.all([firstRead, duplicate, secondRead]);
  assert.equal(firstBlueprint, duplicateBlueprint);
  assert.equal(firstBlueprint.id, first.producerId);
  assert.equal(secondBlueprint.id, second.producerId);
  for (const record of sample.slice(2)) assert.equal((await read(record)).id, record.producerId);
  assert.deepEqual(new Set(requests), new Set(sample.map(record => record.version + '.json')));
  assert.equal(requests.length, sample.length);

  truncated = true;
  await assert.rejects(read(first), /size mismatch/);
  unavailable = true;
  await assert.rejects(read(first), /HTTP 404/);
  let canceled = false;
  const overflow = new ReadableStream({
    start(stream) {
      stream.enqueue(firstPayload);
      stream.enqueue(new Uint8Array(1));
    },
    cancel() { canceled = true; },
  });
  const oversized = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, geometryDirectory,
    fetchGeometry: () => new Response(overflow) });
  await assert.rejects(oversized(firstSource), /size mismatch/);
  assert.ok(canceled, 'The response must be canceled as soon as it exceeds the pinned byte count.');
  console.log(JSON.stringify({ builderHead, builderTree, catalogIdentities: catalog.query().length,
    ...(readIndex ? { expectedIndexSha256, indexBytes: index.length, indexRequests, wrongIndexRefused: true,
      geometryReadsDuringOpen: 0, streamedIdentities: sample.map(({ canonicalId, producerId, version, payloadSha256 }) =>
        ({ canonicalId, producerId, version, ...(payloadSha256 ? { payloadSha256 } : {}) })) } : {}),
    exactStreamedVersions: sample.length, largestPayload: Math.max(...sample.map(row => row.bytes)),
    sameSourceCoalesced: true, twoLoadBound: true, truncatedRefused: true, unavailableRefused: true,
    oversizedStreamCanceled: canceled }, null, 2));
} finally {
  server.closeAllConnections();
  await new Promise(ready => server.close(ready));
}
