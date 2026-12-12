import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import { openReviewedBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { settlementClassAtRegion } from '../../src/civilization/site-discovery.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, receivingFlag, ...extra] = process.argv.slice(2);
const receiving = receivingFlag?.startsWith('--receiving=') && receivingFlag.slice('--receiving='.length);
assert.ok(builder && !extra.length && (receivingFlag === undefined || receiving),
  'Pass the detached Builder source checkout and optionally --receiving=CHECKOUT for the review packets.');
const gitReceiving = (...args) => execFileSync('git', ['-C', receiving, ...args], { encoding: 'utf8' }).trim();
const receivingHead = receiving && gitReceiving('rev-parse', 'HEAD');
if (receiving) assert.equal(gitReceiving('status', '--porcelain', '--untracked-files=all', '--', 'assets/civilization'), '',
  'Use the unchanged receiving review packets');
const { builderHead, builderTree, inherited, createBuildingCatalog, readSourceBlob } = await openPinnedBuilderSources(builder);
const frozenEntries = inherited.query();
const bytesFromGzip = promisify(gunzip);
const assets = receiving ? pathToFileURL(resolve(receiving, 'assets', 'civilization') + sep) :
  new URL('../../assets/civilization/', import.meta.url);
const auditOrigin = new URL('http://civilization-audit.invalid/');
const payloads = new Map([
  ['seed27070-desert-village', 'seed27051-desert-village'],
  ['seed27193-desert-village', 'seed27051-desert-village'],
  ['seed27193-v52-desert-village', 'seed27051-desert-village'],
  ['seed27070-snow', 'seed180-snow'],
  ['seed27193-v52-snow', 'seed180-snow'],
  ['seed27193-v55-snow', 'seed180-snow'],
  ['seed27206-v55-desert-village', 'seed27051-desert-village'],
]);

async function readPackedSource(url) {
  assert.equal(url.origin, auditOrigin.origin);
  const name = url.pathname.slice(1);
  assert.match(name, /^[\w-]+\/(?:approvals|catalog|[a-f0-9]{64})\.json$/);
  try {
    return new Response(await bytesFromGzip(await readFile(new URL(name + '.gz', assets))));
  } catch (error) {
    if (error.code === 'ENOENT') return new Response(null, { status: 404 });
    throw error;
  }
}

const effectiveVersions = new Set();
const scopes = new Set();
const packets = [];
const directories = await readdir(assets, { withFileTypes: true });
for (const { name } of directories.filter(entry => entry.isDirectory())) {
  const module = new URL(name + '/review.mjs', assets);
  let review;
  try {
    ({ review } = await import(module));
  } catch (error) {
    if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url === module.href) continue;
    throw error;
  }

  assert.equal(review.builderHead, builderHead);
  const { scope } = review;
  const [seed, rx, rz] = scope.site.split(':').slice(2).map(Number);
  assert.equal(scope.seed, seed);
  assert.equal(scope.site, 'civ:surface-v1:' + [seed, rx, rz].join(':'));
  const scopeKey = scope.generator + '/' + scope.site;
  assert.ok(!scopes.has(scopeKey), 'Repeated review scope ' + scopeKey);
  scopes.add(scopeKey);
  const settlement = settlementClassAtRegion(seed, rx, rz);
  const opened = await openReviewedBoundedSettlementCatalog(new URL(name + '/', auditOrigin), {
    expectedApprovalBytes: review.approvalBytes, expectedApprovalSha256: review.approvalSha256,
    expectedIndexBytes: review.indexBytes, expectedIndexSha256: review.indexSha256,
    expectedScope: scope, expectedBuilderHead: builderHead, createBuildingCatalog,
    payloadDirectory: new URL((payloads.get(name) ?? name) + '/', auditOrigin), fetchGeometry: readPackedSource,
  });
  assert.equal(opened.placementSha256, review.placementSha256);
  assert.equal(opened.pavedStageSha256, review.pavedStageSha256);

  const admitted = opened.catalog.query({ settlement });
  const ids = admitted.map(({ canonicalId }) => canonicalId);
  assert.deepEqual(ids.toSorted(), review.selection.map(({ canonicalId }) => canonicalId).toSorted(), name);
  const biomes = new Set(admitted.map(({ biome }) => biome));
  assert.equal(biomes.size, 1);
  const [biome] = biomes;
  for (const { canonicalId, sourceVersion } of review.selection) {
    const entry = opened.catalog.get(canonicalId);
    assert.equal(entry.sourceVersion, sourceVersion);
    assert.equal(inherited.get(canonicalId)?.sourceVersion, sourceVersion);
    assert.ok(await opened.catalog.loadBlueprint(canonicalId, { settlement, version: sourceVersion }), canonicalId);
    effectiveVersions.add(canonicalId + ':' + sourceVersion);
  }

  packets.push({ directory: name, scope, biome, settlement, buildings: admitted.length,
    indexSha256: review.indexSha256, approvalSha256: review.approvalSha256 });
}

