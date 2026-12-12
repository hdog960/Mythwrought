import { dungeonGraph14, dungeonRoom14, optionalTransition14 } from '../aetherwilds/dungeon-fourteen.mjs';
import { dungeonGraph15, dungeonRoom15, optionalTransition15 } from '../aetherwilds/dungeon-fifteen.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { mountAetherwildsDungeonReturn } from './aetherwilds-dungeon-return.mjs';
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
const optionalRooms = {
  1: {
    vault: { center: [-1866, -57, -675], rotation: 0, portal: [-1866, -57, -691, 1, 'aw:root-porcelain'],
      turns: [] },
    retreat: { center: [-1866, -57, -642], rotation: 0, portal: [-1866, -57, -660, 0],
      turns: [] },
  },
  2: {
    vault: { center: [-1739, -42, -3386], rotation: 3, portal: [-1782, -44, -3384, 1, 'aw:spore-marble'],
      turns: [[-1781, -3384, -44], [-1765, -3384, -44], [-1764, -3384, -43], [-1764, -3385, -43],
        [-1764, -3386, -42], [-1762, -3386, -40], [-1758, -3386, -40], [-1756, -3386, -42]] },
    retreat: { center: [-1673, -40, -3388], rotation: 3, portal: [-1723, -42, -3386, 0],
      turns: [[-1722, -3386, -42], [-1701, -3386, -42], [-1701, -3391, -42], [-1700, -3391, -41],
        [-1700, -3392, -40], [-1698, -3392, -38], [-1692, -3392, -38], [-1692, -3390, -38],
        [-1692, -3388, -40]] },
  },
  3: {
    vault: { center: [1281, -66, 498], rotation: 1, portal: [1296, -66, 498, 1, 'aw:mire-marble'],
      turns: [] },
    retreat: { center: [1250, -66, 498], rotation: 1, portal: [1267, -66, 498, 0],
      turns: [] },
  },
  4: {
    vault: { center: [-1247, -58, -2106], rotation: 3, portal: [-1264, -55, -2103, 1, 'aw:aurora-brick'],
      turns: [[-1263, -2103, -55], [-1263, -2106, -58]] },
    retreat: { center: [-1214, -58, -2106], rotation: 3, portal: [-1232, -58, -2106, 0],
      turns: [] },
  },
  5: {
    vault: { center: [-491, -66, -2614], rotation: 2, portal: [-491, -66, -2597, 1, 'aw:bone-brick'],
      turns: [] },
    retreat: { center: [-491, -66, -2649], rotation: 2, portal: [-491, -66, -2630, 0],
      turns: [] },
  },
};
const retreatReturns = {
  1: { source: { portal: [-1878, -57, -659], stance: [-1878, -57, -658], wall: 'aw:elder-porcelain' },
    destination: { portal: [-1876, -57, -695], stance: [-1875, -57, -695], wall: 'aw:root-porcelain' },
    turns: [[-1878, -660, -57], [-1878, -662, -57], [-1879, -662, -57], [-1879, -695, -57],
      [-1877, -695, -57]] },
  2: { source: { portal: [-1691, -40, -3385], stance: [-1690, -40, -3385], wall: 'aw:cap-porcelain' },
    destination: { portal: [-1782, -44, -3382], stance: [-1783, -44, -3382], wall: 'aw:spore-marble' },
    turns: [[-1692, -3385, -40], [-1692, -3384, -39], [-1692, -3383, -39], [-1692, -3382, -38],
      [-1694, -3382, -36], [-1698, -3382, -36], [-1703, -3382, -41], [-1717, -3382, -41], [-1723, -3382, -47], [-1750, -3382, -47], [-1758, -3382, -55], [-1770, -3382, -55], [-1781, -3382, -44]] },
  3: { source: { portal: [1266, -66, 484], stance: [1265, -66, 484], wall: 'aw:mist-porcelain' },
    destination: { portal: [1300, -66, 489], stance: [1300, -66, 490], wall: 'aw:mire-marble' },
    turns: [[1267, 484, -66], [1267, 483, -66], [1300, 483, -66], [1300, 488, -66]] },
  4: { source: { portal: [-1231, -58, -2091], stance: [-1230, -58, -2091], wall: 'aw:opal-porcelain' },
    destination: { portal: [-1264, -55, -2096], stance: [-1265, -55, -2096], wall: 'aw:aurora-brick' },
    turns: [[-1232, -2091, -58], [-1232, -2092, -59], [-1233, -2092, -60], [-1233, -2091, -61],
      [-1235, -2091, -63], [-1260, -2091, -63], [-1261, -2091, -62], [-1261, -2092, -61], [-1262, -2092, -60], [-1262, -2093, -59], [-1263, -2093, -58], [-1263, -2096, -55]] },
  5: { source: { portal: [-505, -66, -2631], stance: [-505, -66, -2632], wall: 'aw:titan-porcelain' },
    destination: { portal: [-507, -66, -2593], stance: [-507, -66, -2592], wall: 'aw:bone-brick' },
    turns: [[-505, -2630, -66], [-507, -2630, -68], [-507, -2627, -71], [-507, -2599, -71],
      [-507, -2594, -66]] },
};
export const REGIONAL_COUNCIL_STAGES = Object.freeze(['reservoir', 'council', 'returnGate', 'vault', 'retreat', 'retreatReturn']);
export const REGIONAL_COUNCIL_PREVIOUS = Object.freeze({ council: 'reservoir', returnGate: 'council',
  vault: 'council', retreat: 'vault', retreatReturn: 'retreat' });
