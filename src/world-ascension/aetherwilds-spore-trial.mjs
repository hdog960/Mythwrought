import { dungeonAdvance12, dungeonGraph12, dungeonRoom12 } from '../aetherwilds/dungeons-twelve.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { undergroundDeviceStep27, undergroundPuzzle27 } from '../aetherwilds/regional-underground-twentyseven.mjs';
import { diagnoseUnderground25 } from '../aetherwilds/underground-admission-twentyfive.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { GENERATED_MYCELIAL_GATE, MYCELIAL_GATE, createAetherwildsMycelialGallery, createAetherwildsBloomSanctum, surveyedFungalLayout } from './aetherwilds-fungal-rooms.mjs';

const title = dungeonRoom12(2, 1).name;
const matches = (cell, p) => cell[0] === p.x && cell[1] === p.y && cell[2] === p.z;
export const SPORE_TRIAL_SITE = 'aw:underground25:entry-trial:2082165618:-1821:-45:-3271:3';
const signedSite = { id: SPORE_TRIAL_SITE, anchor: { x: -1821, y: -45, z: -3271 },
  bounds: { L: -1820, R: -1763, F: -3282, B: -3260, minY: -46, maxY: -38 } };
const generatedSite = { id: 'aw:underground25:entry-trial:3456462574:-31:-40:57:3', anchor: { x: -31, y: -40, z: 57 },
  bounds: { L: -30, R: 27, F: 46, B: 68, minY: -41, maxY: -33 } };
const surveyedSite = { id: 'aw:underground25:entry-trial:3009692879:1251:-45:1082:3', anchor: { x: 1251, y: -45, z: 1082 },
  bounds: { L: 1252, R: 1309, F: 1071, B: 1093, minY: -46, maxY: -38 } };
export const [SPORE_TRIAL_ENTRY, MYCELIAL_GALLERY, BLOOM_SANCTUM] = dungeonGraph12(2).edges;

export function createAetherwildsSporeTrial(composed, { generated = false, surveyed = false } = {}) {
  const { id: site, anchor, bounds } = surveyed ? surveyedSite : generated ? generatedSite : signedSite;
  const portal = surveyed ? surveyedFungalLayout.gate : generated ? GENERATED_MYCELIAL_GATE : MYCELIAL_GATE;
  const successor = { generated: generated || surveyed, layout: surveyed ? surveyedFungalLayout : undefined };
  let view, prepared, gallery, preparedGallery, sanctum, preparedSanctum;
  function originalView() {
    if (view) return view;
    const { plan } = diagnoseUnderground25(composed, anchor.x, anchor.y, anchor.z,
      { experimental: true, kind: 'entry-trial', rotation: 3 });
    if (plan?.id !== site || Object.entries(bounds).some(([key, value]) => plan.bounds[key] !== value))
      throw Error('Original Spore Lantern Trial failed protected placement');
    view = undergroundPuzzle27(composed, plan, { experimental: true });
    if (!view) throw Error('Original Spore Lantern gate is unavailable');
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
    if (!prepareTrial()) throw Error('The original Spore Lantern gate cannot open');
    view = prepared;
    return view.gate.map(({ x, y, z }) => [x, y, z]);
  }
  function prepareGallery(relays, revision) {
    if (!view?.open || relays?.complete !== true || !dungeonAdvance12(2, { ...MYCELIAL_GALLERY,
      dimension: DIMENSION, resident: true, pending: false, revision,
      ownerProof: relays.result === 'request-owner-puzzle-verification' })) return false;
    preparedGallery ??= createAetherwildsMycelialGallery(composed, view, successor);
    return true;
  }
  function openGallery(relays, revision) {
    if (gallery) return [];
    if (!prepareGallery(relays, revision)) throw Error('The original Mycelial Gallery gate cannot open');
    gallery = preparedGallery;
    return gallery.changed;
  }
  function prepareSanctum(revision) {
    if (!gallery || !dungeonAdvance12(2, { ...BLOOM_SANCTUM, dimension: DIMENSION, resident: true,
      pending: false, revision, ownerProof: true })) return false;
    preparedSanctum ??= createAetherwildsBloomSanctum(composed, gallery, successor);
    return true;
  }
  function openSanctum(revision) {
    if (sanctum) return [];
    if (!prepareSanctum(revision)) throw Error('The original Bloom Sanctum cannot open');
    sanctum = preparedSanctum;
    return sanctum.changed;
  }
  function observe(player, eye, facing, resident, terrain) {
    const galleryPosition = player && !sanctum && gallery?.observe(player);
    if (galleryPosition && resident(galleryPosition.x, galleryPosition.y - 1, galleryPosition.z))
      return { kind: 'spore-sanctum', position: galleryPosition };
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
    if (!gallery && position.x === (portal.fromX ?? portal.x - 1) && position.z === (portal.fromZ ?? portal.z) &&
        hit.cell[0] === portal.x && hit.cell[2] === portal.z &&
        hit.cell[1] >= anchor.y && hit.cell[1] <= anchor.y + 2) return { kind: 'spore-gallery', position, cell: hit.cell };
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
  function nameAt(pose) {
    const { x, feet, z, onGround } = pose;
    return sanctum?.nameAt(pose) ?? gallery?.nameAt(pose) ??
      (onGround && x >= anchor.x - 3 && x <= bounds.R + 1 && z >= bounds.F && z <= bounds.B + 1 &&
      Math.abs(feet - anchor.y) <= .1 ? title : null);
  }
  if (generated || surveyed) originalView();
  return Object.freeze({ site, cell, prepareTrial, openTrial, prepareGallery, openGallery, prepareSanctum, openSanctum,
    observe, toggle, nameAt });
}
