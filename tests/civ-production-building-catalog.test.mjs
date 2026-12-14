import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { createBuildingCatalog } from '../assets/civilization/seed42/catalog-runtime.mjs';
import { review } from '../assets/civilization/seed27051-desert-village/review.mjs';
import { openProductionBoundedSettlementCatalog } from '../src/civilization/bounded-building-source.mjs';

const assets = new URL('../assets/civilization/seed27051-desert-village/', import.meta.url);
const read = name => readFile(new URL(name + '.gz', assets)).then(gunzipSync);
const original = JSON.parse(await read('approvals.json'));
const [geometry] = original.admissions;
const receipt = 'sha256:' + 'd'.repeat(64) + '#' + geometry.canonicalId;
const accepted = { schema: 'mythwrought.production-building-approvals.v1', builderHead: review.builderHead,
  indexSha256: review.indexSha256, admissions: [{ ...geometry, residentCapacity: 2, receipts: {
    structural: receipt, functional: receipt, visual: receipt, placement: receipt, approval: receipt,
  } }] };

function connection(packet) {
  const encoded = Buffer.from(JSON.stringify(packet));
  const requests = [];
  const open = (options = {}) => openProductionBoundedSettlementCatalog('https://example.invalid/village', {
    expectedApprovalBytes: encoded.length,
    expectedApprovalSha256: createHash('sha256').update(encoded).digest('hex'),
    expectedBuilderHead: review.builderHead, expectedIndexBytes: review.indexBytes, expectedIndexSha256: review.indexSha256,
    createBuildingCatalog,
    async fetchGeometry(url) {
      const name = url.pathname.split('/').at(-1);
      requests.push(name);
      return new Response(name === 'production-approvals.json' ? encoded : await read(name));
    }, ...options,
  });
  return { open, requests };
}

test('a pinned production packet admits only the exact verified original source', async () => {
  const { open, requests } = connection(accepted);
  const { catalog, qualifiedVersions, residentCapacity } = await open();
  assert.equal(qualifiedVersions, 1);
  assert.deepEqual(requests, ['production-approvals.json', 'catalog.json']);
  assert.deepEqual(catalog.query({ biome: 'desert', settlement: 'village' }).map(entry => entry.canonicalId),
    [geometry.canonicalId]);
  const house = catalog.get(geometry.canonicalId);
  assert.equal(residentCapacity(house), 2);
  assert.equal(residentCapacity({ ...house }), 0);
  const loaded = await catalog.loadBlueprint(geometry.canonicalId, { settlement: 'village', version: geometry.sourceVersion });
  assert.equal(loaded.id, geometry.canonicalId);
  assert.deepEqual(requests, ['production-approvals.json', 'catalog.json', geometry.sourceVersion + '.json']);
  assert.equal(await catalog.loadBlueprint(geometry.canonicalId, { settlement: 'city', version: geometry.sourceVersion }), null);
});

test('a reviewed single site or missing production evidence cannot issue portable admissions', async () => {
  const reviewed = connection(original);
  await assert.rejects(reviewed.open(), /Production settlement evidence/);
  assert.deepEqual(reviewed.requests, ['production-approvals.json']);
  const lostEvidence = structuredClone(accepted);
  delete lostEvidence.admissions[0].receipts.placement;
  await assert.rejects(connection(lostEvidence).open(), /Production settlement evidence/);
  await assert.rejects(connection(accepted).open({ expectedApprovalSha256: 'a'.repeat(64) }), /packet content mismatch/);
  const stale = structuredClone(accepted);
  stale.admissions[0].sourceVersion = 'b'.repeat(64);
  await assert.rejects(connection(stale).open(), /Admission evidence is incomplete or stale/);
});

test('bounded verified source reuse preserves exact identity and makes fresh blueprints', async () => {
  const scope = { settlement: 'village', version: geometry.sourceVersion };
  const expected = JSON.parse(await read(geometry.sourceVersion + '.json'));
  for (const [verifiedTextBudget, sourceReads] of [[0, 2], [1, 2], [2 * 1024 * 1024, 1]]) {
    const { open, requests } = connection(accepted);
    const { catalog } = await open({ verifiedTextBudget });
    const first = await catalog.loadBlueprint(geometry.canonicalId, scope);
    assert.deepEqual(first, expected);
    first.title = 'changed by unrelated caller';
    assert.deepEqual(await catalog.loadBlueprint(geometry.canonicalId, scope), expected);
    assert.equal(await catalog.loadBlueprint(geometry.canonicalId, { ...scope, version: 'b'.repeat(64) }), null);
    assert.equal(requests.filter(name => name === geometry.sourceVersion + '.json').length, sourceReads);
  }
});