export const REGIONAL_RESERVOIR_EDGES = Object.freeze(Object.fromEntries(sites.map(({ biome }) => {
  const edges = [...dungeonGraph14(biome).edges.slice(6), ...dungeonGraph15(biome).edges.slice(12)];
  return [biome, Object.freeze(Object.fromEntries(edges.map((edge, index) => [REGIONAL_COUNCIL_STAGES[index], edge])))];
})));

const opening = [1, 2, 3];
const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]];

export function createAetherwildsRegionalReservoirs(world, prior) {
  const mounted = new Map(), prepared = new Map(), layers = [];
  const rooms = sites.map(spec => ({ ...spec, room: dungeonRoom14(spec.biome, 0),
    council: { ...councilSites[spec.biome], biome: spec.biome, rotation: spec.rotation, room: dungeonRoom14(spec.biome, 1) },
    vault: { ...optionalRooms[spec.biome].vault, biome: spec.biome, room: dungeonRoom15(spec.biome, 2) },
    retreat: { ...optionalRooms[spec.biome].retreat, biome: spec.biome, room: dungeonRoom15(spec.biome, 3) } }));
  const ownerKey = (biome, stage) => biome + ':' + stage;
  function cell(x, y, z) {
    for (const room of layers) {
      const material = room.cell(x, y, z);
      if (material !== undefined) return material;
    }
  }
  const occupied = (x, y, z) => cell(x, y, z) ?? prior(x, y, z);
  function prepare(biome, revision, stage = 'reservoir') {
    const site = rooms.find(site => site.biome === biome), edge = REGIONAL_RESERVOIR_EDGES[biome]?.[stage];
    const preceding = REGIONAL_COUNCIL_PREVIOUS[stage];
    const advance = stage === 'vault' || stage === 'retreat' || stage === 'retreatReturn' ?
      optionalTransition15 : optionalTransition14;
    if (!site || !advance(biome, { ...edge, dimension: DIMENSION, resident: true,
      pending: false, ownerProof: true, revision }) || preceding && !mounted.has(ownerKey(biome, preceding))) return false;
    const id = ownerKey(biome, stage);
    if (!prepared.has(id)) {
      const room = stage === 'returnGate' ? mountAetherwildsDungeonReturn(world, site.council.room, returnSites[biome], occupied) :
        stage === 'retreatReturn' ? mountAetherwildsDungeonReturn(world, site.retreat.room, retreatReturns[biome], occupied) :
          mountAetherwildsBranchRoom(world, stage === 'reservoir' ? site : site[stage], occupied);
      prepared.set(id, room);
    }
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
  function doorAt(site, stage) {
    if (stage === 'returnGate' || stage === 'retreatReturn') {
      const isTrialReturn = stage === 'returnGate';
      const { portal: aim, stance, wall: material } = (isTrialReturn ? returnSites : retreatReturns)[site.biome].source;
      return { aim, stance, name: (isTrialReturn ? site.council : site.retreat).room.name + ' return', material };
    }
    const spec = stage === 'reservoir' ? site : site[stage];
    const [x, y, z, depth, wall, inner] = spec.portal, [dx, dz] = directions[spec.rotation];
    const sx = x - depth * dx, sz = z - depth * dz, aimX = sx + dx, aimZ = sz + dz;
    return { aim: [aimX, y, aimZ], stance: [sx, y, sz], name: spec.room.name,
      material: depth === 2 ? inner : depth === 1 ? wall : world.surface(aimX, aimZ).stone };
  }
  function observe(player, eye, facing, resident, terrain) {
    if (!player?.onGround) return null;
    for (const site of rooms) for (const stage of REGIONAL_COUNCIL_STAGES) {
      const biome = site.biome, preceding = REGIONAL_COUNCIL_PREVIOUS[stage];
      if (mounted.has(ownerKey(biome, stage)) || preceding && !mounted.has(ownerKey(biome, preceding))) continue;
      const { aim: [aimX, aimY, aimZ], stance: [sx, sy, sz], name, material } = doorAt(site, stage);
      if (Math.floor(player.x) !== sx || Math.floor(player.z) !== sz ||
          Math.abs(player.feet - sy - 1) > .06 || terrain.material(terrain.getVisual(aimX, aimY + 1, aimZ))?.id !== material ||
          !resident(sx, sy, sz)) continue;
      const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
        terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
      if (hit && hit.cell[0] === aimX && hit.cell[2] === aimZ && opening.includes(hit.cell[1] - aimY) && resident(...hit.cell))
        return { kind: 'regional-reservoir', biome, name, cell: hit.cell, ...(stage === 'reservoir' ? {} : { stage }) };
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
