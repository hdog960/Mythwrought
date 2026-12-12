import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { MANUAL14_VERTICES_PER_CHUNK, validateManual14ChunkBudgets } from '../../src/builder-assets/manual14-mesh.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { measureNorthRoofBudget } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, archive, proofPath, manualFlag, ...extra] = process.argv.slice(2);
const manualY = manualFlag && /^--manual-foothold=-?\d+$/.test(manualFlag) ? Number(manualFlag.split('=')[1]) : null;
assert.ok(builder && archive && proofPath && !extra.length && (!manualFlag || Number.isSafeInteger(manualY)),
  'Pass the pinned Builder checkout, geometry archive and exact outstanding fixture material report. Add --manual-foothold=HEIGHT to check Manual 1/4 chunks.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ inherited, builderHead, builderTree }, proofBytes] = await Promise.all([
  openPinnedBuilderSources(builder), readFile(proofPath),
]);
const proof = JSON.parse(proofBytes);
assert.equal(proof.builderHead, builderHead);
assert.equal(proof.builderTree, builderTree);
assert.equal(proof.screen.sources, proof.screen.screened.length);

function screenManual14(placements, footholdY) {
  const rows = placements.filter(({ asset }) => /^pack[14]:/.test(asset)).map(cell => {
    const shape = resolveManualFivePackAsset(cell.asset, { numericId: cell.numericId, variant: cell.variant,
      orientation: cell.orientation === 'none' ? 'north' : cell.orientation });
    return { at: cell.at, asset: cell.asset, numericId: shape.numericId, variant: shape.variant,
      orientation: shape.orientation, sourcePack: shape.sourcePack, shape };
  });
  if (rows.length > MANUAL14_MAX_CELLS) return { footholdY, instances: rows.length, state: 'cell-budget', eligiblePhases: 0 };
  let eligiblePhases = 0, minimum;
  const refusals = {};
  for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
    try {
      const { busiestVertices } = validateManual14ChunkBudgets(rows.map(({ at: [dx, dy, dz], ...row }) =>
        ({ ...row, at: [x + dx, footholdY + dy, z + dz] })));
      eligiblePhases++;
      if (!minimum || busiestVertices < minimum.vertices) minimum = { x, z, vertices: busiestVertices };
    } catch (error) {
      const reason = error.message.startsWith('Manual 1/4 pre-save GPU chunk vertex budget exceeded:') ? 'chunk-budget' :
        error.message === 'Manual1/4 object is outside playable vertical sections' ? 'vertical-bounds' : null;
      if (!reason) throw error;
      refusals[reason] = (refusals[reason] ?? 0) + 1;
    }
  }
  return { footholdY, instances: rows.length, eligiblePhases, minimum: minimum ?? null, refusals };
}

const checked = [];
for (const { canonicalId, sourceVersion } of proof.screen.screened.filter(row => row.canonicalId.startsWith('r1:'))) {
  const entry = inherited.get(canonicalId);
  assert.equal(entry?.sourceVersion, sourceVersion);
  assert.equal(entry.settlements.length, 0);
  const encoded = await readFile(resolve(archive, sourceVersion + '.json'));
  assert.equal(sha(encoded), sourceVersion);
  const original = JSON.parse(encoded);
  assert.equal(original.id, canonicalId);
  const { width, height, depth } = original.footprint;
  assert.deepEqual([width, height, depth], entry.dimensions);
  const { viable, ...budget } = measureNorthRoofBudget(original.placements);
  checked.push({ canonicalId, sourceVersion, biome: entry.biome, category: entry.category, footprint: original.footprint, ...budget,
    eligiblePhases: viable.length, ...(budget.roofCells ? { eligibleFootingHeights: [...new Set(viable.map(({ y }) => y))] } : {}),
    ...(manualY === null ? {} : { manual14: screenManual14(original.placements, manualY) }) });
}
console.log(JSON.stringify({ builderHead, builderTree, receivingHead: proof.receivingHead,
  materialProofSha256: sha(proofBytes), facing: 'north', checked,
  ...(manualY === null ? {} : { manual14VerticesPerChunk: MANUAL14_VERTICES_PER_CHUNK, manual14MaxCells: MANUAL14_MAX_CELLS }),
  sourcesWithoutPack3: checked.filter(row => row.roofCells === 0).length,
  pack3SourcesWithViablePhases: checked.filter(row => row.roofCells > 0 && row.eligiblePhases > 0).length,
  productionAdmitted: false }, null, 2));
