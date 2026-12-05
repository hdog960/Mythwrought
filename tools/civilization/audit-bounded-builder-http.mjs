import assert from 'node:assert/strict';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, directory, ...extra] = process.argv.slice(2);
assert.ok(builder && directory && !extra.length, 'Pass pinned Builder and a bounded geometry directory.');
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
const [first, second, third] = manifest.records;
const firstPayload = await readFile(join(directory, first.version + '.json'));
let truncated = false, unavailable = false;
const requests = [];
const server = createServer(async (request, response) => {
  const prefix = '/geometry/';
  const name = request.url.startsWith(prefix) ? request.url.slice(prefix.length) : '';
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
  const loadSource = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, geometryDirectory });
  const catalog = createBuildingCatalog(ledger, { sources: boundedSources, loadSource });
  assert.equal(catalog.query().length, 3030);
  assert.equal(requests.length, 0);
  const read = record => catalog.inspectBlueprint(record.canonicalId, record.version);
  const firstRead = read(first), duplicate = read(first), secondRead = read(second);
  await assert.rejects(read(third), /load limit/);
  const [firstBlueprint, duplicateBlueprint, secondBlueprint] = await Promise.all([firstRead, duplicate, secondRead]);
  assert.equal(firstBlueprint, duplicateBlueprint);
  assert.equal(firstBlueprint.id, first.producerId);
  assert.equal(secondBlueprint.id, second.producerId);
  for (const record of manifest.records.slice(2)) assert.equal((await read(record)).id, record.producerId);
  assert.deepEqual(new Set(requests), new Set(records.keys()));
  assert.equal(requests.length, records.size);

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
  await assert.rejects(oversized(boundedSources[0]), /size mismatch/);
  assert.ok(canceled, 'The response must be canceled as soon as it exceeds the pinned byte count.');
  console.log(JSON.stringify({ builderHead, builderTree, catalogIdentities: catalog.query().length,
    exactStreamedVersions: records.size, largestPayload: Math.max(...manifest.records.map(row => row.bytes)),
    sameSourceCoalesced: true, twoLoadBound: true, truncatedRefused: true, unavailableRefused: true,
    oversizedStreamCanceled: canceled }, null, 2));
} finally {
  server.closeAllConnections();
  await new Promise(ready => server.close(ready));
}
