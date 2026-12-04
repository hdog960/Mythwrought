import { dungeonGraph14, dungeonRoom14, optionalTransition14 } from '../aetherwilds/dungeon-fourteen.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { createAetherwildsDungeonReturn } from './aetherwilds-dungeon-return.mjs';
import { mountAetherwildsBranchRoom } from './aetherwilds-dungeon-room.mjs';

const sites = [
  { biome: 1, portal: [-1805, -57, -704, 1, 'aw:sap-flecked-tile'], rotation: 1, center: [-1843, -57, -704], turns: [
    [-1806, -704, -57], [-1819, -704, -57], [-1821, -704, -59], [-1822, -704, -59], [-1823, -704, -60],
    [-1826, -704, -60], [-1829, -704, -57],
  ] },
  { biome: 2, portal: [-1788, -46, -3282, 2, 'aw:mold-flecked-tile', 'aw:spore-brick'], rotation: 2, center: [-1793, -44, -3321],
    turns: [[-1788, -3283, -46], [-1788, -3291, -46], [-1788, -3292, -45], [-1785, -3292, -45], [-1785, -3294, -43],
      [-1784, -3294, -43], [-1784, -3306, -43], [-1792, -3306, -43], [-1793, -3306, -44]] },
  { biome: 3, portal: [1314, -64, 533, 2, 'aw:ash-flecked-tile', 'aw:veil-brick'], rotation: 2, center: [1314, -64, 520], turns: [] },
  { biome: 4, portal: [-1273, -49, -2060, 2, 'aw:opal-flecked-tile', 'aw:facet-paver'], rotation: 2, center: [-1279, -55, -2075],
    turns: [[-1273, -2061, -49], [-1279, -2061, -55]] },
  { biome: 5, portal: [-493, -66, -2542, 2, 'aw:sand-flecked-tile', 'aw:giant-bone'], rotation: 2, center: [-493, -66, -2557], turns: [] },
];
const councilSites = {
  1: { center: [-1868, -57, -704], portal: [-1856, -57, -704, 0], turns: [] },
  2: { center: [-1795, -44, -3379], portal: [-1793, -44, -3335, 0], turns: [[-1793, -3336, -44], [-1793, -3366, -44], [-1795, -3366, -44]] },
  3: { center: [1311, -66, 496], portal: [1314, -64, 508, 0], turns: [[1314, 507, -64], [1313, 507, -64], [1311, 507, -66]] },
  4: { center: [-1279, -55, -2100], portal: [-1279, -55, -2088, 0], turns: [] },
  5: { center: [-494, -66, -2585], portal: [-493, -66, -2571, 0], turns: [[-493, -2572, -66], [-494, -2572, -66]] },
};
const returnSites = {
  1: { source: { portal: [-1860, -57, -695], stance: [-1861, -57, -695], wall: 'aw:root-porcelain' },
    destination: { portal: [-1805, -57, -694], stance: [-1804, -57, -694], wall: 'aw:sap-flecked-tile' },
    turns: [[-1859, -695, -57], [-1857, -695, -59], [-1857, -694, -60], [-1855, -694, -62],
      [-1811, -694, -62], [-1806, -694, -57]] },
  2: { source: { portal: [-1791, -44, -3368], stance: [-1791, -44, -3369], wall: 'aw:spore-marble' },
    destination: { portal: [-1791, -46, -3282], stance: [-1791, -46, -3281], wall: 'aw:mold-flecked-tile' },
    turns: [[-1791, -3367, -44], [-1791, -3340, -44], [-1791, -3335, -49], [-1791, -3304, -49],
      [-1791, -3297, -56], [-1791, -3293, -56], [-1791, -3283, -46]] },
  3: { source: { portal: [1300, -66, 503], stance: [1300, -66, 502], wall: 'aw:mire-marble' },
    destination: { portal: [1300, -64, 533], stance: [1300, -64, 534], wall: 'aw:ash-flecked-tile' },
    turns: [[1300, 504, -66], [1300, 530, -66], [1300, 532, -64]] },
  4: { source: { portal: [-1268, -55, -2092], stance: [-1268, -55, -2093], wall: 'aw:aurora-brick' },
    destination: { portal: [-1264, -49, -2060], stance: [-1264, -49, -2058], wall: 'aw:opal-flecked-tile', inner: [-1264, -49, -2059, 'aw:facet-paver'] },
    turns: [[-1268, -2091, -55], [-1264, -2091, -55], [-1264, -2067, -55], [-1264, -2061, -49]] },
  5: { source: { portal: [-491, -66, -2573], stance: [-491, -66, -2574], wall: 'aw:bone-brick' },
    destination: { portal: [-485, -66, -2514], stance: [-485, -66, -2516], wall: 'aw:sand-flecked-tile', inner: [-485, -66, -2515, 'aw:giant-bone'] },
    turns: [[-491, -2572, -66], [-490, -2572, -67], [-490, -2573, -68], [-489, -2573, -69],
      [-489, -2571, -71], [-489, -2514, -71], [-489, -2513, -70], [-485, -2513, -66]] },
};
export const REGIONAL_COUNCIL_STAGES = Object.freeze(['reservoir', 'council', 'returnGate']);
export const REGIONAL_RESERVOIR_EDGES = Object.freeze(Object.fromEntries(sites.map(({ biome }) =>
  [biome, Object.freeze(Object.fromEntries(dungeonGraph14(biome).edges.slice(6).map((edge, index) =>
    [REGIONAL_COUNCIL_STAGES[index], edge])))])));

