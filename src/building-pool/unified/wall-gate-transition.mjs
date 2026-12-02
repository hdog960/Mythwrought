import { resolveManualFivePackAsset } from '../../builder-assets/manual-five-pack.mjs';
import { pack2BodyIntersects, pack2NormalizeState } from '../../pack2-integration.mjs';
import { BODY_HEIGHT, BODY_RADIUS } from '../../voxel.mjs';
import { physicalCellY } from '../../world-height.mjs';

/** Plan every panel from one read-only world revision. The caller owns the atomic commit. */
export function planWallGateTransition(blueprint, openingId, { origin, turns, open, occupants = [] }, readPanel) {
  const assembly = blueprint.gateAssemblies?.find(gate => gate.openingId === openingId);
  if (!assembly) return { ok: false, reason: 'unknown-gate' };
  if (!Array.isArray(origin) || origin.length !== 3 || !origin.every(Number.isSafeInteger) ||
      ![0, 1, 2, 3].includes(turns) || typeof open !== 'boolean' || typeof readPanel !== 'function' ||
      !Array.isArray(occupants)) {
    throw new TypeError('Invalid wall gate transition input');
  }

  const bodies = occupants.map(({ x, feet, z, radius = BODY_RADIUS, height = BODY_HEIGHT }) => {
    if (![x, feet, z, radius, height].every(Number.isFinite) || radius <= 0 || height <= 0) {
      throw new TypeError('Invalid gate occupant');
    }
    return { x, feet, z, radius, height };
  });
  const { width, height, depth } = blueprint.envelope;
  const opening = blueprint.openings.find(gate => gate.id === openingId);
  const extents = [width, height, depth];
  if (!opening || !Array.isArray(assembly.cells) || assembly.cells.length !== opening.width * opening.height ||
      !assembly.cells.length || assembly.asset !== 'pack2:020' || ![0, 1, 2, 3].includes(assembly.orientation) ||
      assembly.cells.some(at => !Array.isArray(at) || at.length !== 3 || !at.every(Number.isSafeInteger) ||
        at.some((value, axis) => value < 0 || value >= extents[axis])) ||
      new Set(assembly.cells.map(at => at.join(','))).size !== assembly.cells.length) {
    return { ok: false, reason: 'invalid-assembly' };
  }
  const [ox, oy, oz] = origin;
  const rotation = (turns + assembly.orientation) % 4;
  const { numericId } = resolveManualFivePackAsset(assembly.asset, { orientation: rotation });
  const beforeOpen = pack2NormalizeState(numericId, { rotation, open: true });
  const beforeClosed = pack2NormalizeState(numericId, { rotation, open: false });
  const next = open ? beforeOpen : beforeClosed;
  function worldCell([x, y, z]) {
    switch (turns) {
      case 1: return [ox + depth - 1 - z, oy + y, oz + x];
      case 2: return [ox + width - 1 - x, oy + y, oz + depth - 1 - z];
      case 3: return [ox + z, oy + y, oz + width - 1 - x];
      default: return [ox + x, oy + y, oz + z];
    }
  }

  const panels = [];
  let currentOpen;
  for (const cell of assembly.cells) {
    const at = worldCell(cell);
    if (!at.every(Number.isSafeInteger) || !physicalCellY(at[1])) return { ok: false, reason: 'physical-bounds' };
    const state = readPanel(...at);
    if (!state) return { ok: false, reason: 'missing-panel', at };
    const expected = state.open === true ? beforeOpen : beforeClosed;
    if (Object.keys(state).length !== Object.keys(expected).length ||
        !Object.entries(expected).every(([name, value]) => state[name] === value)) {
      return { ok: false, reason: 'unexpected-panel', at };
    }
    if (currentOpen !== undefined && currentOpen !== expected.open) {
      return { ok: false, reason: 'mixed-panel-state', at };
    }
    currentOpen = expected.open;
    panels.push({ at, before: expected, after: next });
  }
  if (currentOpen === open) return { ok: true, openingId, open, changes: [] };

  const obstructed = panels.find(({ at }) => bodies.some(body => pack2BodyIntersects(numericId, next, at, body)));
  if (obstructed) return { ok: false, reason: 'occupied', at: obstructed.at };
  return { ok: true, openingId, open, changes: panels };
}
