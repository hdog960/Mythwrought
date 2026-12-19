import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createBuildingCatalog } from '../assets/civilization/seed42/catalog-runtime.mjs';
import { review } from '../assets/civilization/seed27051-desert-village/review.mjs';
import { openProductionBoundedSettlementCatalog } from '../src/civilization/bounded-building-source.mjs';
import { reconcileBuilderHandoff } from '../tools/civilization/builder-handoff-reconciliation.mjs';
import { classificationContractSha256 } from '../tools/civilization/original-building-architecture.mjs';
import { originalServiceReceiptReferences } from '../tools/civilization/write-original-service-production.mjs';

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


test('the service reconciliation preserves distinct exact placement and structural receipts', async t => {
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  const recorded = await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/' +
    'switchback-quarry-v124206-catalog/decision.json', import.meta.url));
  const production = JSON.parse(gunzipSync(await readFile(new URL('../assets/civilization/' +
    'ordinary-desert-production/production-approvals.json.gz', import.meta.url))));
  const { schema, builderHead, builderTree, entries } = JSON.parse(recorded);
  const [entry] = entries;
  const { canonicalId, sourceVersion, source } = entry;
  const acceptedOriginal = production.admissions.find(row => row.canonicalId === canonicalId);
  assert.deepEqual(originalServiceReceiptReferences(entry, digest(recorded)), acceptedOriginal.receipts);
  assert.notEqual(acceptedOriginal.receipts.placement, acceptedOriginal.receipts.structural);
  const legacy = originalServiceReceiptReferences({ ...entry, placementReceipt: undefined, originalVisual: undefined },
    digest(recorded));
  assert.equal(legacy.placement, entry.native);
  assert.equal(legacy.visual, entry.functional);

  const dir = await mkdtemp(join(tmpdir(), 'civ-service-reconciliation-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const member = { canonicalId, sourceVersion, category: 'farm-barn', biome: 'mountain', size: 'medium' };
  const architecturePath = join(dir, 'architecture.json');
  await writeFile(architecturePath, JSON.stringify({ builderHead, builderTree, classificationContractSha256,
    inspected: 1, rows: [{ ...member, state: 'classified' }] }));
  const sources = new Map([[canonicalId, { version: sourceVersion, sourcePath: source.path, sourceBlob: source.blob }]]);

  async function reconcile(label, data, changedReceipt) {
    const candidateDirectory = join(dir, label);
    await mkdir(candidateDirectory);
    const decision = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data));
    const index = JSON.stringify({ geometry: { builderTree }, sources: [{ canonicalId, version: sourceVersion }] });
    const indexSha256 = digest(index);
    const receipts = { ...acceptedOriginal.receipts, approval: 'sha256:' + digest(decision) + '#' + canonicalId,
      ...changedReceipt };
    const packet = JSON.stringify({ indexSha256, admissions: [{ ...acceptedOriginal, receipts }] });
    const pins = { expectedBuilderHead: builderHead, expectedIndexBytes: Buffer.byteLength(index),
      expectedIndexSha256: indexSha256, expectedApprovalBytes: Buffer.byteLength(packet),
      expectedApprovalSha256: digest(packet), geometry: {} };
    await Promise.all([
      writeFile(join(candidateDirectory, 'decision.json'), decision),
      writeFile(join(candidateDirectory, 'catalog.json.gz'), gzipSync(index)),
      writeFile(join(candidateDirectory, 'production-approvals.json.gz'), gzipSync(packet)),
      writeFile(join(candidateDirectory, 'catalog-pins.mjs'), 'export const pins = ' + JSON.stringify(pins)),
    ]);
    return reconcileBuilderHandoff({ builder: dir, builderHead, builderTree, sources, members: [member],
      approvals: [], architecturePath, fixtures: [], runtimeReports: [], candidateDirectory });
  }

  // The approved original supplies the receipts. The disposable packet exercises only the reader.
  const decision = { schema, builderHead, builderTree, priorProductionVersions: 0, newlyAdmitted: 1, entries };
  const result = await reconcile('separate-receipts', decision);
  assert.equal(result.pendingActions['ready-for-admission'], 1);
  assert.equal(result.geometryReads, 0);
  await assert.rejects(reconcile('substituted-placement', decision, { placement: entry.native }), assert.AssertionError);
  await assert.rejects(reconcile('substituted-structural', decision, { structural: entry.placementReceipt }), assert.AssertionError);
  await assert.rejects(reconcile('substituted-visual', decision, { visual: entry.functional }), assert.AssertionError);
  await assert.rejects(reconcile('candidate-only', recorded), /still requires canonical review/);
});