const air = 'aw:air', opening = [1, 2, 3];
const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]];

export function createAetherwildsRegionalReservoirs(world, prior) {
  const mounted = new Map(), prepared = new Map(), layers = [];
  const rooms = sites.map(spec => ({ ...spec, room: dungeonRoom14(spec.biome, 0),
    council: { ...councilSites[spec.biome], biome: spec.biome, rotation: spec.rotation, room: dungeonRoom14(spec.biome, 1) } }));
  const ownerKey = (biome, stage) => biome + ':' + stage;
  function cell(x, y, z) {
    for (const room of layers) {
      const material = room.cell(x, y, z);
      if (material !== undefined) return material;
    }
  }
  const occupied = (x, y, z) => cell(x, y, z) ?? prior(x, y, z);
  function mountReturn({ biome, council }) {
    const { source, destination, turns } = returnSites[biome];
    const exactPortal = ({ portal: [x, y, z], stance: [sx, sy, sz], wall, inner }) =>
      opening.every(dy => occupied(x, y + dy, z) === wall && occupied(sx, sy + dy, sz) === air &&
        (!inner || occupied(inner[0], inner[1] + dy, inner[2]) === inner[3]));
    if (!exactPortal(source) || !exactPortal(destination))
      throw Error(council.room.name + ' requires the original council and trial return walls');
    const portal = { x: source.portal[0], z: source.portal[2] };
    const exit = { x: destination.portal[0], z: destination.portal[2],
      ...(destination.inner ? { inner: { x: destination.inner[0], z: destination.inner[2] } } : {}) };
    return createAetherwildsDungeonReturn(world, { room: council.room, name: council.room.name + ' return passage',
      portal, exit, turns, occupied });
  }
  function prepare(biome, revision, stage = 'reservoir') {
    const site = rooms.find(site => site.biome === biome), edge = REGIONAL_RESERVOIR_EDGES[biome]?.[stage];
    const preceding = REGIONAL_COUNCIL_STAGES[REGIONAL_COUNCIL_STAGES.indexOf(stage) - 1];
    if (!site || !optionalTransition14(biome, { ...edge, dimension: DIMENSION, resident: true,
      pending: false, ownerProof: true, revision }) || preceding && !mounted.has(ownerKey(biome, preceding))) return false;
    const id = ownerKey(biome, stage);
    if (!prepared.has(id)) prepared.set(id, stage === 'returnGate' ? mountReturn(site) : mountAetherwildsBranchRoom(world, stage === 'reservoir' ? site : site.council, occupied));
    return true;
  }
  function open(biome, revision, stage = 'reservoir') {
    const id = ownerKey(biome, stage);
    if (mounted.has(id)) return [];
    if (!prepare(biome, revision, stage)) throw Error('Original regional council branch cannot open');
    const room = prepared.get(id);
    mounted.set(id, room);
    layers.unshift(room);
    return room.changed;
  }
  function observe(player, eye, facing, resident, terrain) {
    if (!player?.onGround) return null;
    for (const { biome, room, portal, rotation, council } of rooms) {
      const stage = REGIONAL_COUNCIL_STAGES.find(stage => !mounted.has(ownerKey(biome, stage)));
      if (!stage) continue;
      const [dx, dz] = directions[rotation];
      const [x, y, z, depth, wall, inner] = stage === 'council' ? council.portal : portal;
      const source = stage === 'returnGate' ? returnSites[biome].source : null;
      const [sx, sy, sz] = source?.stance ?? [x - depth * dx, y, z - depth * dz];
      const [aimX, aimY, aimZ] = source?.portal ?? [sx + dx, y, sz + dz];
      const material = source?.wall ?? (depth === 2 ? inner : depth === 1 ? wall : world.surface(aimX, aimZ).stone);
      if (Math.floor(player.x) !== sx || Math.floor(player.z) !== sz ||
          Math.abs(player.feet - sy - 1) > .06 || terrain.material(terrain.getVisual(aimX, aimY + 1, aimZ))?.id !== material ||
          !resident(sx, sy, sz)) continue;
      const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
        terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
      if (hit && hit.cell[0] === aimX && hit.cell[2] === aimZ && opening.includes(hit.cell[1] - aimY) && resident(...hit.cell)) {
        const name = stage === 'reservoir' ? room.name : council.room.name + (stage === 'returnGate' ? ' return' : '');
        return { kind: 'regional-reservoir', biome, name, cell: hit.cell, ...(stage === 'reservoir' ? {} : { stage }) };
      }
    }
    return null;
  }
  function restore(records, revision) {
    const changed = [];
    for (const [biome, record] of Object.entries(records)) {
      for (const stage of REGIONAL_COUNCIL_STAGES) {
        if (record[stage]) changed.push(...open(Number(biome), revision, stage));
      }
    }
    return changed;
  }
  return Object.freeze({ prepare, open, observe, restore, cell,
    nameAt(pose) {
      for (const room of layers) {
        const name = room.nameAt(pose);
        if (name) return name;
      }
      return null;
    },
  });
}
