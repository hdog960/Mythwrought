import { pack2BodyIntersects, pack2NormalizeState } from '../pack2-integration.mjs';
import { loadPack2LiveWorld, savePack2LiveWorld } from '../pack2-world.mjs';
import { originalPlacedWallGateGroups } from './original-wall-gate-assemblies.mjs';

export const NATIVE_WALL_GATE_PANEL = 67;
const panelState = (rotation, open) => pack2NormalizeState(NATIVE_WALL_GATE_PANEL, { rotation, open });

function readGroupOpen(world, { cells, rotation }) {
  const first = world.getPack2State(...cells[0]);
  if (first?.id !== NATIVE_WALL_GATE_PANEL || typeof first.open !== 'boolean') return null;
  const expected = panelState(rotation, first.open);
  return cells.every(cell => {
    const state = world.getPack2State(...cell);
    return state?.id === expected.id && state.rotation === expected.rotation &&
      state.variant === expected.variant && state.open === expected.open;
  }) ? expected.open : null;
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
    const open = readGroupOpen(world, group);
    if (open === null) return refuse('The original gate panels no longer agree');
    const next = panelState(group.rotation, !open);
    const { cells } = group;
    if (open && occupants.some(body => cells.some(at => pack2BodyIntersects(next.id, next, at, body))))
      return refuse('Cannot close the city gate through an occupant');

    // Write only the actual gate group to the verified saved Pack 2 overlay.
    let saved;
    try { saved = loadPack2LiveWorld(storage, world.base).world; }
    catch { return refuse('The saved city gate could not be verified'); }
    if (readGroupOpen(saved, group) !== open) return refuse('The saved city gate differs from the live gate');
    if (cells.some(at => !saved.updatePack2State(...at, next))) return refuse('The original city gate could not be staged');

    const changed = [], writes = new Map();
    const writePort = {
      getItem: name => storage.getItem(name),
      setItem(name, value) {
        if (!canWrite()) throw Error('City gate save authority expired');
        const prior = writes.has(name) ? writes.get(name).prior : storage.getItem(name);
        writes.set(name, { prior, value });
        storage.setItem(name, value);
      },
    };
    try {
      for (const at of cells) {
        if (!world.updatePack2State(...at, next)) throw Error('City gate panel refused');
        changed.push(at);
      }
      rebuild(cells);
      const result = savePack2LiveWorld(writePort, saved);
      if (!result.ok) throw Error(result.reason);
      return { ok: true, open: next.open };
    } catch (error) {
      let requiresRecovery = false;
      for (const [name, { prior, value }] of [...writes].reverse()) {
        try {
          const current = storage.getItem(name);
          if (current !== prior && current === value && isCurrent()) {
            if (prior === null) storage.removeItem(name);
            else storage.setItem(name, prior);
          }
          if (storage.getItem(name) !== prior) requiresRecovery = true;
        } catch { requiresRecovery = true; }
      }
      const previous = panelState(group.rotation, open);
      for (const at of changed) if (!world.updatePack2State(...at, previous)) requiresRecovery = true;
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
