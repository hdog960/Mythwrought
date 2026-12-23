import { dungeonAdvance12, dungeonGraph12, dungeonRoom12 } from '../aetherwilds/dungeons-twelve.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { undergroundDeviceStep27, undergroundPuzzle27 } from '../aetherwilds/regional-underground-twentyseven.mjs';
import { diagnoseUnderground25 } from '../aetherwilds/underground-admission-twentyfive.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { createAetherwildsRegionalRoom } from './aetherwilds-regional-rooms.mjs';

const regions = {
  shadow: { biome: 3, anchor: [1269, -63, 545], extent: [1270, 1327, 533, 557, -64, -56] },
  facet: { biome: 4, anchor: [-1309, -48, -2047], extent: [-1308, -1257, -2060, -2034, -49, -39] },
  counterweight: { biome: 5, anchor: [-520, -65, -2528], extent: [-519, -474, -2542, -2514, -66, -58] },
};
function regionalTrialDefinition({ biome, anchor }, sourceSeed) {
  const [edge, galleryEdge, sanctumEdge] = dungeonGraph12(biome).edges;
  return Object.freeze({ biome, site: 'aw:underground25:entry-trial:' + sourceSeed + ':' + anchor.join(':') + ':3',
    edge, galleryEdge, sanctumEdge });
}

export const REGIONAL_TRIALS = Object.freeze(Object.fromEntries(Object.entries(regions).map(([region, config]) =>
  [region, regionalTrialDefinition(config, 2082165618)])));
const boundKeys = ['L', 'R', 'F', 'B', 'minY', 'maxY'];
const matches = (cell, p) => cell[0] === p.x && cell[1] === p.y && cell[2] === p.z;

