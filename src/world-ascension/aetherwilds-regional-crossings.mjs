import { dungeonGraph13, dungeonRoom13, optionalTransition13 } from '../aetherwilds/dungeon-thirteen.mjs';
import { dungeonGraph15, dungeonRoom15, optionalTransition15 } from '../aetherwilds/dungeon-fifteen.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';
import { mountAetherwildsRoom } from './aetherwilds-whisper-bridge.mjs';
import { createAetherwildsDungeonReturn, dungeonCorridorColumns, mountAetherwildsDungeonReturn } from './aetherwilds-dungeon-return.mjs';
import { mountAetherwildsBranchRoom } from './aetherwilds-dungeon-room.mjs';

const placements = [
  { biome: 1, portal: [-1733, -57, -692, 1, 'aw:elder-heartbrick'], center: [-1732, -59, -676],
    turns: [[-1733, -691, -57], [-1733, -690, -58], [-1732, -690, -59]] },
  { biome: 2, portal: [-1735, -46, -3284, -1, 'aw:spore-brick'], center: [-1729, -45, -3300],
    turns: [[-1735, -3285, -46], [-1730, -3285, -46], [-1729, -3285, -45]] },
  { biome: 3, portal: [1341, -64, 507, -1, 'aw:veil-brick'], center: [1341, -64, 494], turns: [] },
  { biome: 4, portal: [-1224, -49, -2032, 1, 'aw:facet-paver'], center: [-1224, -51, -1997], turns: [
    [-1224, -2031, -49], [-1224, -2021, -49], [-1225, -2021, -50], [-1225, -2020, -51], [-1226, -2020, -52],
    [-1226, -2018, -54], [-1226, -2012, -54], [-1226, -2011, -53], [-1224, -2011, -51],
  ] },
  { biome: 5, portal: [-461, -66, -2544, -1, 'aw:giant-bone'], center: [-461, -66, -2559], turns: [] },
];
const archives = {
  1: { center: [-1732, -59, -652], exit: [-1732, -59, -663], turns: [] },
  2: { center: [-1729, -45, -3326], exit: [-1729, -45, -3314], turns: [] },
  3: { center: [1341, -66, 469], exit: [1341, -64, 482], turns: [[1341, 481, -64], [1341, 479, -66]] },
  4: { center: [-1224, -51, -1973], exit: [-1224, -51, -1984], turns: [] },
  5: { center: [-461, -66, -2585], exit: [-461, -66, -2573], turns: [] },
};
const returns = {
  1: { source: [-1742, -59, -661, -1742, -660, 'aw:rootstone-tile'],
    destination: [-1744, -57, -692, -1744, -693, 'aw:elder-heartbrick'],
    turns: [[-1742, -662, -59], [-1744, -662, -59], [-1744, -666, -59], [-1744, -667, -60],
      [-1744, -688, -60], [-1744, -691, -57]] },
  2: { source: [-1740, -45, -3316, -1739, -3316, 'aw:sporestone-tile'],
    destination: [-1742, -46, -3284, -1742, -3283, 'aw:spore-brick'],
    turns: [[-1741, -3316, -45], [-1742, -3316, -45], [-1742, -3304, -45], [-1742, -3302, -43],
      [-1742, -3300, -43], [-1742, -3299, -42], [-1742, -3289, -42], [-1742, -3285, -46]] },
  3: { source: [1329, -66, 477, 1329, 476, 'aw:hauntstone-tile'],
    destination: [1329, -64, 508, 1330, 508, 'aw:veil-brick'],
    turns: [[1329, 478, -66], [1327, 478, -66], [1327, 507, -66], [1328, 507, -65],
      [1328, 508, -64]] },
  4: { source: [-1237, -51, -1982, -1237, -1981, 'aw:prism-marble'],
    destination: [-1239, -49, -2032, -1239, -2033, 'aw:facet-paver'],
    turns: [[-1237, -1983, -51], [-1239, -1983, -51], [-1239, -2014, -51], [-1239, -2016, -53],
      [-1239, -2027, -53], [-1239, -2031, -49]] },
  5: { source: [-475, -66, -2575, -474, -2575, 'aw:goldstone-tile'],
    destination: [-473, -66, -2543, -472, -2543, 'aw:giant-bone'],
    turns: [[-476, -2575, -66], [-477, -2575, -66], [-477, -2544, -66], [-474, -2544, -66],
      [-474, -2543, -66]] },
};
const optionalRooms = {
  1: {
    workshop: { center: [-1741, -59, -630], rotation: 0, portal: [-1741, -59, -642, 1, 'aw:rootstone-tile'],
      turns: [] },
    observatory: { center: [-1740, -59, -604], rotation: 0, portal: [-1741, -59, -619, 0],
      turns: [[-1741, -618, -59], [-1740, -618, -59]] },
  },
  2: {
    workshop: { center: [-1755, -44, -3328], rotation: 1, portal: [-1741, -45, -3327, 1, 'aw:sporestone-tile'],
      turns: [[-1742, -3327, -45], [-1742, -3328, -44]] },
    observatory: { center: [-1843, -51, -3327], rotation: 1, portal: [-1767, -44, -3328, 0],
      turns: [[-1768, -3328, -44], [-1777, -3328, -44], [-1780, -3328, -47], [-1780, -3326, -49],
      [-1781, -3326, -50], [-1786, -3326, -50], [-1791, -3326, -55], [-1825, -3326, -55], [-1828, -3326, -52], [-1828, -3327, -51]] },
  },
  3: {
    workshop: { center: [1317, -66, 467], rotation: 1, portal: [1328, -66, 467, 1, 'aw:hauntstone-tile'],
      turns: [] },
    observatory: { center: [1294, -66, 467], rotation: 1, portal: [1307, -66, 467, 0],
      turns: [] },
  },
  4: {
    workshop: { center: [-1197, -53, -1968], rotation: 3, portal: [-1210, -51, -1970, 1, 'aw:prism-marble'],
      turns: [[-1209, -1970, -51], [-1209, -1968, -53]] },
    observatory: { center: [-1168, -53, -1968], rotation: 3, portal: [-1186, -53, -1968, 0],
      turns: [[-1185, -1968, -53], [-1182, -1968, -53]] },
  },
  5: {
    workshop: { center: [-433, -66, -2576], rotation: 3, portal: [-446, -66, -2576, 1, 'aw:goldstone-tile'],
      turns: [] },
    observatory: { center: [-406, -66, -2576], rotation: 3, portal: [-421, -66, -2576, 0],
      turns: [] },
  },
};
const observatoryReturns = {
  1: { source: { portal: [-1734, -59, -615], stance: [-1734, -59, -614], wall: 'aw:elder-porcelain' },
    destination: { portal: [-1730, -59, -642], stance: [-1730, -59, -643], wall: 'aw:rootstone-tile' },
    turns: [[-1734, -616, -59], [-1734, -618, -59], [-1732, -618, -59], [-1732, -620, -59],
      [-1730, -620, -59], [-1730, -641, -59]] },
  2: { source: { portal: [-1830, -51, -3330], stance: [-1831, -51, -3330], wall: 'aw:cap-porcelain' },
    destination: { portal: [-1741, -45, -3333], stance: [-1740, -45, -3333], wall: 'aw:sporestone-tile' },
    turns: [[-1829, -3330, -51], [-1826, -3330, -54], [-1768, -3330, -54], [-1762, -3330, -60],
      [-1754, -3330, -60], [-1742, -3330, -48], [-1742, -3333, -45]] },
  3: { source: { portal: [1305, -66, 463], stance: [1304, -66, 463], wall: 'aw:mist-porcelain' },
    destination: { portal: [1329, -66, 461], stance: [1329, -66, 462], wall: 'aw:hauntstone-tile' },
    turns: [[1306, 463, -66], [1306, 459, -70], [1307, 459, -71], [1327, 459, -71],
      [1328, 459, -70], [1328, 458, -69], [1329, 458, -68], [1329, 460, -66]] },
  4: { source: { portal: [-1181, -53, -1965], stance: [-1180, -53, -1965], wall: 'aw:opal-porcelain' },
    destination: { portal: [-1213, -51, -1963], stance: [-1213, -51, -1964], wall: 'aw:prism-marble' },
    turns: [[-1182, -1965, -53], [-1185, -1965, -56], [-1185, -1964, -57], [-1186, -1964, -58],
      [-1208, -1964, -58], [-1210, -1964, -56], [-1210, -1963, -55], [-1211, -1963, -54], [-1211, -1962, -53], [-1213, -1962, -51]] },
  5: { source: { portal: [-418, -66, -2584], stance: [-417, -66, -2584], wall: 'aw:titan-porcelain' },
    destination: { portal: [-446, -66, -2591], stance: [-447, -66, -2591], wall: 'aw:goldstone-tile' },
    turns: [[-419, -2584, -66], [-419, -2591, -66], [-445, -2591, -66]] },
};
export const REGIONAL_BRANCH_STAGES = Object.freeze(['crossing', 'archive', 'returnGate', 'workshop', 'observatory', 'observatoryReturn']);
export const REGIONAL_BRANCH_PREVIOUS = Object.freeze({ archive: 'crossing', returnGate: 'archive',
  workshop: 'archive', observatory: 'workshop', observatoryReturn: 'observatory' });
