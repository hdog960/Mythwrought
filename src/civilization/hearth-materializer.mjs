import { snowTower } from '../pack5-integration/moonwoven-tower.mjs';
import {authoredBareRecessFacing} from './authored-bare-recess.mjs';
import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';
import { MANUAL14_MAX_CELLS } from '../builder-assets/manual14-layer.mjs';
import { manual14ChunkKey, validateManual14ChunkBudgets } from '../builder-assets/manual14-mesh.mjs';
import { PACK3_RUNTIME_LIMIT, Pack3ChunkBudgetExceeded, validatePack3ChunkVertexBudget } from '../builder-assets/pack3-runtime.mjs';
import { Pack3UncertifiedRotation, resolveAuthoredPack3Asset } from '../builder-assets/pack3.mjs';
import { biome130Block } from '../biome130-registry.mjs';
import { PACK5_FIRED_BRICK } from '../pack5-integration/construction-layer.mjs';
import { BLOCK, CHUNK_SIZE, chunkCoord, worldKey } from '../voxel.mjs';
import { physicalCellY, runtimeSectionForY } from '../world-height.mjs';
import { isOriginalInstitutionBlueprint, originalInstitutionPlacement } from './original-institution.mjs';
import { requireFittedConstruction, SettlementLayoutRefusal, withVerifiedClearance } from './settlement-fit.mjs';

const liveIds = { 'live:stone': BLOCK.STONE, 'live:wood': BLOCK.WOOD, 'live:crystal': BLOCK.CRYSTAL,
  'live:dirt': BLOCK.DIRT, 'live:deepstone': BLOCK.DEEPSTONE,
  'builtin:stone': BLOCK.STONE, 'builtin:wood': BLOCK.WOOD, 'builtin:dirt': BLOCK.DIRT };

export function isHearthLiveMaterial(asset) {
  return Object.hasOwn(liveIds, asset) || asset.startsWith('biome130:');
}

function requirePlacement(ok, reason) {
  if (!ok) throw Error(reason);
}

export const resolveHearthCell = cell => resolveManualFivePackAsset(cell.asset, { numericId: cell.numericId,
  orientation: cell.orientation === 'none' ? 'north' : cell.orientation, variant: cell.variant });

function manualHearthRow(cell, shape, orientation, at) {
  return { at: at(cell.at), asset: cell.asset, numericId: shape.numericId, sourcePack: shape.sourcePack, orientation,
    ...(shape.variant !== null && { variant: shape.variant }),
    ...(shape.sourcePack === 1 && cell.supportAt && { supportAt: at(cell.supportAt) }) };
}

export function validateHearthManual14Budget(cells, plan, at, allowCompactPack1) {
  const record = cell => {
    const original = resolveHearthCell(cell);
    const orientation = (original.orientation + plan.turns) % 4;
    const shape = plan.turns === 0 ? original : resolveHearthCell({ ...cell, orientation });
    return { ...manualHearthRow(cell, shape, orientation, at), shape };
  };
  if (cells.length <= MANUAL14_MAX_CELLS)
    return validateManual14ChunkBudgets(cells.map(record), { allowCompactPack1 });
  const sections = new Map();
  for (const cell of cells) {
    const name = manual14ChunkKey(at(cell.at));
    if (!sections.has(name)) sections.set(name, []);
    sections.get(name).push(cell);
  }
  let busiestVertices = 0, maxVertices;
  for (const section of sections.values()) {
    const measured = validateManual14ChunkBudgets(section.map(record), { allowCompactPack1 });
    busiestVertices = Math.max(busiestVertices, measured.busiestVertices);
    maxVertices = measured.maxVertices;
  }
  return Object.freeze({ instances: cells.length, chunkSections: sections.size, busiestVertices, maxVertices,
    allSectionsWithinBudget: true });
}

export function validateHearthRoofBudget(overlay, plan, at, { allowRoofInstancing = false } = {}) {
  const roofs = [];
  for (const cell of overlay.staticPlacements) {
    if (!cell.asset.startsWith('pack3:')) continue;
    roofs.push(hearthRoofRow(cell, overlay, plan, at));
  }
  validatePack3ChunkVertexBudget(roofs, { allowIndexed: true, allowRoofInstancing });
}

function hearthRoofRow(cell, overlay, plan, at) {
  if (overlay.authoredRoofOrientations) {
    const source = resolveAuthoredPack3Asset(cell.asset, cell.orientation);
    requirePlacement(cell.numericId === undefined || cell.numericId === source.blockId, 'Original roof material identity differs');
    const orientation = (source.yaw + plan.turns) % 4;
    return { at: at(cell.at), asset: cell.asset, orientation,
      ...(source.kind === 'roof-surface' && { authoredRoof: true }) };
  }
  const { orientation } = resolveHearthCell(cell);
  return { at: at(cell.at), asset: cell.asset, orientation: (orientation + plan.turns) % 4 };
}