export function createAetherwildsRegionalTrials(composed, { configurations = regions, roomLayouts } = {}) {
  function createTrial(region, configuration) {
    const { biome, anchor, extent } = configuration;
    const definition = regionalTrialDefinition(configuration, composed.metadata.seed);
    const [anchorX, anchorY, anchorZ] = anchor, [left, right, front, back, floor, roof] = extent;
    const { site, edge, galleryEdge, sanctumEdge } = definition, title = dungeonRoom12(biome, 1).name;
    let view, prepared, gallery, preparedGallery, sanctum, preparedSanctum;
    function originalView() {
      if (view) return view;
      const { plan } = diagnoseUnderground25(composed, anchorX, anchorY, anchorZ,
        { experimental: true, kind: 'entry-trial', rotation: 3 });
      if (plan?.id !== site || boundKeys.some((key, index) => plan.bounds[key] !== extent[index]))
        throw Error(title + ' failed protected placement');
      view = undergroundPuzzle27(composed, plan, { experimental: true });
      if (!view) throw Error(title + ' is unavailable');
      return view;
    }
    function cell(x, y, z) {
      const successor = sanctum?.cell(x, y, z) ?? gallery?.cell(x, y, z);
      if (successor !== undefined) return successor;
      if (x < left || x > right || z < front || z > back || y < floor || y > roof) return undefined;
      return originalView().cell(x, y, z);
    }
    function prepareTrial() {
      prepared ??= undergroundPuzzle27(composed, originalView().plan, { experimental: true, open: true });
      return Boolean(prepared);
    }
    function openTrial() {
      if (view?.open) return [];
      if (!prepareTrial()) throw Error(title + ' gate cannot open');
      view = prepared;
      return view.gate.map(({ x, y, z }) => [x, y, z]);
    }
    function prepareGallery(puzzle, revision) {
      if (!view?.open || puzzle?.complete !== true || !dungeonAdvance12(biome, { ...galleryEdge,
        dimension: DIMENSION, resident: true, pending: false, revision,
        ownerProof: puzzle.result === 'request-owner-puzzle-verification' })) return false;
      preparedGallery ??= createAetherwildsRegionalRoom(composed, region, biome, 'gallery',
        { exit: right, floor, z: anchorZ, cell }, roomLayouts);
      return true;
    }
    function openGallery(puzzle, revision) {
      if (gallery) return [];
      if (!prepareGallery(puzzle, revision)) throw Error(title + ' gallery cannot open');
      gallery = preparedGallery;
      return gallery.changed;
    }
    function prepareSanctum(revision) {
      if (!gallery || !dungeonAdvance12(biome, { ...sanctumEdge, dimension: DIMENSION, resident: true,
        pending: false, revision, ownerProof: true })) return false;
      preparedSanctum ??= createAetherwildsRegionalRoom(composed, region, biome, 'sanctum', gallery, roomLayouts);
      return true;
    }
    function openSanctum(revision) {
      if (sanctum) return [];
      if (!prepareSanctum(revision)) throw Error(title + ' sanctum cannot open');
      sanctum = preparedSanctum;
      return sanctum.changed;
    }
    function contains({ x, feet, z }) {
      return x >= anchorX && x < right + 1 && z >= front && z < back + 1 &&
        feet >= anchorY - .06 && feet < roof;
    }
    function observe(player, eye, facing, resident, terrain, state) {
      const galleryPosition = player && !sanctum && gallery?.observe(player);
      if (galleryPosition && resident(galleryPosition.x, galleryPosition.y - 1, galleryPosition.z))
        return { kind: 'regional-sanctum', region, position: galleryPosition };
      if (!player?.onGround || !contains(player) || Math.abs(player.feet - anchorY) > .06) return null;
      const position = { x: Math.floor(player.x), y: anchorY, z: Math.floor(player.z) };
      if (!resident(position.x, position.y - 1, position.z)) return null;
      const current = originalView();
      const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
        terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
      if (!hit || !resident(...hit.cell)) return null;
      if (!current.open) return position.x < current.gate[0].x && current.gate.some(point => matches(hit.cell, point)) ?
        { kind: 'regional-entry', region, position, cell: hit.cell } : null;
      if (state?.complete) {
        return !gallery && position.x === right - 1 && position.z === anchorZ && hit.cell[0] === right &&
          hit.cell[2] === anchorZ && hit.cell[1] >= anchorY && hit.cell[1] <= anchorY + 2 ?
          { kind: 'regional-gallery', region, position, cell: hit.cell } : null;
      }
      if (!state) return null;
      const ordinal = current.devices.findIndex(device => matches(hit.cell, device.interaction) &&
        matches([position.x, position.y, position.z], device.approach));
      if (ordinal < 0) return null;
      const target = { kind: 'regional-device', region, ordinal, position, cell: hit.cell };
      if (region !== 'counterweight') return target;
      const device = current.devices[ordinal], used = state.values[ordinal];
      if (used >= 2) return null;
      // Each balance device has two original unit weight tiles flanking its center.
      const weight = [device.interaction.x + (used === 0 ? -1 : 1), device.interaction.y, device.interaction.z];
      const block = device.cells.find(cell => matches(weight, cell));
      return block && resident(...weight) && terrain.material(terrain.getVisual(...weight))?.id === block.material ?
        { ...target, weight } : null;
    }
    function step(puzzle, target, tick) {
      const device = view?.open && view.devices[target.ordinal];
      if (!device || !matches(target.cell, device.interaction)) return null;
      const weight = target.weight && target.weight[0] === device.interaction.x + (puzzle.values[target.ordinal] === 0 ? -1 : 1) &&
        device.cells.find(cell => matches(target.weight, cell));
      return undergroundDeviceStep27(view, puzzle, { device: device.id, position: target.position,
        hit: device.interaction, action: device.action, expectedRevision: puzzle.revision, tick,
        weightObserved: Boolean(weight), weight: weight ? 1 : null,
        dimension: DIMENSION, room: edge.to, resident: true, pending: false });
    }
    return Object.freeze({ definition, cell, prepareTrial, openTrial, prepareGallery, openGallery, prepareSanctum, openSanctum,
      observe, step, contains,
      nameAt: player => sanctum?.nameAt(player) ?? gallery?.nameAt(player) ??
        (player.onGround && contains(player) && Math.abs(player.feet - anchorY) <= .1 ? title : null) });
  }
  const trials = Object.freeze(Object.fromEntries(Object.entries(configurations).map(([region, spec]) => [region, createTrial(region, spec)])));
  const entries = Object.entries(trials);
  return Object.freeze({ trials,
    cell: (x, y, z) => trials.shadow?.cell(x, y, z) ?? trials.facet?.cell(x, y, z) ?? trials.counterweight?.cell(x, y, z),
    nameAt: pose => trials.shadow?.nameAt(pose) ?? trials.facet?.nameAt(pose) ?? trials.counterweight?.nameAt(pose),
    observe: (pose, eye, facing, resident, terrain, state = {}) => {
      for (const [region, trial] of entries) {
        const target = trial.observe(pose, eye, facing, resident, terrain, state[region]?.puzzle);
        if (target) return target;
      }
      return null;
    },
  });
}
