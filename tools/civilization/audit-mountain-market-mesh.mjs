import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { Manual14ChunkBudgetExceeded, manual14ChunkKey, meshManual14Chunk,
  validateManual14ChunkBudgets } from '../../src/builder-assets/manual14-mesh.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { measureNorthRoofBudget } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, output] = process.argv.slice(2);
assert.ok(builder && output, 'Pass the pinned Builder checkout and a fresh report path');
const prior = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-12/v710-original-mountain-market-budget.json', import.meta.url), 'utf8'));
const { builderHead, builderTree, inherited, sources, git } = await openPinnedBuilderSources(builder);
assert.deepEqual([builderHead, builderTree], [prior.builderHead, prior.builderTree]);
const digest = value => createHash('sha256').update(value).digest('hex');
const blueprints = new Map(), fixtureSources = [];
for (const { canonicalId, sourceVersion } of prior.marketCandidates) {
  const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
  const { signature, sourceBlob, sourcePath, versionBasis } = sources.get(canonicalId);
  const payloadSha256 = digest(JSON.stringify(blueprint));
  if (versionBasis === 'compiled-cells-and-source') {
    assert.equal(git('rev-parse', builderHead + ':' + sourcePath), sourceBlob);
    assert.equal(digest(JSON.stringify(blueprint.cells ?? blueprint.voxels ?? blueprint.placements)), signature);
    assert.equal(digest(sourceBlob + '\n' + signature), sourceVersion);
  } else {
    assert.equal(payloadSha256, sourceVersion);
  }
  const originalPack5 = blueprint.voxels.filter(row => row.material.startsWith('pack5:')).map(
    ({ x, y, z, material, orientation, physicalVariant, role }) => ({
      at: [x, y, z], asset: material, orientation: orientation ?? null, variant: physicalVariant ?? null, role,
    }));
  fixtureSources.push({ canonicalId, sourceVersion, sourceBlob, payloadSha256, versionBasis, originalPack5 });
  blueprints.set(canonicalId, blueprint);
}
assert.equal(fixtureSources.length, 12);

const roofOrientations = ['north', 'east', 'south', 'west'];
const results = [];
for (const { canonicalId, sourceVersion, manual14Cells, budget } of prior.marketCandidates.filter(row => row.budget?.roofPasses > 0)) {
  const { voxels } = blueprints.get(canonicalId);
  const manual14 = voxels.filter(({ material }) => /^pack[14]:/.test(material))
    .map(({ x, y, z, material, orientation = 0, physicalVariant }) => {
      const shape = resolveManualFivePackAsset(material, { orientation, variant: physicalVariant });
      return { at: [x, y, z], asset: material, numericId: shape.numericId, sourcePack: shape.sourcePack,
        orientation: shape.orientation, variant: shape.variant, shape };
    });
  assert.equal(manual14.length, manual14Cells);
  assert.ok(manual14Cells <= MANUAL14_MAX_CELLS);
  const roof = voxels.filter(({ material }) => material.startsWith('pack3:'))
    .map(({ x, y, z, material, orientation = 0 }) => ({ at: [x, y, z], asset: material, orientation: roofOrientations[orientation] }));
  const measured = measureNorthRoofBudget(roof);
  assert.deepEqual([measured.poseCount, measured.viable.length], [budget.roofPoses, budget.roofPasses]);
  const localHeights = [...new Set(manual14.map(({ at }) => at[1]))];
  const alignments = new Map(), passing = [];
  const canopy = manual14.filter(row => row.asset === 'pack4:062');
  const canopyVertices = new Map(canopy.map(row => [row.orientation,
    meshManual14Chunk({ entries: () => [{ ...row, at: [0, 0, 0] }] }, 0, 0).vertices]));
  let canopyLowerBound = Infinity;
  for (const { x, y, z, peak } of measured.viable) {
    const key = [x, z, ...localHeights.map(height => runtimeSectionForY(y + height))].join(',');
    if (!alignments.has(key)) {
      const positioned = manual14.map(row => ({ ...row, at: [row.at[0] + x, row.at[1] + y, row.at[2] + z] }));
      try {
        alignments.set(key, validateManual14ChunkBudgets(positioned, { allowCompactPack1: true }));
      } catch (error) {
        if (!(error instanceof Manual14ChunkBudgetExceeded)) throw error;
        alignments.set(key, null);
      }
    }
    const result = alignments.get(key);
    if (result) passing.push({ phase: [x, y, z], pack3Vertices: peak, ...result });
    if (canopy.length) {
      const buckets = new Map();
      for (const { at: [dx, dy, dz], orientation } of canopy) {
        const section = manual14ChunkKey([x + dx, y + dy, z + dz]);
        buckets.set(section, (buckets.get(section) ?? 0) + canopyVertices.get(orientation));
      }
      canopyLowerBound = Math.min(canopyLowerBound, Math.max(...buckets.values()));
    }
  }
  const best = passing.toSorted((a, b) =>
    Math.max(a.pack3Vertices, a.busiestVertices) - Math.max(b.pack3Vertices, b.busiestVertices))[0] ?? null;
  results.push({ canonicalId, sourceVersion, manual14Cells, totalNorthPhases: measured.poseCount,
    roofQualified: measured.viable.length, pastManual14Qualified: budget.manual14Passed,
    currentManual14Qualified: passing.length, distinctAlignments: alignments.size, best,
    canopyLowerBound: canopy.length ? canopyLowerBound : null });
}
assert.equal(results.length, 3);
await writeFile(output, JSON.stringify({ builderHead, builderTree, geometryOnly: true, fixtureSources, results }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(results.map(({ canonicalId, roofQualified, currentManual14Qualified, best, canopyLowerBound }) =>
  ({ canonicalId, roofQualified, currentManual14Qualified, best, canopyLowerBound }))));
