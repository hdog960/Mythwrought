import { pack2BodyIntersects, pack2NormalizeState } from '../pack2-integration.mjs';
import { loadPack2LiveWorld, savePack2LiveWorld } from '../pack2-world.mjs';
import { authoredTerrainSlotKey, authoredTerrainSlotRecord } from '../persistence.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { reviewedAuthoredReceiptPins } from './reviewed-authored-source.mjs';

const duneclaspSite = 'civ:surface-v1:-88:-9:10';
export const DUNECLASP_GATE_PANEL = 67; // Original Pack 2 panel pack2:020.
const rotation = 2;
const panelState = open => pack2NormalizeState(DUNECLASP_GATE_PANEL, { rotation, open });
// The pinned Duneclasp wall witness supplies the two authored assemblies.
const groups = [[-6313, -6314], [-6499, -6500]].map(xs =>
  Object.freeze(xs.flatMap(x => [16, 17, 18].map(y => Object.freeze([x, y, 8310])))));
const byCell = new Map(groups.flatMap(group => group.map(cell => [cell.join(','), group])));
const sameOpen = (world, group) => {
  const first = world.getPack2State(...group[0]);
  if (!first) return null;
  const expected = panelState(first.open);
  return group.every(cell => {
    const state = world.getPack2State(...cell);
    return state?.id === expected.id && state.rotation === expected.rotation &&
      state.variant === expected.variant && state.open === expected.open;
  }) ? expected.open : null;
};

export function openReviewedWallGates({ authoredTerrain, pairs }) {
  const { seed, generator, version } = authoredTerrain ?? {};
  if (version !== 2) return null;
  const pins = reviewedAuthoredReceiptPins(seed, generator, version)?.find(({ site }) => site === duneclaspSite);
  if (!pins) return null;
  const paired = pairs?.find(({ scope }) => scope.site === duneclaspSite && scope.seed === seed && scope.generator === generator);
  if (!paired) return null;
  const { scope, placement, paving, extensions } = paired;
  if (extensions?.length !== pins.extensionPins.length) return null;
  const receipts = [placement, paving, ...extensions];
  const expected = [
    villagePlacementReceiptReference(scope, pins.placementSha256, 'placement'),
    villagePlacementReceiptReference(scope, pins.roadSha256, 'road'),
    ...pins.extensionPins.map(({ sha256, extension }) => villagePlacementReceiptReference(scope, sha256, 'extension', extension)),
  ];
  if (expected.some((reference, index) => {
    const receipt = receipts[index];
    return receipt?.revision !== index + 1 || receipt.request?.evidence !== reference;
  })) return null;
  const descriptor = authoredTerrainSlotRecord(authoredTerrain);
  const key = authoredTerrainSlotKey(seed);

  function toggle(cell, { world, storage, isCurrent, rebuild, occupants }) {
    const group = byCell.get(cell?.join(','));
    const refuse = reason => ({ ok: false, reason });
    if (!group || world.base.authoredTerrain !== authoredTerrain || !isCurrent() || storage.getItem(key) !== descriptor)
      return refuse('The original wall gate authority is unavailable');
    const open = sameOpen(world, group);
    if (open === null) return refuse('The six original gate panels no longer agree');
    const next = panelState(!open);
    if (open && occupants.some(body => group.some(at => pack2BodyIntersects(next.id, next, at, body))))
      return refuse('Cannot close the city gate through an occupant');

    // Persist only the group against the verified saved overlay. Unrelated
    // live Pack 2 edits continue to belong to the normal world save.
    let saved;
    try {
      saved = loadPack2LiveWorld(storage, world.base).world;
    } catch {
      return refuse('The saved city gate could not be verified');
    }
    if (sameOpen(saved, group) !== open) return refuse('The saved city gate differs from the live gate');
    if (group.some(at => !saved.updatePack2State(...at, next)))
      return refuse('The original city gate could not be staged');
    const changed = [], writes = new Map();
    const writePort = {
      getItem: name => storage.getItem(name),
      setItem(name, value) {
        if (!isCurrent() || storage.getItem(key) !== descriptor) throw Error('City gate save authority expired');
        const prior = writes.has(name) ? writes.get(name).prior : storage.getItem(name);
        writes.set(name, { prior, value });
        storage.setItem(name, value);
      },
    };
    try {
      for (const at of group) {
        if (!world.updatePack2State(...at, next)) throw Error('City gate panel refused');
        changed.push(at);
      }
      rebuild(group);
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
      const previous = panelState(open);
      for (const at of changed) if (!world.updatePack2State(...at, previous)) requiresRecovery = true;
      if (changed.length) try { rebuild(group); } catch { requiresRecovery = true; }
      return { ok: false, reason: error.message, requiresRecovery };
    }
  }
  return Object.freeze({ owns: cell => byCell.has(cell?.join(',')), toggle });
}
