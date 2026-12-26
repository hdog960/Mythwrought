import { readPreparedGeneralStore } from '../../src/civilization/original-general-store.mjs';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { Manual14ChunkBudgetExceeded } from '../../src/builder-assets/manual14-mesh.mjs';
import { validateHearthManual14Budget } from '../../src/civilization/hearth-materializer.mjs';
import { tradeNativeMaterialOverrides, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { physicalCellY, runtimeSectionForY } from '../../src/world-height.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

export function originalTradeManual14Cells(blueprint, sourceVersion) {
  const crate = sourceVersion && readPreparedGeneralStore(blueprint, sourceVersion)?.numericCrate;
  const overrides = tradeNativeMaterialOverrides(blueprint);
  return blueprint.voxels.flatMap(({ x, y, z, material, orientation, physicalVariant }) => {
    const at = [x, y, z];
    if (crate && material === crate.asset && at.join() === crate.at.join()) {
      return [{ at, asset: material, numericId: crate.numericId, orientation }];
    }
    return /^pack[14]:/.test(material) && !overrides.get(at.join(','))
      ? [{ at, asset: material, orientation, variant: physicalVariant }] : [];
  });
}

export function originalMaterialBudgetAlignment({ origin: [x, y, z], turns }, heights, hasManual14) {
  const alignment = [turns, x - CHUNK_SIZE * Math.floor(x / CHUNK_SIZE), z - CHUNK_SIZE * Math.floor(z / CHUNK_SIZE)];
  // Manual 1/4 pairs congruent contacts from even world cells within each section.
  if (hasManual14) alignment.push(Math.abs(y % 2));
  alignment.push(...heights.map(height => runtimeSectionForY(y + height)));
  return alignment.join(',');
}

if (import.meta.main) {
  const [builder, output, id, directory, ...selection] = process.argv.slice(2);
  const bands = selection.map(value => value.match(/^(\d+):(all|sample)$/)?.slice(1))
    .map(band => band && { height: Number(band[0]), coverage: band[1] });
  assert.ok(builder && output && id?.startsWith('r2:') && directory && bands.length && bands.length <= 4 &&
    bands.every(band => band && physicalCellY(band.height)) &&
    new Set(bands.map(({ height }) => height)).size === bands.length);
  const start = performance.now();
  const pinned = await openPinnedBuilderSources(builder);
  const source = pinned.sources.get(id);
  assert.ok(source, 'The requested original R2 source is unavailable');
  const { blueprint, archiveRead } = await readOriginalGeometryTransfer(pinned.inherited, source, directory);
  const cells = originalTradeManual14Cells(blueprint);
  assert.ok(cells.length);
  const phases = bands.map(({ height, coverage }) => {
    const offsets = coverage === 'all' ? Array.from({ length: CHUNK_SIZE }, (_, index) => index) : [0, 4, 8, 12];
    const began = performance.now(), passes = [], refused = [];
    for (const x of offsets) for (const z of offsets) {
      const plan = { origin: [x, height, z], turns: 0 };
      try {
        const budget = validateHearthManual14Budget(cells, plan, tradePlacementTransform(blueprint, plan), true);
        passes.push({ phase: [x, z], busiestVertices: budget.busiestVertices });
      } catch (error) {
        if (!(error instanceof Manual14ChunkBudgetExceeded)) throw error;
        refused.push({ phase: [x, z], section: error.sectionKey, reason: error.message });
      }
    }
    return { height, coverage, offsets, passes, refused, milliseconds: Math.round(performance.now() - began) };
  });
  const result = { scope: 'Exact original north-facing Manual 1/4 section phases without natural terrain',
    canonicalId: id, sourceVersion: source.version, builderHead: pinned.builderHead, originalCells: cells.length,
    archiveRead, phases, milliseconds: Math.round(performance.now() - start) };
  await writeFile(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(phases.map(({ height, coverage, passes, refused, milliseconds }) =>
    ({ height, coverage, passed: passes.length, refused: refused.length, milliseconds }))));
}
