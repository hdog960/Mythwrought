import { createPack3RuntimeStage } from '../../src/builder-assets/pack3-runtime.mjs';
import { supportsStockPack3RoofInstancing } from '../../src/builder-assets/pack3-live.mjs';
import { resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { pack2IsFluid, pack2IsHinged, pack2WorldVertices } from '../../src/pack2-integration.mjs';
import { BLOCK, CHUNK_SIZE } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { UPPER_STAGE_BYTES } from '../../src/world-height-budget.mjs';

// Rejection only. A clear projection says nothing about natural mesh, land,
// ownership, upper sections or the final mounted upload. No retained worlds.
export function freshModuleRoofScreen(world, cells, { exactMixedSource = false } = {}) {
  if (!supportsStockPack3RoofInstancing(world) || world.pack3Runtime?.size() ||
      world.manual14Layer?.size() || !cells.some(c => c.asset.startsWith('pack3:'))) return;
  const sizes = new Map(), surface = [];
  for (const cell of cells) {
    const { at, asset } = cell;
    if (/^pack[14]:/.test(asset)) surface.push({ at, manual: true, manualShape: { ...resolveHearthCell(cell), asset } });
    if (asset.startsWith('pack3:')) surface.push({ at, asset, orientation: resolveHearthCell(cell).orientation });
    if (!asset.startsWith('pack2:')) continue;
    const { numericId, orientation } = resolveHearthCell(cell);
    if (pack2IsFluid(numericId) || pack2IsHinged(numericId)) continue;
    const rotation = asset === 'pack2:013' || asset === 'pack2:022' ? 0 : orientation;
    const key = [numericId, rotation].join();
    // voxel.meshChunk emits the complete opaque physical mesh per such cell.
    if (!sizes.has(key)) sizes.set(key, pack2WorldVertices(numericId, { rotation }, at).byteLength);
    surface.push({ at, bytes: sizes.get(key) });
  }
  return ({ origin: [x, y, z], turns }) => {
    if (turns !== 0) return;
    const owners = new Map();
    for (const { at: [i, j, k], manual, manualShape, asset, orientation, bytes } of surface) {
      if (runtimeSectionForY(y + j) !== 0) continue;
      const cx = Math.floor((x + i) / CHUNK_SIZE), cz = Math.floor((z + k) / CHUNK_SIZE);
      const key = [cx, cz].join();
      if (!owners.has(key)) owners.set(key, { cx, cz, roofs: [], physicalBytes: 0 });
      const owner = owners.get(key);
      if (manual) (owner.manual ??= []).push({ ...manualShape, at: [x+i,y+j,z+k] });
      else if (asset) owner.roofs.push({ at: [x + i, y + j, z + k], asset, orientation });
      else owner.physicalBytes += bytes;
    }
    for (const [sectionKey, { cx, cz, roofs, manual, physicalBytes }] of owners) {
      if ((!exactMixedSource && manual) || !roofs.length || physicalBytes <= UPPER_STAGE_BYTES) continue;
      // Source-only Builder preview for this bucket, never the candidate world.
      // A dense ordinary range without an instance plan is a different path.
      const preview = createPack3RuntimeStage({ seed: world.seed, edits: new Map(), get: () => BLOCK.AIR },
        { allowIndexed: true, allowRoofInstancing: true });
      preview.placeMany(roofs);
      if (!preview.chunkNeedsIndex(cx, cz, 0) || (exactMixedSource && preview.hasOnlyAuthoredIndexedRoof(cx, cz, 0))) continue;
      // Mixed manual source is screened only after stock exact fitting geometry confirms no indexed-fittings widened CPU path. The raw Pack2 input already exceeds two MiB, so the stock in-place fold cannot apply. No acceptance or world authority follows from this projection.
      let fittingBytes = 0;
      if (manual) {
        if (manual.some(row => row.sourcePack !== 1)) continue; // Mixed Pack4 may trigger an indexed fitting path; never guess.
        try {
          const m = meshManual14Chunk({entries:()=>manual, allowCompactPack1:world.manual14Layer?.allowCompactPack1 === true}, cx, cz, 0);
          if (m.indexedOpaque) continue;
          fittingBytes = m.opaque.buffer.byteLength;
        } catch { continue; } // Unknown/other staging path: defer to existing mounted guard.
      }
      const stop = {};
      try {
        preview.compactChunkMesh(cx, cz, 0, { requireRoofInstanceStaging(bytes) {
          stop.roofBytes = bytes;
          throw stop; // Stop before allocating an already impossible strip.
        } });
      } catch (error) {
        if (error !== stop) throw error;
        return { sectionKey, physicalBytes, roofBytes: stop.roofBytes,
          minimumBytes: physicalBytes + stop.roofBytes + fittingBytes, cap: UPPER_STAGE_BYTES, ...(manual && {fittingBytes}) };
      }
    }
  };
}
