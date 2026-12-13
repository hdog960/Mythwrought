import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';
import { BLOCK } from '../voxel.mjs';
import { requireFittedConstruction } from './settlement-fit.mjs';

const liveIds = { 'live:stone': BLOCK.STONE, 'live:wood': BLOCK.WOOD };

function requirePlacement(ok, reason) {
  if (!ok) throw Error(reason);
}

export function tradePlacementTransform(blueprint, { origin: [ox, oy, oz], turns }) {
  const { x: width, z: depth } = blueprint.extents;
  return ([x, y, z], cell = 1) => {
    switch (turns) {
      case 1: return [ox + depth - cell - z, oy + y, oz + x];
      case 2: return [ox + width - cell - x, oy + y, oz + depth - cell - z];
      case 3: return [ox + z, oy + y, oz + width - cell - x];
      default: return [ox + x, oy + y, oz + z];
    }
  };
}

// Adapt the pinned Builder trade fixture to the receiving native save owners.
export function placeVillageTrade(world, { manual14, pack5 }, blueprint, candidate, orient) {
  const { plan, approachFill } = candidate;
  for (const { x, z, fromY, toYExclusive } of [...plan.foundation, ...approachFill]) for (let y = fromY; y < toYExclusive; y++) {
    requirePlacement(world.get(x, y, z) === BLOCK.AIR, 'Service foundation is occupied');
    requirePlacement(world.set(x, y, z, BLOCK.STONE), 'Service foundation was refused');
  }
  const overrides = new Map((blueprint.nativeMaterialOverrides ?? []).map(({ at, asset }) => [at.join(','), liveIds[asset]]));
  const furnishings = [];
  for (const { x, y, z, material, orientation = 0, physicalVariant: variant } of blueprint.voxels) {
    const local = [x, y, z], at = orient(local), native = overrides.get(local.join(','));
    requirePlacement(world.get(...at) === BLOCK.AIR, 'Service voxel is occupied');
    if (native) {
      requirePlacement(world.set(...at, native), 'Native service voxel was refused');
      continue;
    }
    const yaw = material === 'pack2:013' ? 0 : (plan.turns + orientation) % 4;
    const shape = resolveManualFivePackAsset(material, { orientation: yaw, variant });
    if (shape.sourcePack === 2) requirePlacement(world.placePack2(...at, shape.numericId, { rotation: shape.orientation }), 'Service Pack 2 placement was refused');
    else if (shape.sourcePack === 4) furnishings.push({ at, asset: material, numericId: shape.numericId, orientation: shape.orientation });
    else {
      requirePlacement(shape.sourcePack === 5, 'Unknown service material owner');
      const placed = pack5.layer.place(material, at, shape.orientation, shape.variant);
      requirePlacement(placed.ok, placed.reason);
    }
  }
  requireFittedConstruction(manual14.placeMany(furnishings));
  const state = { rotation: plan.turns, open: true };
  const panel = resolveManualFivePackAsset('pack2:020', { orientation: plan.turns, state });
  const doors = blueprint.openings.filter(opening => opening.type === 'entrance');
  const doorCells = doors.flatMap(({ x, y, z }) => [[x, y, z], [x, y + 1, z]].map(at => orient(at)));
  for (const at of doorCells) requirePlacement(world.placePack2(...at, panel.numericId, state), 'Service door placement was refused');
  pack5.save();
  return { doors, doorCells };
}
