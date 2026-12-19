import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { validateManual14ChunkBudgets } from '../../src/builder-assets/manual14-mesh.mjs';
import { createPack3RuntimeStage, meshPack3PhysicalAsset,
  PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { probeNaturalHearthEntrance } from './village-plot-replay.mjs';

// Search footholds along a surveyed compass corridor at the scale of the
// village center. Individual poses always come from the native terrain.
const districtOffsets = [[5, 0], [9, 0], [9, 4], [9, 8], [9, 12], [9, 16], [5, 8], [5, 16]];
const compass = { se: [1, 1], sw: [-1, 1], ne: [1, -1], nw: [-1, -1] };

// A disposable survey may use the full catalog contracts before a production
// offer exists. Keep the original native owners' exact authored mesh costs.
export function createNativeHearthSurvey(world, overlays, hearthsDoorCrossing, quadrant, { detourApproach = false, barnQuadrant } = {}) {
  const accepted = [];
  const acceptedPlots = [];
  const gpuRefusals = {}, gpuRefusalsByOwner = {}, entranceRefusals = {};
  const roofLayouts = new Map(), roofAlignmentRefusals = {};
  const manualLayouts = new Map(), manualAlignmentRefusals = {};
  const centers = new Map();
  const budgetWorld = { seed: world.seed, get: world.get.bind(world), edits: world.base.edits };

  function roofFits(canonicalId, { origin: [x, y, z], turns }) {
    const layoutId = canonicalId + ':' + turns;
    if (!roofLayouts.has(layoutId)) {
      const overlay = overlays.get(canonicalId);
      const facing = ['north', 'east', 'south', 'west'][turns];
      const { at } = housePositions(overlay, { origin: [0, 0, 0], turns, entrances: [{ facing }] });
      const roofs = overlay.staticPlacements.filter(cell => cell.asset.startsWith('pack3:')).map(cell => {
        const original = resolveManualFivePackAsset(cell.asset, { numericId: cell.numericId,
          orientation: cell.orientation === 'none' ? 'north' : cell.orientation });
        const orientation = (original.orientation + turns) % 4;
        return [at(cell.at), meshPack3PhysicalAsset(cell.asset, orientation).vertexCount];
      });
      roofLayouts.set(layoutId, { roofs, fits: new Map() });
    }
    const { roofs, fits } = roofLayouts.get(layoutId);
    // Whole-chunk translation preserves roof occupancy. The actual Y still
    // determines whether each original cell is in the surface or upper mesh.
    const ox = x - Math.floor(x / CHUNK_SIZE) * CHUNK_SIZE;
    const oz = z - Math.floor(z / CHUNK_SIZE) * CHUNK_SIZE;
    const alignment = [ox, y, oz].join(',');
    if (!fits.has(alignment)) {
      const buckets = new Map();
      for (const [[dx, dy, dz], vertices] of roofs) {
        const bucket = [Math.floor((ox + dx) / CHUNK_SIZE), Math.floor((oz + dz) / CHUNK_SIZE),
          runtimeSectionForY(y + dy)].join(',');
        buckets.set(bucket, (buckets.get(bucket) ?? 0) + vertices);
      }
      fits.set(alignment, [...buckets.values()].every(vertices => vertices <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT));
    }
    const ok = fits.get(alignment);
    if (!ok) roofAlignmentRefusals[canonicalId] = (roofAlignmentRefusals[canonicalId] ?? 0) + 1;
    return ok;
  }

  function acceptPlacement(candidate) {
    const { plan } = candidate;
    const overlay = overlays.get(plan.canonicalId);
    const proposed = physicalMeshFixtures(overlay, plan);
    const rows = [...accepted, ...proposed];
    try {
      const roofs = rows.filter(row => row.sourcePack === 3);
      if (roofs.length) createPack3RuntimeStage(budgetWorld).placeMany(roofs);
      validateManual14ChunkBudgets(rows.filter(row => row.sourcePack === 4));
    } catch (error) {
      if (!(error instanceof RangeError) || !(error.message === 'Pack 3 physical chunk GPU budget exceeded' ||
          error.message.startsWith('Manual 1/4 pre-save GPU chunk vertex budget exceeded:'))) throw error;
      gpuRefusals[plan.canonicalId] = (gpuRefusals[plan.canonicalId] ?? 0) + 1;
      const owner = error.message.startsWith('Pack 3') ? 'Pack 3' : 'Manual 1/4';
      gpuRefusalsByOwner[owner] = (gpuRefusalsByOwner[owner] ?? 0) + 1;
      return false;
    }
    if (!probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing)) {
      entranceRefusals[plan.canonicalId] = (entranceRefusals[plan.canonicalId] ?? 0) + 1;
      return false;
    }
    accepted.push(...proposed);
    acceptedPlots.push({ canonicalId: plan.canonicalId, origin: plan.origin, turns: plan.turns });
    return true;
  }

  function manual14Fits(canonicalId, { origin: [x, y, z], turns }) {
    const layoutId = canonicalId + ':' + turns;
    if (!manualLayouts.has(layoutId)) {
      const facing = ['north', 'east', 'south', 'west'][turns];
      const plan = { origin: [0, 0, 0], turns, entrances: [{ facing }] };
      const fixtures = physicalMeshFixtures(overlays.get(canonicalId), plan, true);
      manualLayouts.set(layoutId, { fixtures, fits: new Map() });
    }
    const { fixtures, fits } = manualLayouts.get(layoutId);
    if (!fixtures.length) return true;
    const ox = x - Math.floor(x / CHUNK_SIZE) * CHUNK_SIZE;
    const oz = z - Math.floor(z / CHUNK_SIZE) * CHUNK_SIZE;
    const alignment = [ox, y, oz].join(',');
    if (!fits.has(alignment)) {
      const rows = fixtures.map(row => ({ ...row, at: [ox + row.at[0], y + row.at[1], oz + row.at[2]] }));
      try {
        validateManual14ChunkBudgets(rows);
        fits.set(alignment, true);
      } catch (error) {
        if (!(error instanceof RangeError) || !error.message.startsWith('Manual 1/4 pre-save GPU chunk vertex budget exceeded:'))
          throw error;
        fits.set(alignment, false);
      }
    }
    const ok = fits.get(alignment);
    if (!ok) manualAlignmentRefusals[canonicalId] = (manualAlignmentRefusals[canonicalId] ?? 0) + 1;
    return ok;
  }

  return {
    roofFits, manual14Fits,
    plotOptions(entry, site) {
      const corridor = entry.category === 'farm-barn' ? barnQuadrant ?? quadrant : quadrant;
      if (!centers.has(corridor)) {
        const [x, y, z] = site.center, [east, south] = compass[corridor];
        centers.set(corridor, districtOffsets.map(([dx, dz]) => [x + east * dx * site.radius, y, z + south * dz * site.radius]));
      }
      return { centers: centers.get(corridor), radius: 2 * site.radius, stride: 1, supportApproach: true, detourApproach, acceptPlacement };
    },
    evidence() { return { quadrant, centers: centers.get(quadrant),
      ...(barnQuadrant ? { barnQuadrant, barnCenters: centers.get(barnQuadrant) } : {}),
      acceptedPlots, gpuRefusals: { ...gpuRefusals }, gpuRefusalsByOwner: { ...gpuRefusalsByOwner },
      entranceRefusals: { ...entranceRefusals },
      ...(Object.keys(roofAlignmentRefusals).length ? { roofAlignmentRefusals: { ...roofAlignmentRefusals } } : {}),
      ...(Object.keys(manualAlignmentRefusals).length ? { manualAlignmentRefusals: { ...manualAlignmentRefusals } } : {}) }; },
  };
}

function physicalMeshFixtures(overlay, plan, pack4Only = false) {
  const { at } = housePositions(overlay, plan);
  const rows = [];
  for (const cell of overlay.staticPlacements) {
    if (!cell.asset.startsWith('pack4:') && (pack4Only || !cell.asset.startsWith('pack3:'))) continue;
    const original = resolveManualFivePackAsset(cell.asset, { numericId: cell.numericId,
      orientation: cell.orientation === 'none' ? 'north' : cell.orientation });
    const orientation = (original.orientation + plan.turns) % 4;
    const shape = resolveManualFivePackAsset(cell.asset, { numericId: cell.numericId, orientation });
    rows.push({ at: at(cell.at), asset: cell.asset, orientation, sourcePack: shape.sourcePack,
      numericId: shape.numericId, shape });
  }
  return rows;
}
