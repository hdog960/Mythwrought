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

const [builder, archive, proofPath, ...flags] = process.argv.slice(2);
const manualFlag = flags.find(flag => /^--manual-foothold=-?\d+$/.test(flag));
const tradeFlag = flags.includes('--family=r2');
const manualY = manualFlag && /^--manual-foothold=-?\d+$/.test(manualFlag) ? Number(manualFlag.split('=')[1]) : null;
assert.ok(builder && archive && proofPath && flags.length === new Set(flags).size &&
  flags.every(flag => flag === manualFlag || flag === '--family=r2') && (!manualFlag || Number.isSafeInteger(manualY)),
  'Pass the pinned Builder checkout, geometry archive and exact outstanding fixture material report. Add --manual-foothold=HEIGHT to check Manual 1/4 chunks or --family=r2 to check trade buildings.');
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
const family = tradeFlag ? 'r2:' : 'r1:';
for (const { canonicalId, sourceVersion } of proof.screen.screened.filter(row => row.canonicalId.startsWith(family))) {
  const entry = inherited.get(canonicalId);
  assert.equal(entry?.sourceVersion, sourceVersion);
  assert.equal(entry.settlements.length, 0);
  const encoded = await readFile(resolve(archive, sourceVersion + '.json'));
  assert.equal(sha(encoded), sourceVersion);
  const original = JSON.parse(encoded);
  assert.equal(original.id, canonicalId);
  const footprint = tradeFlag
    ? { width: original.extents.x, height: original.extents.y, depth: original.extents.z }
    : original.footprint;
  const { width, height, depth } = footprint;
  assert.deepEqual([width, height, depth], entry.dimensions);
  let placements = original.placements, tradeOwners;
  if (tradeFlag) {
    const native = new Map(original.nativeMaterialOverrides.map(({ at, asset }) => [at.join(','), asset]));
    tradeOwners = { native: 0, pack2: 0, pack4: 0, pack5: 0 };
    placements = [];
    for (const { x, y, z, material, orientation = 0, physicalVariant: variant } of original.voxels) {
      const at = [x, y, z];
      const override = native.get(at.join(','));
      if (override) {
        assert.ok(override === 'live:stone' || override === 'live:wood', canonicalId);
        tradeOwners.native++;
        continue;
      }
      const shape = resolveManualFivePackAsset(material, { orientation: material === 'pack2:013' ? 0 : orientation, variant });
      assert.ok([2, 4, 5].includes(shape.sourcePack), canonicalId);
      tradeOwners['pack' + shape.sourcePack]++;
      if (shape.sourcePack === 4) placements.push({ at, asset: material, orientation: shape.orientation, variant: shape.variant });
    }
    assert.equal(tradeOwners.native, native.size, canonicalId);
  }
  const { viable, ...budget } = measureNorthRoofBudget(placements);
  checked.push({ canonicalId, sourceVersion, biome: entry.biome, category: entry.category, footprint, ...budget,
    eligiblePhases: viable.length, ...(budget.roofCells ? { eligibleFootingHeights: [...new Set(viable.map(({ y }) => y))] } : {}),
    ...(tradeOwners ? { tradeOwners } : {}),
    ...(manualY === null ? {} : { manual14: screenManual14(placements, manualY) }) });
}
console.log(JSON.stringify({ builderHead, builderTree, receivingHead: proof.receivingHead,
  materialProofSha256: sha(proofBytes), facing: 'north', checked,
  ...(tradeFlag ? { family: 'r2' } : {}),
  ...(manualY === null ? {} : { manual14VerticesPerChunk: MANUAL14_VERTICES_PER_CHUNK, manual14MaxCells: MANUAL14_MAX_CELLS }),
  sourcesWithoutPack3: checked.filter(row => row.roofCells === 0).length,
  pack3SourcesWithViablePhases: checked.filter(row => row.roofCells > 0 && row.eligiblePhases > 0).length,
  productionAdmitted: false }, null, 2));
