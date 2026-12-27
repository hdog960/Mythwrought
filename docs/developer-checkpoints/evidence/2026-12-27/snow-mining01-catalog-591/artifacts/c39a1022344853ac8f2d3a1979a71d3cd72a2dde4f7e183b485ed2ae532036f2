import { pack2BodyIntersects, pack2NormalizeState } from '../pack2-integration.mjs';
import { loadPack2LiveWorld, readPack2SaveGeneration, savePack2LiveWorldWithRebuild } from '../pack2-world.mjs';
import { originalPlacedWallGateGroups } from './original-wall-gate-assemblies.mjs';

export const NATIVE_WALL_GATE_PANEL = 67;
const panelState = (rotation, open) => pack2NormalizeState(NATIVE_WALL_GATE_PANEL, { rotation, open });

/** Each panel's own open flag, or null when any cell is not this exact original gate panel. */
function readPanels(world, { cells, rotation }) {
  const flags = [];
  for (const cell of cells) {
    const state = world.getPack2State(...cell);
    if (state?.id !== NATIVE_WALL_GATE_PANEL || typeof state.open !== 'boolean') return null;
    const expected = panelState(rotation, state.open);
    if (state.rotation !== expected.rotation || state.variant !== expected.variant) return null;
    flags.push(state.open);
  }
  return flags;
}

/** Open the native actuator only for grouped panels and the host's verified world authority. */
export function openWallGateActuator(assemblies, verifyAuthority) {
  if (!Array.isArray(assemblies) || !assemblies.length || typeof verifyAuthority !== 'function') return null;
  const byCell = new Map();
  for (const assembly of assemblies) {
    const { cells, rotation } = assembly ?? {};
    if (![0, 1, 2, 3].includes(rotation) || !Array.isArray(cells) || !cells.length) return null;
    const group = { cells: [], rotation };
    for (const cell of cells) {
      if (!Array.isArray(cell) || cell.length !== 3 || !cell.every(Number.isSafeInteger) || byCell.has(cell.join(',')))
        return null;
      group.cells.push([...cell]);
      byCell.set(cell.join(','), group);
    }
  }

  function toggle(cell, { world, storage, isCurrent, rebuild, occupants }) {
    const refuse = reason => ({ ok: false, reason });
    const group = byCell.get(cell?.join(','));
    const canWrite = () => isCurrent() === true && verifyAuthority(world, storage) === true;
    if (!group || !canWrite()) return refuse('The original wall gate authority is unavailable');
    const panels = readPanels(world, group);
    if (!panels) return refuse('The original gate panels no longer agree');
    // A tap made before this service opens moves one leaf as an ordinary door. Any open leaf counts as an open gate,
    // so the next tap closes every panel together instead of leaving the gate refused for good.
    const open = panels.includes(true);
    const next = panelState(group.rotation, !open);
    const { cells } = group;
    if (open && occupants.some(body => cells.some(at => pack2BodyIntersects(next.id, next, at, body))))
      return refuse('Cannot close the city gate through an occupant');

    // Write only the actual gate group to the verified saved Pack 2 overlay.
    let saved, expectedGeneration;
    try {
      expectedGeneration = readPack2SaveGeneration(storage, world.seed);
      saved = loadPack2LiveWorld({ getItem: key => expectedGeneration.get(key) ?? null }, world.base).world;
    } catch { return refuse('The saved city gate could not be verified'); }
    const savedPanels = readPanels(saved, group);
    if (!savedPanels || savedPanels.some((flag, i) => flag !== panels[i])) return refuse('The saved city gate differs from the live gate');
    if (cells.some(at => !saved.updatePack2State(...at, next))) return refuse('The original city gate could not be staged');

    const changed = [];
    let requiresRecovery = false;
    try {
      for (const at of cells) {
        if (!world.updatePack2State(...at, next)) throw Error('City gate panel refused');
        changed.push(at);
      }
      const result = savePack2LiveWorldWithRebuild(storage, saved, () => rebuild(cells), { expectedGeneration, canWrite });
      if (!result.ok) {
        requiresRecovery = !result.rollbackVerified;
        throw Error(result.reason);
      }
      return { ok: true, open: next.open };
    } catch (error) {
      for (const [i, at] of changed.entries())
        if (!world.updatePack2State(...at, panelState(group.rotation, panels[i]))) requiresRecovery = true;
      if (changed.length) try { rebuild(cells); } catch { requiresRecovery = true; }
      return { ok: false, reason: error.message, requiresRecovery };
    }
  }
  return Object.freeze({ owns: cell => byCell.has(cell?.join(',')), toggle });
}

/** Reopen authenticated original wall groups with the current stock save authority. */
export async function openPlacedWallGateActuator({ world, storage, catalog, plots, isCurrent }) {
  const walls = plots.filter(({ canonicalId }) => canonicalId.startsWith('r3:city-wall:'));
  if (!walls.length || !isCurrent()) return null;
  const groups = [];
  for (const plot of walls) {
    const { canonicalId, sourceVersion, turns } = plot;
    const entry = catalog.get(canonicalId);
    if (entry?.sourceVersion !== sourceVersion || !entry.placement?.orientations.includes(turns)) return null;
    const blueprint = await catalog.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion });
    if (!isCurrent()) return null;
    const placed = originalPlacedWallGateGroups(blueprint, plot);
    if (!placed) return null;
    groups.push(...placed);
  }
  return openWallGateActuator(groups, (live, save) => live === world && save === storage && isCurrent());
}
