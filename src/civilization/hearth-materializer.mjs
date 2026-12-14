import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';
import { Pack3ChunkBudgetExceeded, validatePack3ChunkVertexBudget } from '../builder-assets/pack3-runtime.mjs';
import { Pack3UncertifiedRotation } from '../builder-assets/pack3.mjs';
import { biome130Block } from '../biome130-registry.mjs';
import { BLOCK, CHUNK_SIZE, chunkCoord } from '../voxel.mjs';
import { requireFittedConstruction } from './settlement-fit.mjs';

const liveIds = { 'live:stone': BLOCK.STONE, 'live:wood': BLOCK.WOOD, 'live:crystal': BLOCK.CRYSTAL,
  'live:dirt': BLOCK.DIRT, 'live:deepstone': BLOCK.DEEPSTONE,
  'builtin:stone': BLOCK.STONE, 'builtin:wood': BLOCK.WOOD };

export function isHearthLiveMaterial(asset) {
  return Object.hasOwn(liveIds, asset) || asset.startsWith('biome130:');
}

function requirePlacement(ok, reason) {
  if (!ok) throw Error(reason);
}

const resolveHearthCell = cell => resolveManualFivePackAsset(cell.asset, { numericId: cell.numericId,
  orientation: cell.orientation === 'none' ? 'north' : cell.orientation, variant: cell.variant });

export function validateHearthRoofBudget(overlay, plan, at) {
  const roofs = [];
  for (const cell of overlay.staticPlacements) {
    if (!cell.asset.startsWith('pack3:')) continue;
    const { orientation } = resolveHearthCell(cell);
    roofs.push({ at: at(cell.at), asset: cell.asset, orientation: (orientation + plan.turns) % 4 });
  }
  validatePack3ChunkVertexBudget(roofs, { allowIndexed: true });
}

/** Keep only the verified roof cells while comparing alternate poses in one survey. */
export function createHearthRoofScreen(catalog, buildHearthsDoorSuccessor) {
  const profiles = new Map();
  return Object.freeze({
    async preparePlot(entry, site) {
      if (!entry.canonicalId.startsWith('r1:') || profiles.has(entry)) return;
      const blueprint = await catalog.loadBlueprint(entry.canonicalId, { settlement: site.classification, version: entry.sourceVersion });
      if (!blueprint) throw Error('Original roof source is unavailable: ' + entry.canonicalId);
      const overlay = buildHearthsDoorSuccessor(blueprint);
      profiles.set(entry, { original: { footprint: blueprint.footprint },
        staticPlacements: overlay.staticPlacements.filter(cell => cell.asset.startsWith('pack3:')), decisions: new Map() });
    },
    verifyPlot(entry, { plan }) {
      const profile = profiles.get(entry);
      if (!profile?.staticPlacements.length) return true;
      const [x, y, z] = plan.origin;
      // Horizontal alignment repeats every chunk. The exact height selects the inherited section boundaries.
      const key = [x - CHUNK_SIZE * chunkCoord(x), y, z - CHUNK_SIZE * chunkCoord(z), plan.turns].join(',');
      if (profile.decisions.has(key)) return profile.decisions.get(key);
      let fits = true;
      try {
        validateHearthRoofBudget(profile, plan, houseTransform(profile.original.footprint, plan).at);
      } catch (error) {
        if (!(error instanceof Pack3ChunkBudgetExceeded || error instanceof Pack3UncertifiedRotation)) throw error;
        fits = false;
      }
      if (profile.decisions.size < 1024) profile.decisions.set(key, fits);
      return fits;
    },
  });
}

export function placeHouse(world, layers, overlay, plan, at, approachFill, { writePack5 = true } = {}) {
  placeHouses(world, layers, [{ overlay, plan, at, approachFill, writePack5 }]);
}

