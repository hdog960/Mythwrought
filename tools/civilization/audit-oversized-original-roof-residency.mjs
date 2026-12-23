import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PHYSICAL_MIN_Y, PHYSICAL_MAX_Y, runtimeSectionForY } from '../../src/world-height.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { PACK3_RUNTIME_LIMIT, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, PACK3_RUNTIME_INDEX_INPUT_LIMIT,
  pack3AssetBudget, pack3CompactAssetBudget } from '../../src/builder-assets/pack3-runtime.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, ...ids] = process.argv.slice(2);
assert.ok(builder && ids.length > 0 && new Set(ids).size === ids.length,
  'Pass the pinned Builder checkout and distinct oversized original IDs with one Pack 3 symbol.');
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const byteLimit = PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * 9 * Float32Array.BYTES_PER_ELEMENT;

function minimumSectionRoofCells(roof) {
  const heights = [...new Set(roof.map(({ at }) => at[1]))].sort((a, b) => a - b);
  const minY = PHYSICAL_MIN_Y - heights[0], maxY = PHYSICAL_MAX_Y - heights.at(-1);
  const partitions = new Map();
  for (let y = minY; y <= maxY; y++) {
    const first = runtimeSectionForY(y + heights[0]);
    const levels = heights.map(height => runtimeSectionForY(y + height) - first);
    const key = levels.join(',');
    if (!partitions.has(key)) partitions.set(key, { y,
      byHeight: new Map(heights.map((height, index) => [height, levels[index]])), sections: levels.at(-1) + 1 });
  }
  const minX = Math.min(...roof.map(({ at }) => at[0])), maxX = Math.max(...roof.map(({ at }) => at[0]));
  const minZ = Math.min(...roof.map(({ at }) => at[2])), maxZ = Math.max(...roof.map(({ at }) => at[2]));
  const width = Math.floor((maxX - minX + CHUNK_SIZE - 1) / CHUNK_SIZE) + 1;
  const depth = Math.floor((maxZ - minZ + CHUNK_SIZE - 1) / CHUNK_SIZE) + 1;
  let cells = Infinity, alignment;
  for (const { y, byHeight, sections } of partitions.values()) {
    const counts = new Uint32Array(width * depth * sections);
    // Quarter-turns permute the same horizontal partitions of this square lattice.
    for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
      counts.fill(0);
      let peak = 0;
      for (const { at: [dx, dy, dz] } of roof) {
        const cx = Math.floor((x + dx - minX) / CHUNK_SIZE);
        const cz = Math.floor((z + dz - minZ) / CHUNK_SIZE);
        const index = (byHeight.get(dy) * depth + cz) * width + cx;
        peak = Math.max(peak, ++counts[index]);
      }
      if (peak < cells) {
        cells = peak;
        alignment = [x - minX, y, z - minZ];
      }
    }
  }
  return { cells, alignment, originY: [minY, maxY], verticalPartitions: partitions.size,
    horizontalAlignmentsPerPartition: CHUNK_SIZE ** 2 };
}

function intrinsicLowerBound(asset, count) {
  const costs = [];
  for (let yaw = 0; yaw < 4; yaw++) {
    costs.push(pack3AssetBudget(asset, yaw, true));
    // Grant every contact mask and both compression methods even when the pose cannot use them.
    for (let mask = 0; mask < 16; mask++) for (const literal of [false, true])
      costs.push(pack3CompactAssetBudget(asset, yaw, true, mask, literal));
  }
  const floor = key => Math.min(...costs.map(cost => cost[key]));
  const perCell = { raw: floor('raw'), vertices: floor('vertices'), bytes: floor('bytes') };
  return { perCell, section: { raw: count * perCell.raw, vertices: count * perCell.vertices, bytes: count * perCell.bytes } };
}

const results = [];
for (const id of ids) {
  const original = sources.get(id);
  assert.ok(original && inherited.get(id)?.sourceVersion === original.version, 'Original source is unavailable: ' + id);
  const blueprint = await inherited.inspectBlueprint(id, original.version);
  assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), original.version);
  const roof = blueprint.placements.filter(({ asset }) => asset.startsWith('pack3:'));
  assert.ok(roof.length > PACK3_RUNTIME_LIMIT, 'Original fits the whole-seed overlay gate: ' + id);
  const assets = new Set(roof.map(({ asset }) => asset));
  assert.equal(assets.size, 1, 'The homogeneous section proof requires one original Pack 3 symbol');
  const [asset] = assets;
  const densestSection = minimumSectionRoofCells(roof);
  const optimisticMinimum = intrinsicLowerBound(asset, densestSection.cells);
  results.push({ id, title: blueprint.title, version: original.version, sourceBlob: original.sourceBlob,
    asset, roofCells: roof.length, densestSection, optimisticMinimum,
    refusesCurrentSectionBudgets: optimisticMinimum.section.raw > PACK3_RUNTIME_INDEX_INPUT_LIMIT &&
      (optimisticMinimum.section.vertices > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT ||
        optimisticMinimum.section.bytes > byteLimit) });
}
console.log(JSON.stringify({ builderHead, builderTree, roofGeometryReads: ids.length,
  scope: 'Exact original cell cardinality and optimistic lower bound for the existing per-cell Pack 3 renderer',
  budgets: { persistedWholeSeedCells: PACK3_RUNTIME_LIMIT,
    rawPerSection: PACK3_RUNTIME_INDEX_INPUT_LIMIT, verticesPerSection: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
    bytesPerSection: byteLimit },
  sourceAndRuntime: {
    terrainOwner: 'Reviewed authored terrain indexes native scalar block runs. Its construction proof refuses Pack 3 shaped archives.',
    pack3Owner: 'The section indexes reference entries from one bounded, persisted shape overlay. The runtime owns exact collision, aiming and mesh.',
    conclusion: 'A storage-only change cannot qualify a source that also exceeds the inherited section limits.',
  },
  results
}, null, 2));
