import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { MANUAL14_MAX_CELLS, MANUAL14_EXPANDED_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { Pack3ChunkBudgetExceeded, PACK3_RUNTIME_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { Manual14ChunkBudgetExceeded } from '../../src/builder-assets/manual14-mesh.mjs';
import { biome130Block } from '../../src/biome130-registry.mjs';
import { resolveHearthCell, validateHearthManual14Budget, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { originalModuleStaticPlacements } from '../../src/civilization/settlement-materializer.mjs';
import { resolvePack5BuilderAsset } from '../../src/pack5-integration/catalog.mjs';
import { createPack5ConstructionLayer, PACK5_BUILDER_MAX_INSTANCES } from '../../src/pack5-integration/construction-layer.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const [builder, output, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Pass PINNED_BUILDER FRESH_WATCHTOWER_REPORT.json');
const started = performance.now();
const dir = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
async function frozen(name, sha256) {
  const bytes = await readFile(new URL(name + '.json.gz', dir));
  assert.equal(hash(bytes), sha256);
  return JSON.parse(gunzipSync(bytes));
}
const queueSha256 = 'e6cc8d21c1a3632bfa97fe89cd7fd5e733542f439caddae5b5c619fb61bc5791';
const architectureSha256 = '465195d7e941df2568b04f7abc9cec391cdfc3ce2a31ca68eb1e383971da909d';
const [queue, architecture, pinned] = await Promise.all([
  frozen('manual14-affected-frozen-queue', queueSha256),
  frozen('original-building-architecture-3030-v1200-native', architectureSha256),
  openPinnedBuilderSources(builder),
]);
const { builderHead, builderTree, inherited, sources } = pinned;
assert.deepEqual([builderHead, builderTree, queue.reconciliation.architectureSha256],
  [architecture.builderHead, architecture.builderTree, architectureSha256]);
const architectureRows = new Map(architecture.rows.map(row => [row.canonicalId, row]));
const cohort = queue.authoredExcess.filter(row => row.category === 'watchtower').map(row => {
  const physical = architectureRows.get(row.canonicalId);
  assert.equal(row.sourceVersion, physical.sourceVersion);
  const counts = Object.fromEntries(physical.owners);
  const manual14 = (counts.pack1 ?? 0) + (counts.pack4 ?? 0), pack3 = counts.pack3 ?? 0, pack5 = counts.pack5 ?? 0;
  assert.equal(manual14, row.constructionBound.minimumCells);
  return { canonicalId: row.canonicalId, version: row.sourceVersion, eligibleClasses: row.eligibleClasses, dimensions: physical.dimensions,
    manual14, pack3, pack5, legacyOverage: manual14 - MANUAL14_MAX_CELLS, expansionFits: manual14 <= MANUAL14_EXPANDED_MAX_CELLS,
    pack3Fits: pack3 <= PACK3_RUNTIME_LIMIT, pack5Fits: pack5 <= PACK5_BUILDER_MAX_INSTANCES };
});

const shortlisted = ['r3:watchtower:temperate:small:3', 'r3:watchtower:temperate:medium:2', 'r3:watchtower:temperate:small:5',
  'r3:watchtower:temperate:small:4', 'r3:watchtower:temperate:large:2', 'r3:watchtower:mountain:small:2'];
const matrix = [0, 4, 8, 12], heights = [8, 10, 12, 14, 16, 18];
const exactResults = [];
for (const canonicalId of shortlisted) {
  const frozenRow = cohort.find(row => row.canonicalId === canonicalId);
  const source = sources.get(canonicalId);
  assert.equal(source.version, frozenRow.version);
  const { blueprint } = await readPinnedBlueprint(inherited, source);
  const all = blueprint.modules.flatMap(({ cells, id }) => cells.map(row => ({ row, module: id })));
  let receivingRefusal;
  try { originalModuleStaticPlacements(blueprint, source.version); }
  catch (error) { receivingRefusal = error.message; }

  // Make only the section measurements on these two owners. The complete-source
  // receiving check above and exact Pack 5 attachment check below remain separate.
  const shapeOnly = { ...blueprint, modules: blueprint.modules.map(module => ({
    ...module, cells: module.cells.filter(row => /^pack[134]:/.test(row[3])),
  })) };
  const shapes = originalModuleStaticPlacements(shapeOnly, source.version);
  const manual = shapes.filter(row => /^pack[14]:/.test(row.asset)), roof = shapes.filter(row => row.asset.startsWith('pack3:'));
  assert.deepEqual([manual.length, roof.length], [frozenRow.manual14, frozenRow.pack3]);
  const manualFits = [], roofFits = [], bothFit = [];
  for (const y of heights) for (const x of matrix) for (const z of matrix) {
    const plan = { origin: [x, y, z], turns: 0 };
    const at = ([dx, dy, dz]) => [x + dx, y + dy, z + dz];
    let manualOk = false, roofOk = false;
    try { validateHearthManual14Budget(manual, plan, at, true); manualOk = true; }
    catch (error) { if (!(error instanceof Manual14ChunkBudgetExceeded)) throw error; }
    try { validateHearthRoofBudget({ staticPlacements: roof }, plan, at); roofOk = true; }
    catch (error) { if (!(error instanceof Pack3ChunkBudgetExceeded)) throw error; }
    if (manualOk) manualFits.push(plan.origin);
    if (roofOk) roofFits.push(plan.origin);
    if (manualOk && roofOk) bothFit.push(plan.origin);
  }
  const sourceCells = new Map();
  for (const { row: [x, y, z, material, authored] } of all) {
    const key = [x, y, z].join(',');
    assert.ok(!sourceCells.has(key), 'Original source contains duplicate cell ' + key);
    if (material.startsWith('biome130:')) assert.ok(biome130Block(material));
    sourceCells.set(key, { material, authored });
  }
  const read = (...cell) => sourceCells.get(cell.join(','));
  const resolved = source => resolveHearthCell({ asset: source.material, orientation: source.authored?.orientation,
    variant: source.authored?.variant });
  const projected = {
    seed: 179, edits: new Map(),
    get(...cell) {
      const row = read(...cell);
      if (row?.material === 'builtin:stone') return BLOCK.STONE;
      if (row?.material === 'builtin:wood') return BLOCK.WOOD;
      if (row?.material.startsWith('pack2:')) return resolved(row).numericId;
      if (row?.material.startsWith('biome130:')) return biome130Block(row.material).blockId;
      return BLOCK.AIR;
    },
    getPack2State(...cell) {
      const row = read(...cell);
      if (row?.material.startsWith('pack2:')) {
        const shape = resolved(row);
        return { id: shape.numericId, rotation: shape.orientation };
      }
      return null;
    },
    manual14Layer: { get(cell) {
      const row = read(...cell);
      if (!row || !/^pack[14]:/.test(row.material)) return null;
      const shape = resolved(row);
      return { sourcePack: shape.sourcePack, shape };
    } },
    pack3Runtime: { get(cell) { return read(...cell)?.material.startsWith('pack3:') ? read(...cell) : null; } },
  };
  const layer = createPack5ConstructionLayer(projected, { upperRebuild() {} });
  const pack5 = all.filter(({ row }) => row[3].startsWith('pack5:')).map(({ row: [x, y, z, material, authored], module }) => {
    let authoredRefusal, shape;
    try { shape = resolved({ material, authored }); }
    catch (error) {
      if (error.message !== 'Pack 5 requires an explicit authored variant') throw error;
      authoredRefusal = error.message;
    }
    const orientation = shape?.orientation ?? 0;
    assert.equal(orientation, 0, 'This cohort uses its original default orientation');
    const { descriptor, variant } = resolvePack5BuilderAsset(material, shape?.variant ?? null);
    const at = [x, y, z], required = descriptor.attachment === 'wall' ? [x, y, z - 1] : null;
    const attempt = layer.place(material, at, orientation, variant);
    return { at, module, material, authoredVariant: authored?.variant ?? null, authoredRefusal, diagnosticVariant: variant,
      attachment: descriptor.attachment, required, originalBacking: required && read(...required)?.material || null, attempt };
  });
  assert.equal(pack5.length, frozenRow.pack5);
  const diagnosticPack5AttachmentFits = pack5.every(row => row.attempt.ok);
  exactResults.push({ ...frozenRow, blob: source.sourceBlob, sourcePath: source.sourcePath, receivingRefusal,
    manualFits, roofFits, bothFit, diagnosticPack5AttachmentFits, pack5,
    originalUnimplementedFeatures: blueprint.features.filter(feature => feature.unresolvedDependency) });
}

const exact = { queueSha256, architectureSha256, builderHead, builderTree, heights, matrix,
  inheritedApprovedControl: 'r3:watchtower:temperate:large:1 was not re-executed', cohort, exactResults,
  scope: 'Exact source projection and existing physical section and attachment owners. No terrain, save, installed, or production admission.' };
await writeFile(output, JSON.stringify(exact, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ cohort: cohort.length, countFit: cohort.filter(row => row.expansionFits).length,
  checked: exactResults.map(({ canonicalId, receivingRefusal, manualFits, roofFits, bothFit, diagnosticPack5AttachmentFits }) =>
    ({ canonicalId, receivingRefusal, manualFits: manualFits.length, roofFits: roofFits.length, bothFit: bothFit.length,
      diagnosticPack5AttachmentFits })),
  elapsedMs: Math.round(performance.now() - started) }));