/** Keep only the verified roof cells while comparing alternate poses in one survey. */
export function createHearthRoofScreen(catalog, buildHearthsDoorSuccessor, { allowRoofInstancing = false } = {}) {
  const profiles = new Map();
  function screenPose(entry, plan) {
    const profile = profiles.get(entry);
    if (profile?.overCapacity) return false;
    if (!profile?.staticPlacements.length) return true;
    const [x, y, z] = plan.origin;
    const bottom = y + profile.bottom, top = y + profile.top;
    if (!physicalCellY(bottom) || !physicalCellY(top)) return false;
    const bottomSection = runtimeSectionForY(bottom);
    // A roof confined to one physical section has the same contacts at every
    // height within that section. A crossing still needs the exact elevation.
    const height = bottomSection === runtimeSectionForY(top) ? 'section ' + bottomSection : y;
    const key = [x - CHUNK_SIZE * chunkCoord(x), height, z - CHUNK_SIZE * chunkCoord(z), plan.turns].join(',');
    if (profile.decisions.has(key)) return profile.decisions.get(key);
    let decision = true;
    try {
      validateHearthRoofBudget(profile, plan, hearthPositionTransform(profile, plan).at, { allowRoofInstancing });
    } catch (error) {
      if (!(error instanceof Pack3ChunkBudgetExceeded || error instanceof Pack3UncertifiedRotation)) throw error;
      decision = error instanceof Pack3ChunkBudgetExceeded ? 'pack3-section-budget' : false;
    }
    if (profile.decisions.size < 1024) profile.decisions.set(key, decision);
    return decision;
  }
  const verifyPose = (entry, plan) => screenPose(entry, plan) === true;
  return Object.freeze({
    async preparePlot(entry, site) {
      const hearth = entry.canonicalId.startsWith('r1:');
      if ((!hearth && !entry.canonicalId.startsWith('r4:')) || profiles.has(entry)) return;
      const blueprint = await catalog.loadBlueprint(entry.canonicalId, { settlement: site.classification, version: entry.sourceVersion });
      if (!blueprint) throw Error('Original roof source is unavailable: ' + entry.canonicalId);
      const overlay = isOriginalInstitutionBlueprint(blueprint) ? originalInstitutionPlacement(blueprint, entry.sourceVersion).overlay :
        hearth ? buildHearthsDoorSuccessor(blueprint) : null;
      if (!overlay) {
        profiles.set(entry, null);
        return;
      }
      const staticPlacements = overlay.staticPlacements.filter(cell => cell.asset.startsWith('pack3:'));
      if (staticPlacements.length > PACK3_RUNTIME_LIMIT) {
        profiles.set(entry, { overCapacity: true });
        return;
      }
      let bottom = Infinity, top = -Infinity;
      for (const { at: [, height] } of staticPlacements) {
        bottom = Math.min(bottom, height);
        top = Math.max(top, height);
      }
      profiles.set(entry, { original: { footprint: overlay.original.footprint }, authoredRoofOrientations: overlay.authoredRoofOrientations,
        staticPlacements, bottom, top, decisions: new Map() });
    },
    screenPose,
    verifyPose,
    verifyPlot: (entry, { plan }) => verifyPose(entry, plan),
  });
}

export function placeHouse(world, layers, overlay, plan, at, approachFill, { writePack5 = true, preparedFoundationAir, cleared } = {}) {
  placeHouses(world, layers, [{ overlay, plan, at, approachFill, writePack5 }], preparedFoundationAir, cleared);
}