export const REGIONAL_CROSSING_EDGES = Object.freeze(Object.fromEntries(placements.map(({ biome }) => {
  const edges = [...dungeonGraph13(biome).edges.slice(3, 6), ...dungeonGraph15(biome).edges.slice(9, 12)];
  return [biome, Object.freeze(Object.fromEntries(edges.map((edge, index) => [REGIONAL_BRANCH_STAGES[index], edge])))];
})));

const air = 'aw:air', opening = [1, 2, 3];
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const key = (x, y, z) => [x, y, z].join(',');
const column = (x, z) => x + ',' + z;

export function createAetherwildsRegionalCrossings(world, prior) {
  const sites = placements.map(spec => {
    const { biome } = spec, sign = spec.portal[3], archive = archives[biome];
    return { ...spec, room: dungeonRoom13(biome, 0),
      archive: { ...archive, biome, room: dungeonRoom13(biome, 1), portal: [...archive.exit, sign] },
      workshop: { ...optionalRooms[biome].workshop, biome, room: dungeonRoom15(biome, 0) },
      observatory: { ...optionalRooms[biome].observatory, biome, room: dungeonRoom15(biome, 1) } };
  });
  const mounted = new Map(), prepared = new Map(), layers = [];
  const arrival = world.arrival();
  const ownerKey = (biome, stage) => biome + ':' + stage;
  function cell(x, y, z) {
    for (const room of layers) {
      const material = room.cell(x, y, z);
      if (material !== undefined) return material;
    }
  }
  const occupied = (x, y, z) => cell(x, y, z) ?? prior(x, y, z);
  function mount({ biome, portal, room, center, turns }) {
    const [gateX, gateY, gateZ, sign, wall] = portal, [cx, floor, cz] = center;
    const base = world.surface(gateX, gateZ + sign).stone;
    const validPortal = wall ? opening.every(dy => occupied(gateX, gateY + dy, gateZ) === wall &&
      occupied(gateX, gateY + dy, gateZ - sign) === air) :
      opening.every(dy => occupied(gateX, gateY + dy, gateZ) === air && world.cell(gateX, gateY + dy, gateZ + sign) === base);
    if (!validPortal) throw Error(room.name + ' requires the sealed original portal');
    const authoredRoof = Math.max(...room.cells.map(point => point.y));
    const width = Math.max(...room.cells.map(point => Math.abs(point.x)));
    const [entry, exit] = room.entrances.map(point => cz + sign * point.z);
    const route = dungeonCorridorColumns(turns), first = route[0] ?? [cx, entry, floor];
    const last = route.at(-1) ?? [gateX, gateZ, gateY];
    if (first[0] !== gateX || first[1] !== gateZ + sign || first[2] !== gateY ||
        last[0] !== cx || last[1] !== entry - sign || last[2] !== floor)
      throw Error(room.name + ' requires connected original source portals');
    const shell = allocation17()[biome].ids.at(-1), materials = new Map();
    const put = (x, y, z, material) => materials.set(key(x, y, z), { x, y, z, material });
    function requireNatural(x, z, ground, top) {
      if (protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x, z, floor: ground, top }))
        throw Error(room.name + ' conflicts with protected terrain at ' + column(x, z));
      for (let y = ground; y <= top; y++) if (occupied(x, y, z) !== undefined)
        throw Error(room.name + ' overlaps an original room at ' + key(x, y, z));
    }
    mountAetherwildsRoom(room, { x: cx, y: floor, z: cz }, authoredRoof,
      (x, z, top) => requireNatural(x, z, floor, top), put, sign === 1 ? 0 : 2);
    const path = new Set(route.map(([x, z]) => column(x, z)));
    for (const [x, z, y] of route) {
      requireNatural(x, z, y, y + 5);
      for (let dy = 0; dy <= 5; dy++) put(x, y + dy, z, dy === 0 || dy === 5 ? shell : air);
      for (const [dx, dz] of neighbors) {
        const X = x + dx, Z = z + dz;
        if (path.has(column(X, Z)) || materials.has(key(X, floor, Z)) || X === gateX && Z === gateZ) continue;
        for (let dy = 1; dy <= 4; dy++) {
          const Y = y + dy, existing = occupied(X, Y, Z);
          if (existing !== undefined && existing !== air || world.cell(X, Y, Z) === world.surface(X, Z).stone) continue;
          requireNatural(X, Z, y, y + 5);
          put(X, Y, Z, shell);
        }
      }
    }
    if (wall) for (const dy of opening) put(gateX, gateY + dy, gateZ, air);
    const minX = Math.min(cx - width, gateX, ...route.map(point => point[0] - 1));
    const maxX = Math.max(cx + width, gateX, ...route.map(point => point[0] + 1));
    const minY = Math.min(floor, gateY, ...route.map(point => point[2]));
    const maxY = Math.max(floor + authoredRoof, gateY + 3, ...route.map(point => point[2] + 5));
    const minZ = Math.min(entry, exit, gateZ, ...route.map(point => point[1] - 1));
    const maxZ = Math.max(entry, exit, gateZ, ...route.map(point => point[1] + 1));
    return Object.freeze({ changed: [...materials.values()].map(({ x, y, z }) => [x, y, z]),
      cell(x, y, z) {
        if (x < minX || x > maxX || y < minY || y > maxY || z < minZ || z > maxZ) return undefined;
        return materials.get(key(x, y, z))?.material;
      },
      nameAt({ x, feet, z, onGround }) {
        return onGround && z >= Math.min(entry, exit) && z < Math.max(entry, exit) + 1 &&
          Math.abs(feet - floor - 1) <= .1 && materials.has(key(Math.floor(x), floor, Math.floor(z))) ? room.name : null;
      },
    });
  }
  function mountReturn({ biome, archive }) {
    const { source, destination, turns } = returns[biome];
    const exactPortal = ([x, y, z, fromX, fromZ, wall]) => opening.every(dy =>
      occupied(x, y + dy, z) === wall && occupied(fromX, y + dy, fromZ) === air);
    if (!exactPortal(source) || !exactPortal(destination))
      throw Error(archive.room.name + ' requires the original archive and gallery return portals');
    return createAetherwildsDungeonReturn(world, { room: archive.room, name: archive.room.name + ' return passage',
      portal: { x: source[0], z: source[2] }, exit: { x: destination[0], z: destination[2] }, turns, occupied });
  }
  function prepare(biome, revision, stage = 'crossing') {
    const site = sites.find(site => site.biome === biome), edge = REGIONAL_CROSSING_EDGES[biome]?.[stage];
    const preceding = REGIONAL_BRANCH_PREVIOUS[stage];
    const optionalRoom = stage === 'workshop' || stage === 'observatory';
    const advance = optionalRoom || stage === 'observatoryReturn' ? optionalTransition15 : optionalTransition13;
    if (!site || !advance(biome, { ...edge, dimension: DIMENSION, resident: true,
      pending: false, ownerProof: true, revision }) || preceding && !mounted.has(ownerKey(biome, preceding))) return false;
    const id = ownerKey(biome, stage);
    if (!prepared.has(id)) prepared.set(id, optionalRoom ? mountAetherwildsBranchRoom(world, site[stage], occupied) :
      stage === 'observatoryReturn' ? mountAetherwildsDungeonReturn(world, site.observatory.room, observatoryReturns[biome], occupied) :
      stage === 'returnGate' ? mountReturn(site) : mount(stage === 'crossing' ? site : site.archive));
    return true;
  }
  function open(biome, revision, stage = 'crossing') {
    const id = ownerKey(biome, stage);
    if (mounted.has(id)) return [];
    if (!prepare(biome, revision, stage)) throw Error('Original regional branch cannot open');
    const room = prepared.get(id);
    mounted.set(id, room);
    layers.unshift(room);
    return room.changed;
  }
  function doorAt(site, stage) {
    const [gateX, gateY, gateZ, sign, material] = site.portal;
    if (stage === 'crossing')
      return { wall: [gateX, gateY, gateZ], stance: [gateX, gateY, gateZ - sign], name: site.room.name, material };
    if (stage === 'archive') {
      const [x, y, z] = site.archive.exit;
      return { wall: [x, y, z + sign], stance: [x, y, z], name: site.archive.room.name,
        material: world.surface(x, z + sign).stone };
    }
    if (stage === 'returnGate') {
      const [x, y, z, sx, sz, material] = returns[site.biome].source;
      return { wall: [x, y, z], stance: [sx, y, sz], name: site.archive.room.name + ' return', material };
    }
    if (stage === 'observatoryReturn') {
      const { portal: wall, stance, wall: material } = observatoryReturns[site.biome].source;
      return { wall, stance, name: site.observatory.room.name + ' return', material };
    }
    const room = site[stage], [x, y, z, depth, shell] = room.portal, [dx, dz] = directions[room.rotation];
    const sx = x - depth * dx, sz = z - depth * dz;
    return { wall: [sx + dx, y, sz + dz], stance: [sx, y, sz], name: room.room.name,
      material: depth ? shell : world.surface(x + dx, z + dz).stone };
  }
  function observe(player, eye, facing, resident, terrain) {
    if (!player?.onGround) return null;
    const px = Math.floor(player.x), pz = Math.floor(player.z);
    for (const site of sites) for (const stage of REGIONAL_BRANCH_STAGES) {
      const biome = site.biome, preceding = REGIONAL_BRANCH_PREVIOUS[stage];
      if (mounted.has(ownerKey(biome, stage)) || preceding && !mounted.has(ownerKey(biome, preceding))) continue;
      const { wall: [x, y, z], stance: [sx, sy, sz], name, material } = doorAt(site, stage);
      if (px !== sx || pz !== sz || Math.abs(player.feet - sy - 1) > .06 || !resident(sx, sy, sz) ||
          terrain.material(terrain.getVisual(x, y + 1, z))?.id !== material) continue;
      const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
        terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
      if (hit && hit.cell[0] === x && hit.cell[2] === z && opening.includes(hit.cell[1] - y) && resident(...hit.cell))
        return { kind: 'regional-crossing', biome, name, cell: hit.cell, ...(stage === 'crossing' ? {} : { stage }) };
    }
    return null;
  }
  function restore(records, revision) {
    const changed = [];
    for (const [biome, record] of Object.entries(records)) {
      for (const stage of REGIONAL_BRANCH_STAGES) {
        if (record[stage]) changed.push(...open(Number(biome), revision, stage));
      }
    }
    return changed;
  }
  return Object.freeze({ prepare, open, observe, cell, restore,
    nameAt(pose) {
      for (const room of layers) {
        const name = room.nameAt(pose);
        if (name) return name;
      }
      return null;
    },
  });
}