async function inspectFrozenFixtures() {
  const root = resolve(builder, 'docs/building-pool/unified');
  const { rows } = JSON.parse(await readFile(resolve(root, 'qualification/fixture-placement-candidates.json'), 'utf8'));
  assert.equal(rows.length, 200);
  const { createPlacementContract } = await import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')));
  const evidenceHashes = new Map();
  const fixtureVersions = new Set();
  const superseded = [];
  let alreadyScoped = 0;
  for (const { canonicalId, sourceVersion, qualification, placement, testedSite } of rows) {
    const contract = createPlacementContract(placement);
    assert.equal(contract.canonicalId, canonicalId);
    assert.equal(contract.sourceVersion, sourceVersion);
    assert.equal(qualification, 'provisional');
    const version = canonicalId + ':' + sourceVersion;
    assert.ok(!fixtureVersions.has(version));
    fixtureVersions.add(version);
    const catalogEntry = inherited.get(canonicalId);
    assert.ok(catalogEntry, canonicalId);
    if (catalogEntry.sourceVersion !== sourceVersion)
      superseded.push({ canonicalId, fixtureVersion: sourceVersion, currentVersion: catalogEntry.sourceVersion });
    if (effectiveVersions.has(version)) alreadyScoped++;

    const evidence = testedSite.evidence;
    if (!evidenceHashes.has(evidence)) {
      const evidenceBytes = readSourceBlob('docs/building-pool/unified/' + evidence);
      evidenceHashes.set(evidence, createHash('sha256').update(evidenceBytes).digest('hex'));
    }
    assert.equal(evidenceHashes.get(evidence), testedSite.evidenceSha256, canonicalId);
    assert.ok(contract.orientations.includes(testedSite.turns));
    assert.ok(testedSite.foundationFill <= contract.maxFoundationCells);
  }
  const outstanding = rows.filter(({ canonicalId, sourceVersion }) =>
    inherited.get(canonicalId).sourceVersion === sourceVersion && !effectiveVersions.has(canonicalId + ':' + sourceVersion));
  const awaitingByBiome = Object.fromEntries(Object.entries(Object.groupBy(outstanding, row => inherited.get(row.canonicalId).biome))
    .map(([biome, fixtures]) => [biome, fixtures.length]));
  return { records: rows.length, evidenceFiles: evidenceHashes.size, alreadyScoped, awaitingByBiome, superseded };
}

const frozenFixtures = await inspectFrozenFixtures();

const frozenClassification = Object.fromEntries(Object.entries(Object.groupBy(frozenEntries, entry => entry.disposition))
  .map(([disposition, entries]) => [disposition, entries.length]));
console.log(JSON.stringify({
  ...(receivingHead ? { receivingHead } : {}), builderHead, builderTree, frozenGeometries: frozenEntries.length, frozenClassification,
  frozenCategories: new Set(frozenEntries.map(entry => entry.category)).size,
  frozenFixtures,
  productionCatalogApprovals: frozenEntries.filter(entry => entry.settlements.length > 0).length,
  reviewedScopeCount: packets.length,
  reviewedPlacementApprovals: packets.reduce((count, packet) => count + packet.buildings, 0),
  uniqueScopedVersions: effectiveVersions.size,
  versionsWithoutScopedReview: frozenEntries.length - effectiveVersions.size,
  packets,
}, null, 2));
