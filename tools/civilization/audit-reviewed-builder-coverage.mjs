import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { openReviewedBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { villageExtensionPlacementOutcome, villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { settlementClassAtRegion } from '../../src/civilization/site-discovery.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, ...flags] = process.argv.slice(2);
const receivingFlag = flags.find(flag => flag.startsWith('--receiving='));
const receiving = receivingFlag?.startsWith('--receiving=') && receivingFlag.slice('--receiving='.length);
const inspectMaterials = flags.includes('--fixture-materials');
assert.ok(builder && flags.length === Number(Boolean(receiving)) + Number(inspectMaterials),
  'Pass the detached Builder source checkout and optionally --receiving=CHECKOUT. Add --fixture-materials to inspect the outstanding exact versions.');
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
const reviews = new Map();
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
  reviews.set(name, review);
}

async function inspectCommissionedExtensions() {
  if (!receivingHead) return [];
  const directory = 'seed32231-v55-desert-city';
  const asset = 'assets/civilization/' + directory + '/saffrongate-school.json.gz';
  if (gitReceiving('ls-tree', '--name-only', receivingHead, '--', asset) === '') return [];

  const readBlob = path => execFileSync('git', ['-C', receiving, 'show', receivingHead + ':' + path], {
    maxBuffer: 32 * 1024 * 1024,
  });
  const evidence = 'docs/developer-checkpoints/evidence/2026-12-12/v567-desert-schoolhouse';
  const intake = JSON.parse(readBlob(evidence + '-intake.json'));
  const browser = JSON.parse(readBlob(evidence + '-browser.json'));
  const review = reviews.get(directory);
  const { scope } = review;
  assert.equal(intake.builderHead, builderHead);
  assert.deepEqual(intake.scope, scope);
  assert.deepEqual(browser.scope, scope);
  assert.deepEqual(intake.predecessors, { placementSha256: review.placementSha256, pavingSha256: review.pavedStageSha256 });

  const { record } = JSON.parse(await bytesFromGzip(readBlob(asset)));
  const digest = createHash('sha256').update(record).digest('hex');
  assert.equal(digest, intake.extensionSha256);
  const reference = villagePlacementReceiptReference(scope, digest, 'extension', intake.extension);
  const outcome = villageExtensionPlacementOutcome(reference, record);
  assert.ok(outcome, 'The tracked record must be a valid extension of the reviewed site');
  assert.equal(browser.receipt.outcome, outcome);
  assert.equal(browser.receipt.request.evidence, reference);
  assert.equal(browser.receipt.request.source, 'civ:extension');
  assert.equal(browser.receipt.request.expectedRevision, 2);
  assert.equal(browser.receipt.revision, 3);
  assert.equal(browser.receipt.revision, intake.extensionReceiptRevision);
  assert.equal(browser.pass, true);
  assert.equal(browser.priorCityReceiptsExact, true);
  assert.equal(intake.coldReopen, true);
  assert.deepEqual(browser.errors, []);
  assert.equal(browser.restoredFixtures, intake.originalFixtures);

  const { placements } = JSON.parse(outcome);
  assert.deepEqual(placements.slice(0, -1), review.selection);
  const placement = placements.at(-1);
  assert.deepEqual(placement, intake.plot);
  const { canonicalId, sourceVersion } = placement;
  assert.equal(canonicalId, browser.school);
  assert.equal(sourceVersion, intake.boundedOriginalSource);
  const entry = inherited.get(canonicalId);
  assert.equal(entry?.sourceVersion, sourceVersion);
  assert.ok(await inherited.inspectBlueprint(canonicalId, sourceVersion), canonicalId);
  assert.deepEqual(intake.approvedSettlementClasses, []);
  assert.deepEqual(entry.settlements, []);

  return [{ directory, scope, extension: intake.extension, digest, placement,
    receiptRevision: browser.receipt.revision, restoredOriginalFixtures: browser.restoredFixtures }];
}

const extensions = await inspectCommissionedExtensions();
const combinedVersions = new Set(effectiveVersions);
for (const { placement: { canonicalId, sourceVersion } } of extensions) combinedVersions.add(canonicalId + ':' + sourceVersion);

async function inspectOriginalMaterials(outstanding) {
  const screened = [];
  for (const { canonicalId, sourceVersion } of outstanding) {
    const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
    assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), sourceVersion, canonicalId);
    const cells = blueprint.placements ?? blueprint.voxels ?? blueprint.cells;
    assert.ok(Array.isArray(cells), canonicalId);
    const dependencies = new Set(), unresolved = new Map();
    for (const cell of cells) {
      const asset = cell.asset ?? cell.material ?? cell.ref;
      if (!/^pack[1-5]:/.test(asset ?? '')) continue;
      const numericId = cell.numericId ?? cell.candidateId ?? null;
      const variant = cell.physicalVariant ?? cell.variant ?? null;
      const orientation = cell.orientation ?? cell.facing;
      const facing = ['north', 'east', 'south', 'west', 0, 1, 2, 3].includes(orientation) ? orientation : 'north';
      const key = JSON.stringify([asset, numericId, variant, facing]);
      if (dependencies.has(key)) {
        if (unresolved.has(key)) unresolved.get(key).cells++;
        continue;
      }
      dependencies.add(key);
      try {
        // Resolve the serialized variant and family only. Native support and orientation still require a separate check.
        resolveManualFivePackAsset(asset, { numericId, variant, orientation: facing });
      } catch (error) {
        if (!(error instanceof RangeError || error instanceof TypeError) &&
            !/^(Ambiguous manual family|Pack 5 requires an explicit authored variant)/.test(error.message)) throw error;
        unresolved.set(key, { asset, firstAt: cell.at ?? [cell.x, cell.y, cell.z], cells: 1, reason: error.message });
      }
    }
    const { biome, category, size } = inherited.get(canonicalId);
    screened.push({ canonicalId, sourceVersion, biome, category, size, dependencySignatures: dependencies.size,
      unresolved: [...unresolved.values()] });
  }
  return { sources: screened.length, sourcesWithUnresolvedReferences: screened.filter(row => row.unresolved.length).length,
    screened };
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
    if (combinedVersions.has(version)) alreadyScoped++;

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
    inherited.get(canonicalId).sourceVersion === sourceVersion && !combinedVersions.has(canonicalId + ':' + sourceVersion));
  const awaitingByBiome = Object.fromEntries(Object.entries(Object.groupBy(outstanding, row => inherited.get(row.canonicalId).biome))
    .map(([biome, fixtures]) => [biome, fixtures.length]));
  return { records: rows.length, evidenceFiles: evidenceHashes.size, alreadyScoped, awaitingByBiome, superseded,
    ...(inspectMaterials ? { serializedMaterialScreen: await inspectOriginalMaterials(outstanding) } : {}) };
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
  commissionedExtensions: extensions,
  uniqueVersionsWithBoundedReviewOrCommissionedExtension: combinedVersions.size,
  versionsWithoutBoundedReviewOrCommissionedExtension: frozenEntries.length - combinedVersions.size,
  packets,
}, null, 2));