export function placeHouses(world, { manual14, pack5, pack3, registerRoofPlacements }, plots, preparedFoundationAir, cleared) {
  // A layout can combine individually supported originals and still exhaust the seed overlay.
  let roofCells = 0;
  for (const { overlay } of plots) for (const { asset } of overlay.staticPlacements) {
    if (asset.startsWith('pack3:')) roofCells++;
  }
  if (roofCells) {
    requirePlacement(pack3, 'House requires its Pack 3 construction owner');
    requirePlacement(!pack3.blocked, pack3.blocked);
    const seedCells = pack3.runtime.size() + roofCells;
    if (seedCells > PACK3_RUNTIME_LIMIT)
      throw new SettlementLayoutRefusal('Pack 3 seed overlay capacity: ' + seedCells + ' cells exceed ' + PACK3_RUNTIME_LIMIT);
  }

  const towers = plots.filter(({ plan }) => snowTower(plan));
  requirePlacement(towers.length <= 1, 'Multiple Moonwoven towers in one draft');
  const [tower] = towers;
  const manualRows = [], roofRows = [], furnishingRows = [];
  for (const { overlay, plan, at, approachFill = [] } of plots)
    placeHearthShell(world, overlay, plan, at, approachFill, manualRows, roofRows, furnishingRows, preparedFoundationAir);
  if (roofRows.length) {
    requireFittedConstruction(pack3.placeMany(withVerifiedClearance(roofRows, cleared), { allowAuthoredRoofs: true, allowCleared: Boolean(cleared) }));
    registerRoofPlacements?.(roofRows);
  }
  function placeFurnishing({ asset, position, orientation, variant }) {
    const result = pack5.layer.place(asset, position, orientation, variant);
    requirePlacement(result.ok, result.reason);
  }
  /* Source-certified full floor support must exist before Manual14 mounts; the Pack5 layer still validates the actual substrate. */
  const structuralBeforeMount = row => row.asset === PACK5_FIRED_BRICK || (row.asset === 'pack5:081' && row.variant === 'moonwoven-glaze-sandstone-backed' && row.role === 'floor');
  if (tower) {
    const snapshot = pack5.layer.snapshot();
    for (const { position, asset, orientation, variant } of furnishingRows)
      snapshot.entries.push([...position, asset, orientation, ...(variant == null ? [] : [variant])]);
    // Same coupled verifier as restore. The settlement draft owns all writes.
    pack5.layer.restore(snapshot, { towerOrigin: tower.plan.origin, towerPlot: tower, mountManual14() {
      requireFittedConstruction(manual14.placeMany(manualRows));
      return manual14;
    } });
  } else {
    for (const row of furnishingRows) if (structuralBeforeMount(row)) placeFurnishing(row);
    if (manualRows.length) requireFittedConstruction(manual14.placeMany(manualRows));
    for (const row of furnishingRows) if (!structuralBeforeMount(row)) placeFurnishing(row);
  }
  for (const { overlay, plan, at } of plots) {
    for (const door of overlay.doors) {
      const rotation = (door.yaw + plan.turns) % 4;
      const state = { rotation, open: true, ...(door.variant!==undefined&&{variant:door.variant}) };
      const shape = resolveManualFivePackAsset(door.asset, { orientation: rotation, state });
      for (const cell of door.cells) {
        requirePlacement(world.placePack2(...at(cell), shape.numericId, state), 'House door was refused');
      }
    }
  }
  if (plots.some(({ writePack5 = true }) => writePack5)) pack5.save();
}

function placeHearthShell(world, overlay, plan, at, approachFill, manualRows, roofRows, furnishingRows, preparedFoundationAir) {
  const originalEditCount = world.edits.size;
  let placed = 0, inserted = 0;
  for (const { x, z, fromY, toYExclusive } of plan.foundation) {
    for (let y = fromY; y < toYExclusive; y++) {
      const key = worldKey(x, y, z), prior = world.edits.get(key);
      requirePlacement(world.get(x, y, z) === BLOCK.AIR, 'House foundation is occupied');
      const verifiedAir = preparedFoundationAir?.has(key) === true;
      requirePlacement(verifiedAir ? prior === BLOCK.AIR : !world.edits.has(key), 'House foundation has an unrelated saved edit');
      requirePlacement(world.set(x, y, z, BLOCK.STONE) && world.edits.get(key) === BLOCK.STONE, 'House foundation was refused');
      placed++;
      if (!verifiedAir) inserted++;
    }
  }
  requirePlacement(placed === plan.foundationCells && world.edits.size === originalEditCount + inserted,
    'House foundation differs from its plan');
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
    if (cell.asset.startsWith('pack3:')) {
      roofRows.push(hearthRoofRow(cell, overlay, plan, at));
      continue;
    }
    const shape = resolveHearthCell(cell);
    const orientation = (shape.orientation + plan.turns) % 4;
    const position = at(cell.at);
    if (shape.sourcePack === 2) {
      const rotation = cell.asset === 'pack2:013' || cell.asset === 'pack2:022' ? 0 : orientation;
      requirePlacement(world.placePack2(...position, shape.numericId, { rotation }), 'House Pack 2 placement was refused');
    } else if (shape.sourcePack === 1 || shape.sourcePack === 4) {
      manualRows.push(manualHearthRow(cell, shape, orientation, at));
    } else {
      requirePlacement(shape.sourcePack === 5, 'Unknown house material owner');
      furnishingRows.push({ asset: cell.asset, position, orientation, variant: shape.variant, role: cell.role });
    }
  }
}

export function housePositions(overlay, plan) {
  const facings = ['north','east','south','west'];
  requirePlacement(Number.isInteger(plan.turns)&&plan.turns>=0&&plan.turns<4, 'House turns differ from its plan');
  const transformed=hearthPositionTransform(overlay,plan),bare=authoredBareRecessFacing(overlay.original);
  const facing=facings[(facings.indexOf(bare?.facing??'north')+plan.turns)%4];
  const portal=bare&&overlay.original.portals.find(p=>p.from==='outside');
  requirePlacement(facing && plan.entrances[0].facing===facing && (!bare||transformed.at(portal.at).join()===plan.entrances[0].at.join()), 'House entrance differs from its plan');
  return transformed;
}

function hearthPositionTransform(overlay, plan) {
  const [x, y, z] = plan.origin;
  const { width, depth } = overlay.original.footprint;
  function playerAt([dx, dy, dz]) {
    switch (plan.turns) {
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

