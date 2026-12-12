import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { MANUAL14_VERTICES_PER_CHUNK, validateManual14ChunkBudgets } from '../../src/builder-assets/manual14-mesh.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { meshPack3PhysicalAsset, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, biome = 'desert', y = '10', ...extra] = process.argv.slice(2);
const baseY = Number(y);
const largeOnly = extra[0] === '--large';
assert.ok(builder && /^[a-z-]+$/.test(biome) && y.trim() === String(baseY) &&
  Number.isSafeInteger(baseY) && runtimeSectionForY(baseY) !== null && extra.length === Number(largeOnly),
  'Pass the pinned Builder checkout, optional biome and optional footing height. Add --large for city-size original craft sources.');
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const categories = ['armorer', 'blacksmith', 'carpenter', 'lumberyard', 'mill', 'mining-workshop', 'stonemason'];
const entries = categories.flatMap(category => inherited.query({ biome, category }).filter(({ size }) => largeOnly ? size === 'large' : size !== 'large'));
assert.ok(entries.length);
const checked = [];
for (const { canonicalId, sourceVersion } of entries) {
  const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
  assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), sourceVersion);
  assert.ok(Array.isArray(blueprint.modules), canonicalId + ' lacks original workshop modules');
  const cells = blueprint.modules.flatMap(({ cells }) => cells);
  const originalManual = cells.filter(([, , , asset]) => /^pack[14]:/.test(asset));
  const unresolved = cells.filter(([, , , asset, authored]) => asset.startsWith('pack5:') && !authored?.variant);
  const summary = { canonicalId, sourceVersion, authoredManualCells: originalManual.length,
    originalPack5CellsWithoutVariant: unresolved.length };
  if (cells.some(([, y]) => runtimeSectionForY(baseY + y) === null)) {
    checked.push({ ...summary, state: 'native-vertical-bounds' });
    continue;
  }
  if (unresolved.length || originalManual.length > MANUAL14_MAX_CELLS) {
    checked.push({ ...summary, state: unresolved.length ? 'original-variant-missing' : 'manual14-cell-budget' });
    continue;
  }

  const roofs = cells.filter(([, , , asset]) => asset.startsWith('pack3:')).map(([x, y, z, asset, authored]) =>
    ({ x, z, section: runtimeSectionForY(baseY + y), vertices: meshPack3PhysicalAsset(asset, authored?.orientation ?? 'north').vertexCount }));
  const manual = originalManual.map(([x, y, z, asset, authored]) => {
    const shape = resolveManualFivePackAsset(asset, { orientation: authored?.orientation ?? 'north', variant: authored?.variant });
    return { at: [x, baseY + y, z], asset, numericId: shape.numericId, sourcePack: shape.sourcePack,
      orientation: shape.orientation, variant: shape.variant, shape };
  });
  let roofPhases = 0;
  const bothPhases = [];
  for (let z = 0; z < CHUNK_SIZE; z++) for (let x = 0; x < CHUNK_SIZE; x++) {
    const sections = new Map();
    for (const roof of roofs) {
      const key = [Math.floor((x + roof.x) / CHUNK_SIZE), Math.floor((z + roof.z) / CHUNK_SIZE), roof.section].join(',');
      sections.set(key, (sections.get(key) ?? 0) + roof.vertices);
    }
    const pack3Peak = Math.max(0, ...sections.values());
    if (pack3Peak > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT) continue;
    roofPhases++;
    const positioned = manual.map(({ at: [dx, y, dz], ...cell }) => ({ ...cell, at: [x + dx, y, z + dz] }));
    try {
      const { busiestVertices: manual14Peak } = validateManual14ChunkBudgets(positioned);
      bothPhases.push({ phase: [x, z], pack3Peak, manual14Peak });
    } catch (error) {
      if (!error.message.startsWith('Manual 1/4 pre-save GPU chunk vertex budget exceeded')) throw error;
    }
  }
  checked.push({ ...summary, state: bothPhases.length ? 'owner-budgets-pass' : roofPhases ? 'manual14-chunk-budget' : 'pack3-chunk-budget',
    roofCells: roofs.length, pack3Phases: roofPhases, phasesPassingBothOwners: bothPhases.length,
    sample: bothPhases.toSorted((a, b) => Math.max(a.manual14Peak, a.pack3Peak) - Math.max(b.manual14Peak, b.pack3Peak)).slice(0, 3) });
}
console.log(JSON.stringify({ builderHead, biome, baseY, ...(largeOnly ? { sizeFilter: 'large' } : {}), horizontalChunkPhases: CHUNK_SIZE ** 2,
  pack3VerticesPerChunkSection: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, manual14VerticesPerChunkSection: MANUAL14_VERTICES_PER_CHUNK,
  manual14TotalCells: MANUAL14_MAX_CELLS, checked, productionAdmitted: false }, null, 2));
