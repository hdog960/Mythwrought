import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { pack3AssetBudget, pack3CompactAssetBudget, PACK3_RUNTIME_EXPANDED_INPUT_LIMIT, PACK3_RUNTIME_LIMIT }
  from '../../src/builder-assets/pack3-runtime.mjs';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const [builder, output] = process.argv.slice(2);
assert.ok(builder && output, 'Pass the pinned Builder checkout and a fresh report path');
const start = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
async function pinned(file, digest, directory = evidence) {
  const raw = await readFile(new URL(file, directory));
  assert.equal(sha(raw), digest, file);
  return JSON.parse(file.endsWith('.gz') ? gunzipSync(raw) : raw);
}

const files = {
  'original-building-architecture-3030-v1200-native.json.gz': '465195d7e941df2568b04f7abc9cec391cdfc3ce2a31ca68eb1e383971da909d',
  'original-builder-handoff-v1270-201-qualified-reconciliation.json.gz': '445f530415d79ea1ee0978b517e9cb8f6d44ff12f0fe59da6957eb0d08883bcf',
  'manual14-city-town-v2-post-terrain-fix-native.json': '7441fa2c146c2cba1b1b2c35c5bf2ffcabdb33bf1ce0d6a9611793dc1786aa27',
  'original-oversized-pack3-section-and-residency-refusals.json': 'd98620cf1701eb23c7f55121b61c58f9931590f5f11a00dfab065d58025be528',
};
const approvalRoot = new URL('../../assets/civilization/ordinary-desert-production/', import.meta.url);
const approvalBytes = await readFile(new URL('production-approvals.json.gz', approvalRoot));
const approvalSha256 = sha(approvalBytes);
const approvals = JSON.parse(gunzipSync(approvalBytes));
const [architecture, reconciliationPacket, sameSeed, prior] = await Promise.all(Object.entries(files).map(([file, hash]) => pinned(file, hash)));
assert.equal(architecture.rows.length, 3030);
assert.equal(architecture.builderHead, reconciliationPacket.builderHead);
assert.equal(architecture.builderHead, approvals.builderHead);
const admitted = new Map(approvals.admissions.map(({ canonicalId, sourceVersion }) => [canonicalId, sourceVersion]));
const oldRoster = reconciliationPacket.reconciliation.filter(row => row.action === 'production-admitted');
assert.equal(admitted.size, oldRoster.length);
assert.ok(oldRoster.every(row => admitted.get(row.canonicalId) === row.sourceVersion));

const roofCount = row => row.owners.find(([id]) => id === 'pack3')?.[1] ?? 0;
const roofs = architecture.rows.map(row => ({ ...row, count: roofCount(row) })).filter(row => row.count);
const standalone = roofs.filter(row => row.count > PACK3_RUNTIME_LIMIT);
const individuallyCountFit = roofs.filter(row => row.count <= PACK3_RUNTIME_LIMIT);
const summarize = (rows, key) => Object.fromEntries([...Map.groupBy(rows, key)].map(([k, found]) => [k, found.length]));

function pairExposure(rows) {
  const versions = new Set(), families = new Set();
  let pairs = 0;
  for (let left = 0; left < rows.length - 1; left++) for (let right = left + 1; right < rows.length; right++) {
    if (rows[left].count + rows[right].count <= PACK3_RUNTIME_LIMIT) continue;
    pairs++;
    for (const { canonicalId, family } of [rows[left], rows[right]]) {
      versions.add(canonicalId);
      families.add(family);
    }
  }
  return { versions: rows.length, pairs, affectedVersions: versions.size, affectedFamilies: families.size };
}

const all = pairExposure(individuallyCountFit);
const sameBiome = Object.fromEntries([...Map.groupBy(individuallyCountFit, row => row.biome)]
  .map(([biome, rows]) => [biome, pairExposure(rows)]));
const admittedRoofs = individuallyCountFit.filter(row => admitted.get(row.canonicalId) === row.sourceVersion);
const admittedPairs = pairExposure(admittedRoofs);

