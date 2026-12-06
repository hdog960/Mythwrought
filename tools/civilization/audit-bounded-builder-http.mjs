import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createBoundedBuildingSource, openBoundedBuildingCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, directory, mode, ...extra] = process.argv.slice(2);
const reviewedIndex = mode === '--browser-reviewed-index';
const browserIndex = reviewedIndex || mode === '--browser-index';
const readIndex = mode === '--index' || browserIndex;
assert.ok(builder && directory && (!mode || readIndex) && !extra.length,
  'Pass pinned Builder and a bounded geometry directory. Add --index for the HTTP catalog or --browser-index to verify it in Chromium too. Use --browser-reviewed-index for an exact pinned review packet.');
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
const approvalBytes = reviewedIndex ? await readFile(join(directory, 'approvals.json')) : null;
const expectedApprovalSha256 = approvalBytes && createHash('sha256').update(approvalBytes).digest('hex');
const approvalPacket = approvalBytes && JSON.parse(approvalBytes);
let truncated = false, unavailable = false;
let indexRequests = 0;
const requests = [];
const browserEntry = '/bounded-building-source.mjs';
const builderModules = new Set([
  'src/building-pool/unified/catalog.mjs', 'src/building-pool/unified/placement.mjs',
  'src/building-pool/unified/placement-source.mjs', 'src/building-pool/unified/source-loader.mjs',
  'src/depth.mjs', 'src/world-height.mjs', 'src/floating-islands/sky-runtime-adapter.mjs',
]);
const server = createServer(async (request, response) => {
  if (browserIndex) {
    if (request.url === '/') {
      response.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Bounded Builder catalog audit</title>');
      return;
    }
    const module = request.url.slice('/builder/'.length);
    const path = request.url === browserEntry ? new URL('../../src/civilization/bounded-building-source.mjs', import.meta.url) :
      request.url.startsWith('/builder/') && builderModules.has(module) ? join(builder, module) : null;
    if (path) {
      response.setHeader('content-type', 'text/javascript');
      await pipeline(createReadStream(path), response).catch(() => {});
      return;
    }
  }
  const prefix = '/geometry/';
  const name = request.url.startsWith(prefix) ? request.url.slice(prefix.length) : '';
  if (approvalBytes && name === 'approvals.json') { response.end(approvalBytes); return; }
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

  let browserProof;
  if (browserIndex) {
    const { chromium } = createRequire(import.meta.url)('playwright');
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox'] });
    try {
      const page = await browser.newPage();
      await page.goto(new URL(geometryDirectory).origin);
      const beforeBrowserRead = requests.length;
      const browserIndexIdentity = { expectedBuilderHead: builderHead, expectedIndexSha256, expectedIndexBytes: index.length };
      const { available, productionAdmissions, secureContext } = await page.evaluate(async ({ browserEntry, pins }) => {
        const [{ openBoundedBuildingCatalog }, { createBuildingCatalog }] = await Promise.all([
          import(browserEntry), import('/builder/src/building-pool/unified/catalog.mjs'),
        ]);
        globalThis.catalog = await openBoundedBuildingCatalog(location.origin + '/geometry', { ...pins, createBuildingCatalog });
        return { available: catalog.query().filter(entry => entry.sourceVersion).length,
          productionAdmissions: catalog.query().filter(entry => entry.settlements.length).length, secureContext: isSecureContext };
      }, { browserEntry, pins: browserIndexIdentity });
      assert.equal(available, manifest.records.length);
      assert.equal(productionAdmissions, 0);
      assert.ok(secureContext);
      assert.equal(requests.length, beforeBrowserRead);
      const { canonicalId, producerId, version, bytes } = sample.reduce((largest, row) => row.bytes > largest.bytes ? row : largest);
      const id = await page.evaluate(async ({ canonicalId, version }) => (await catalog.inspectBlueprint(canonicalId, version)).id,
        { canonicalId, version });
      assert.equal(id, producerId);
      assert.deepEqual(requests.slice(beforeBrowserRead), [version + '.json']);
      browserProof = { chromium: browser.version(), available, productionAdmissions, secureContext, geometryReadsDuringOpen: 0, canonicalId, producerId, version, bytes };
      if (reviewedIndex) {
        const beforeReview = requests.length;
        const expectedScope = approvalPacket.scope;
        const reviewed = await page.evaluate(async ({ browserEntry, pins, expectedScope }) => {
          const [{ openReviewedBoundedSettlementCatalog }, { createBuildingCatalog }] = await Promise.all([
            import(browserEntry), import('/builder/src/building-pool/unified/catalog.mjs'),
          ]);
          const open = overrides => openReviewedBoundedSettlementCatalog(location.origin + '/geometry', {
            ...pins, createBuildingCatalog, expectedScope, ...overrides,
          });
          const wrongPin = await open({ expectedApprovalSha256: '0'.repeat(64) })
            .then(() => false, error => error.message.includes('content mismatch'));
          const wrongScope = await open({ expectedScope: { ...expectedScope, site: expectedScope.site + ':other' } })
            .then(() => false, error => error.message.includes('pinned scope'));
          const reviewed = await open();
          return { wrongPin, wrongScope, placementSha256: reviewed.placementSha256, pavingSha256: reviewed.pavedStageSha256,
            admittedVersions: reviewed.catalog.query().filter(entry => entry.settlements.length).length };
        }, { browserEntry, expectedScope, pins: { ...browserIndexIdentity, expectedApprovalSha256, expectedApprovalBytes: approvalBytes.length } });
        assert.ok(reviewed.wrongPin && reviewed.wrongScope);
        assert.equal(reviewed.admittedVersions, approvalPacket.admissions.length);
        assert.equal(reviewed.placementSha256, approvalPacket.placementSha256);
        assert.equal(reviewed.pavingSha256, approvalPacket.pavedStageSha256);
        assert.equal(requests.length, beforeReview);
        browserProof.reviewed = { ...reviewed, geometryReads: 0 };
      }
    } finally {
      await browser.close();
    }
  }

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
    ...(browserProof ? { browserProof } : {}),
    exactStreamedVersions: sample.length, largestPayload: Math.max(...sample.map(row => row.bytes)),
    sameSourceCoalesced: true, twoLoadBound: true, truncatedRefused: true, unavailableRefused: true,
    oversizedStreamCanceled: canceled }, null, 2));
} finally {
  server.closeAllConnections();
  await new Promise(ready => server.close(ready));
}
