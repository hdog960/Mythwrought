import { dungeonAdvance12, dungeonGraph12 } from '../aetherwilds/dungeons-twelve.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { puzzle22 } from '../aetherwilds/puzzles-twentytwo.mjs';
import { undergroundDeviceStep27, undergroundPuzzle27 } from '../aetherwilds/regional-underground-twentyseven.mjs';
import { diagnoseUnderground25 } from '../aetherwilds/underground-admission-twentyfive.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { CANOPY_GATE, createAetherwildsCanopyGallery } from './aetherwilds-canopy-gallery.mjs';
import { createAetherwildsHeartwoodSanctum } from './aetherwilds-heartwood-sanctum.mjs';

const anchor = { x: -1792, y: -56, z: -734 };
const bounds = { L: -1805, R: -1779, F: -733, B: -686, minY: -57, maxY: -48 };
export const ROOT_MAZE_SITE = 'aw:underground25:entry-trial:2082165618:-1792:-56:-734:0';
export const ROOT_MAZE_ENTRY = dungeonGraph12(1).edges[0];
export const ROOT_GALLERY = dungeonGraph12(1).edges[1];
export const ROOT_SANCTUM = dungeonGraph12(1).edges[2];
export const ROOT_MAZE_MARKERS = Object.freeze(['Near root', 'Middle root', 'Far root']);
export const ROOT_MAZE_CUE = Object.freeze(puzzle22(1).goal.map(index => ROOT_MAZE_MARKERS[index]));
const sameCell = (cell, point) => cell[0] === point.x && cell[1] === point.y && cell[2] === point.z;

export function createAetherwildsRootMaze(composed) {
  let view, prepared, gallery, preparedGallery, sanctum, preparedSanctum;
  function originalView() {
    if (view) return view;
    const { plan } = diagnoseUnderground25(composed, anchor.x, anchor.y, anchor.z,
      { experimental: true, kind: 'entry-trial', rotation: 0 });
    if (plan?.id !== ROOT_MAZE_SITE || Object.entries(bounds).some(([edge, value]) => plan.bounds[edge] !== value))
      throw Error('Original Elderwood Root Maze failed protected placement');
    view = undergroundPuzzle27(composed, plan, { experimental: true });
    if (!view) throw Error('Original Root Maze gate is unavailable');
    return view;
  }
  function cell(x, y, z) {
    const successor = sanctum?.cell(x, y, z) ?? gallery?.cell(x, y, z);
    if (successor !== undefined) return successor;
    if (x < bounds.L || x > bounds.R || z < bounds.F || z > bounds.B || y < bounds.minY || y > bounds.maxY) return undefined;
    return originalView().cell(x, y, z);
  }
  function prepareTrial() {
    prepared ??= undergroundPuzzle27(composed, originalView().plan, { experimental: true, open: true });
    return Boolean(prepared);
  }
  function openTrial() {
    if (view?.open) return [];
    if (!prepareTrial()) throw Error('The original Root Maze gate cannot open');
    view = prepared;
    return view.gate.map(({ x, y, z }) => [x, y, z]);
  }
  function prepareGallery(memory, revision) {
    if (!view?.open || memory?.complete !== true || !dungeonAdvance12(1, { ...ROOT_GALLERY,
      dimension: DIMENSION, resident: true, pending: false, revision,
      ownerProof: memory.result === 'request-owner-puzzle-verification' })) return false;
    preparedGallery ??= createAetherwildsCanopyGallery(composed, view);
    return Boolean(preparedGallery);
  }
  function openGallery(memory, revision) {
    if (gallery) return [];
    if (!prepareGallery(memory, revision)) throw Error('The original Canopy Gallery gate cannot open');
    gallery = preparedGallery;
    return gallery.changed;
  }
  function prepareSanctum(revision) {
    if (!gallery || !dungeonAdvance12(1, { ...ROOT_SANCTUM, dimension: DIMENSION, resident: true,
      pending: false, revision, ownerProof: true })) return false;
    preparedSanctum ??= createAetherwildsHeartwoodSanctum(composed, gallery);
    return Boolean(preparedSanctum);
  }
  function openSanctum(revision) {
    if (sanctum) return [];
    if (!prepareSanctum(revision)) throw Error('The original Heartwood Sanctum cannot open');
    sanctum = preparedSanctum;
    return sanctum.changed;
  }
  function observe(player, eye, direction, resident, terrain) {
    const galleryPosition = player && !sanctum && gallery?.observe(player);
    if (galleryPosition && resident(galleryPosition.x, galleryPosition.y - 1, galleryPosition.z))
      return { kind: 'root-sanctum', position: galleryPosition };
    if (!player?.onGround || Math.abs(player.feet - anchor.y) > .06 || player.x < bounds.L ||
        player.x > bounds.R + 1 || player.z < bounds.F || player.z > bounds.B + 1) return null;
    const current = originalView(), position = { x: Math.floor(player.x), y: anchor.y, z: Math.floor(player.z) };
    if (!resident(position.x, position.y - 1, position.z)) return null;
    const cue = current.plan.anchors[0];
    if (current.open && position.x === cue.x && position.z === cue.z) return { kind: 'root-cue', position };
    const hit = raycastShapes(eye, direction, (x, y, z) => resident(x, y, z) ?
      terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
    if (!hit || !resident(...hit.cell)) return null;
    if (!current.open) return position.z < current.gate[0].z && current.gate.some(point => sameCell(hit.cell, point)) ?
      { kind: 'root-entry', position, cell: hit.cell } : null;
    if (!gallery && position.x === CANOPY_GATE.x - 1 && position.z === CANOPY_GATE.z &&
        hit.cell[0] === CANOPY_GATE.x && hit.cell[2] === CANOPY_GATE.z &&
        hit.cell[1] >= anchor.y && hit.cell[1] <= anchor.y + 2) return { kind: 'root-gallery', position, cell: hit.cell };
    const ordinal = current.devices.findIndex(device => sameCell(hit.cell, device.interaction) &&
      sameCell([position.x, position.y, position.z], device.approach));
    return ordinal < 0 ? null : { kind: 'root-recall', ordinal, position, cell: hit.cell };
  }
  function recall(memory, target) {
    const device = view?.open && view.devices[target.ordinal];
    if (!device || !sameCell(target.cell, device.interaction)) return null;
    return undergroundDeviceStep27(view, memory, { device: device.id, position: target.position,
      hit: device.interaction, action: device.action, cueObserved: true, expectedRevision: memory.revision,
      dimension: DIMENSION, room: ROOT_MAZE_ENTRY.to, resident: true, pending: false });
  }
  function nameAt({ x, feet, z, onGround }) {
    const pose = { x, feet, z, onGround };
    const galleryName = sanctum?.nameAt(pose) ?? gallery?.nameAt(pose);
    if (galleryName) return galleryName;
    return onGround && x >= bounds.L && x <= bounds.R + 1 && z >= anchor.z - 3 && z <= bounds.B + 1 &&
      Math.abs(feet - anchor.y) <= .1 ? 'Root Maze' : null;
  }
  return Object.freeze({ cell, prepareTrial, openTrial, prepareGallery, openGallery, prepareSanctum, openSanctum,
    observe, recall, nameAt });
}