const sourceId = 'r4:castle-palace:desert:medium:03';
const frozen = await openPinnedBuilderSources(builder);
assert.deepEqual([frozen.builderHead, frozen.builderTree], [architecture.builderHead, architecture.builderTree]);
const source = frozen.sources.get(sourceId);
const { blueprint } = await readPinnedBlueprint(frozen.inherited, source);
const { overlay, placement } = originalInstitutionPlacement(blueprint, source.version);
const rows = overlay.staticPlacements.filter(row => row.asset.startsWith('pack3:'));
const asset = 'pack3:024';
assert.equal(source.version, '8496747535b43c90a19a1303ee24ea47ea365eb50352cdd7c8228a1f6684c72a');
assert.equal(rows.length, 4160);
assert.ok(rows.every(row => row.asset === asset));
assert.equal(new Set(rows.map(row => row.at.join(','))).size, rows.length);
const cost = [0, 1, 2, 3].flatMap(yaw => [pack3AssetBudget(asset, yaw, true).raw,
  ...Array.from({ length: 16 }, (_, mask) => [false, true].map(literal =>
    pack3CompactAssetBudget(asset, yaw, true, mask, literal).raw)).flat() ]);
const lowerPerCell = Math.min(...cost);
const heights = [...new Set(rows.map(({ at }) => at[1]))].sort((a, b) => a - b);
const partitions = new Map();
for (let y = 4; y <= 22; y++) {
  const sections = heights.map(height => runtimeSectionForY(height + y));
  assert.ok(sections.every(Number.isInteger));
  partitions.set(sections.join(','), new Map(heights.map((height, index) => [height, sections[index]])));
}
const rotationResults = placement.orientations.map(turns => {
  const [width, , depth] = placement.dimensions;
  const place = tradePlacementTransform({ extents: { x: width, z: depth } }, { origin: [0, 0, 0], turns });
  const transformed = rows.map(row => place(row.at));
  let minimumPeakCount = Infinity;
  for (const sections of partitions.values()) for (let dx = 0; dx < 16; dx++) for (let dz = 0; dz < 16; dz++) {
    const counts = new Uint16Array(4096);
    let peak = 0;
    for (const [x, y, z] of transformed) {
      const bucket = (Math.floor((x + dx) / 16) * 16 + Math.floor((z + dz) / 16)) * 16 + sections.get(y);
      assert.ok(bucket >= 0 && bucket < counts.length);
      peak = Math.max(peak, ++counts[bucket]);
    }
    minimumPeakCount = Math.min(minimumPeakCount, peak);
  }
  return { turns, minimumPeakCount, rawLowerBound: minimumPeakCount * lowerPerCell };
});
assert.ok(rotationResults.every(row => row.rawLowerBound > PACK3_RUNTIME_EXPANDED_INPUT_LIMIT));

const sites = sameSeed.receipts.map(({ site }) => site);
assert.deepEqual(sites, ['civ:surface-v1:1775983142:13:-2', 'civ:surface-v1:1775983142:-2:-2']);
assert.equal(sameSeed.ownerRows.pack3, 583);
const report = { runtime: '33b4f5ae3c1c0c8a3a2cae6e416a48f0cbec8dec', inputSha256: files,
  approvalSha256, builder: [frozen.builderHead, frozen.builderTree], productionAdmitted: admitted.size,
  wholeSeedLimit: PACK3_RUNTIME_LIMIT, originalVersions: architecture.rows.length, originalsWithPack3: roofs.length,
  standalone: { versions: standalone.length, families: new Set(standalone.map(row => row.family)).size,
    byType: summarize(standalone, row => row.category), bySize: summarize(standalone, row => row.size) },
  pairExposure: { scope: 'Separate distinct original versions by authored counts only. Same-seed terrain, receiving and renderer fit are untested.',
    all, sameBiome, admittedPairs, largestAdmittedSingle: Math.max(...admittedRoofs.map(row => row.count)) },
  exactRegionalProof: { scope: 'Prior exact shared-seed Sunford and Desert Town warm/cold. The Town receipt does not own Pack 3.',
    seed: 1775983142, sites, pack3Rows: sameSeed.ownerRows.pack3, remainingLegacyRows: PACK3_RUNTIME_LIMIT - sameSeed.ownerRows.pack3 },
  existingStandalonePhysicalRefusals: prior.results.map(({ id, version, roofCells, optimisticMinimum }) =>
    ({ id, version, roofCells, rawLowerBound: optimisticMinimum.section.raw })),
  additionalStandalonePhysicalRefusal: { id: sourceId, version: source.version, sourceBlob: source.sourceBlob,
    originalRows: rows.length, asset, heights, exhaustiveXzPhasesPerPartition: 256, baseHeightWindow: [4, 22],
    heightPartitions: partitions.size, optimisticRawPerCell: lowerPerCell, rawLimit: PACK3_RUNTIME_EXPANDED_INPUT_LIMIT,
    rotationResults }, originalGeometryReads: 1, elapsedMs: Math.round(performance.now() - start) };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
