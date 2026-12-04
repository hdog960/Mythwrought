import { dungeonGraph12, dungeonRoom12 } from '../aetherwilds/dungeons-twelve.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { undergroundDeviceStep27, undergroundPuzzle27 } from '../aetherwilds/regional-underground-twentyseven.mjs';
import { diagnoseUnderground25 } from '../aetherwilds/underground-admission-twentyfive.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';

const anchor = { x: -1821, y: -45, z: -3271 };
const bounds = { L: -1820, R: -1763, F: -3282, B: -3260, minY: -46, maxY: -38 };
const title = dungeonRoom12(2, 1).name;
const matches = (cell, p) => cell[0] === p.x && cell[1] === p.y && cell[2] === p.z;
export const SPORE_TRIAL_SITE = 'aw:underground25:entry-trial:2082165618:-1821:-45:-3271:3';
export const SPORE_TRIAL_ENTRY = dungeonGraph12(2).edges[0];

export function createAetherwildsSporeTrial(composed) {
  let view, prepared;
  function originalView() {
    if (view) return view;
    const { plan } = diagnoseUnderground25(composed, anchor.x, anchor.y, anchor.z,
      { experimental: true, kind: 'entry-trial', rotation: 3 });
    if (plan?.id !== SPORE_TRIAL_SITE || Object.entries(bounds).some(([key, value]) => plan.bounds[key] !== value))
      throw Error('Original Spore Lantern Trial failed protected placement');
    view = undergroundPuzzle27(composed, plan, { experimental: true });
    if (!view) throw Error('Original Spore Lantern gate is unavailable');
    return view;
  }
  function cell(x, y, z) {
    if (x < bounds.L || x > bounds.R || z < bounds.F || z > bounds.B || y < bounds.minY || y > bounds.maxY) return undefined;
    return originalView().cell(x, y, z);
  }
  function prepareTrial() {
    prepared ??= undergroundPuzzle27(composed, originalView().plan, { experimental: true, open: true });
    return Boolean(prepared);
  }
  function openTrial() {
    if (view?.open) return [];
    if (!prepareTrial()) throw Error('The original Spore Lantern gate cannot open');
    view = prepared;
    return view.gate.map(({ x, y, z }) => [x, y, z]);
  }
  function observe(player, eye, facing, resident, terrain) {
    if (!player?.onGround || Math.abs(player.feet - anchor.y) > .06 || player.x < bounds.L ||
        player.x > bounds.R + 1 || player.z < bounds.F || player.z > bounds.B + 1) return null;
    const position = { x: Math.floor(player.x), y: anchor.y, z: Math.floor(player.z) };
    if (!resident(position.x, position.y - 1, position.z)) return null;
    const current = originalView();
    const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
      terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
    if (!hit || !resident(...hit.cell)) return null;
    if (!current.open) return position.x < current.gate[0].x && current.gate.some(point => matches(hit.cell, point)) ?
      { kind: 'spore-entry', position, cell: hit.cell } : null;
    const ordinal = current.devices.findIndex(device => matches(hit.cell, device.interaction) &&
      matches([position.x, position.y, position.z], device.approach));
    return ordinal < 0 ? null : { kind: 'spore-toggle', ordinal, position, cell: hit.cell };
  }
  function toggle(relays, target) {
    const device = view?.open && view.devices[target.ordinal];
    if (!device || !matches(target.cell, device.interaction)) return null;
    return undergroundDeviceStep27(view, relays, { device: device.id, position: target.position,
      hit: device.interaction, action: device.action, expectedRevision: relays.revision,
      dimension: DIMENSION, room: SPORE_TRIAL_ENTRY.to, resident: true, pending: false });
  }
  function nameAt({ x, feet, z, onGround }) {
    return onGround && x >= anchor.x - 3 && x <= bounds.R + 1 && z >= bounds.F && z <= bounds.B + 1 &&
      Math.abs(feet - anchor.y) <= .1 ? title : null;
  }
  return Object.freeze({ cell, prepareTrial, openTrial, observe, toggle, nameAt });
}
