import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { Manual14ChunkBudgetExceeded, manual14ChunkKey } from '../../src/builder-assets/manual14-mesh.mjs';
import { validateHearthManual14Budget } from '../../src/civilization/hearth-materializer.mjs';
import { originalModuleStaticPlacements } from '../../src/civilization/settlement-materializer.mjs';
import { physicalCellY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const [builder, output, rawHeight, ...ids] = process.argv.slice(2);
const height = Number(rawHeight);
assert.ok(builder && output && physicalCellY(height) && ids.length >= 1 && ids.length <= 8 &&
  new Set(ids).size === ids.length, 'Pass the pinned Builder checkout, a new report, a physical height, and up to eight distinct R3 sources');

const started = performance.now();
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const offsets = [0, 4, 8, 12];
const plan = { turns: 0 };
const versions = [];
for (const canonicalId of ids) {
  const source = sources.get(canonicalId);
  assert.ok(source && /^r3[ab]?:/.test(canonicalId), 'Missing original module source ' + canonicalId);
  const { blueprint } = await readPinnedBlueprint(inherited, source);
  const authoredCells = blueprint.modules.flatMap(({ cells }) => cells);
  const cells = originalModuleStaticPlacements({ ...blueprint, modules: blueprint.modules.map(module => ({
    ...module, cells: module.cells.filter(([, , , asset]) => /^pack[14]:/.test(asset)),
  })) }, source.version);
  assert.ok(cells.every(({ asset }) => /^pack[14]:/.test(asset)), 'Original Manual 1/4 projection added another owner');
  const otherAssets = [...new Set(authoredCells.map(([, , , asset]) => asset).filter(asset => !/^pack[14]:/.test(asset)))].sort();
  assert.ok(cells.length > MANUAL14_MAX_CELLS && cells.every(({ at }) => physicalCellY(at[1] + height)),
    'This audit requires an exact oversized original with placements inside the measured physical height');
  assert.equal(new Set(cells.map(({ at }) => at.join(','))).size, cells.length, 'Duplicate original Manual 1/4 cell');
  const phases = [];
  for (const x of offsets) for (const z of offsets) {
    const at = ([dx, dy, dz]) => [x + dx, height + dy, z + dz];
    const sections = new Map();
    for (const cell of cells) {
      const key = manual14ChunkKey(at(cell.at));
      if (!sections.has(key)) sections.set(key, []);
      sections.get(key).push(cell);
    }
    const measured = [];
    for (const [section, rows] of sections) {
      try {
        const budget = validateHearthManual14Budget(rows, plan, at, true);
        assert.equal(budget.chunkSections, 1);
        measured.push({ section, cells: rows.length, vertices: budget.busiestVertices });
      } catch (error) {
        if (!(error instanceof Manual14ChunkBudgetExceeded)) throw error;
        assert.equal(error.sectionKey, section);
        measured.push({ section, cells: rows.length, refusal: error.message });
      }
    }
    phases.push({ origin: [x, height, z], passes: measured.every(section => !section.refusal), sections: measured });
  }
  versions.push({ canonicalId, sourceVersion: source.version, originalPlacements: authoredCells.length, otherAssets,
    manual14Cells: cells.length, persistentOverage: cells.length - MANUAL14_MAX_CELLS,
    phasesPassing: phases.filter(phase => phase.passes).length, phases });
}
const report = {
  scope: 'Exact frozen original Manual 1/4 owner geometry at sampled north alignments, with existing compact Pack 1 enabled',
  exclusions: ['terrain, neighboring constructions and other packs', 'combined GPU and staging admission',
    'world mount, save, runtime placement, installed, and production qualification'],
  builderHead, builderTree, worldCellLimit: MANUAL14_MAX_CELLS, height, offsets, versions,
  elapsedMs: Math.round(performance.now() - started),
};
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
for (const row of versions) console.log(row.canonicalId, row.manual14Cells, row.phasesPassing, '/', row.phases.length);