export function placeHouses(world, { manual14, pack5, pack3 }, plots) {
  const manualRows = [], roofRows = [], furnishingRows = [];
  for (const { overlay, plan, at, approachFill = [] } of plots)
    placeHearthShell(world, overlay, plan, at, approachFill, manualRows, roofRows, furnishingRows);
  if (roofRows.length) {
    requirePlacement(pack3, 'House requires its Pack 3 construction owner');
    requireFittedConstruction(pack3.placeMany(roofRows));
  }
  if (manualRows.length) {
    requireFittedConstruction(manual14.placeMany(manualRows));
  }
  for (const { asset, position, orientation, variant } of furnishingRows) {
    const result = pack5.layer.place(asset, position, orientation, variant);
    requirePlacement(result.ok, result.reason);
  }
  for (const { overlay, plan, at } of plots) {
    for (const door of overlay.doors) {
      const rotation = (door.yaw + plan.turns) % 4;
      const state = { rotation, open: true };
      const shape = resolveManualFivePackAsset(door.asset, { orientation: rotation, state });
      for (const cell of door.cells) {
        requirePlacement(world.placePack2(...at(cell), shape.numericId, state), 'House door was refused');
      }
    }
  }
  if (plots.some(({ writePack5 = true }) => writePack5)) pack5.save();
}

function placeHearthShell(world, overlay, plan, at, approachFill, manualRows, roofRows, furnishingRows) {
  const originalEditCount = world.edits.size;
  for (const { x, z, fromY, toYExclusive } of plan.foundation) {
    for (let y = fromY; y < toYExclusive; y++) {
      requirePlacement(world.get(x, y, z) === BLOCK.AIR, 'House foundation is occupied');
      requirePlacement(world.set(x, y, z, BLOCK.STONE), 'House foundation was refused');
    }
  }
  requirePlacement(world.edits.size === originalEditCount + plan.foundationCells, 'House foundation differs from its plan');
  for (const { x, z, fromY, toYExclusive } of approachFill) {
    for (let y = fromY; y < toYExclusive; y++) {
      requirePlacement(world.get(x, y, z) === BLOCK.AIR, 'House approach is occupied');
      requirePlacement(world.set(x, y, z, BLOCK.STONE), 'House approach was refused');
    }
  }
  for (const cell of overlay.staticPlacements.filter(cell => isHearthLiveMaterial(cell.asset))) {
    const position = at(cell.at);
    const block = liveIds[cell.asset] ?? biome130Block(cell.asset).blockId;
    requirePlacement(world.get(...position) === BLOCK.AIR, 'House voxel is occupied');
    requirePlacement(world.set(...position, block), 'Native house voxel was refused');
  }
  for (const cell of overlay.staticPlacements.filter(cell => !isHearthLiveMaterial(cell.asset))) {
    const shape = resolveHearthCell(cell);
    const orientation = (shape.orientation + plan.turns) % 4;
    const position = at(cell.at);
    if (shape.sourcePack === 2) {
      const rotation = cell.asset === 'pack2:013' || cell.asset === 'pack2:022' ? 0 : orientation;
      requirePlacement(world.placePack2(...position, shape.numericId, { rotation }), 'House Pack 2 placement was refused');
    } else if (shape.sourcePack === 3) {
      roofRows.push({ at: position, asset: cell.asset, orientation });
    } else if (shape.sourcePack === 1 || shape.sourcePack === 4) {
      const row = { at: position, asset: cell.asset, numericId: shape.numericId, orientation };
      if (shape.sourcePack === 1) {
        row.variant = shape.variant;
        if (cell.supportAt) row.supportAt = at(cell.supportAt);
      }
      manualRows.push(row);
    } else {
      requirePlacement(shape.sourcePack === 5, 'Unknown house material owner');
      furnishingRows.push({ asset: cell.asset, position, orientation, variant: shape.variant });
    }
  }
}

export function housePositions(overlay, plan) {
  const facing = ['north', 'east', 'south', 'west'][plan.turns];
  requirePlacement(facing && plan.entrances[0].facing === facing, 'House entrance differs from its plan');
  return houseTransform(overlay.original.footprint, plan);
}

function houseTransform({ width, depth }, { origin: [x, y, z], turns }) {
  function playerAt([dx, dy, dz]) {
    switch (turns) {
      case 1: return [x + depth - dz, y + dy, z + dx];
      case 2: return [x + width - dx, y + dy, z + depth - dz];
      case 3: return [x + dz, y + dy, z + width - dx];
      default: return [x + dx, y + dy, z + dz];
    }
  }
  // Rotate cell centers by the same continuous transform, then recover cells.
  const at = ([dx, dy, dz]) => playerAt([dx + .5, dy, dz + .5]).map(Math.floor);
  return { at, playerAt };
}
