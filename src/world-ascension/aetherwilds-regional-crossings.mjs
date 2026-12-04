import { dungeonGraph13, dungeonRoom13, optionalTransition13 } from '../aetherwilds/dungeon-thirteen.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';
import { mountAetherwildsRoom } from './aetherwilds-whisper-bridge.mjs';
import { createAetherwildsDungeonReturn } from './aetherwilds-dungeon-return.mjs';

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
export const REGIONAL_BRANCH_STAGES = Object.freeze(['crossing', 'archive', 'returnGate']);
export const REGIONAL_CROSSING_EDGES = Object.freeze(Object.fromEntries(placements.map(({ biome }) =>
  [biome, Object.freeze(Object.fromEntries(dungeonGraph13(biome).edges.slice(3).map((edge, index) =>
    [REGIONAL_BRANCH_STAGES[index], edge])))])));

const air = 'aw:air', opening = [1, 2, 3];
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, y, z) => [x, y, z].join(',');
const column = (x, z) => x + ',' + z;

function corridorColumns(turns) {
  if (turns.length === 0) return [];
  const path = [turns[0]];
  for (let i = 1; i < turns.length; i++) {
    const [fromX, fromZ, fromY] = turns[i - 1], [toX, toZ, toY] = turns[i];
    const distance = Math.abs(toX - fromX) + Math.abs(toZ - fromZ);
    for (let step = 1; step <= distance; step++) path.push([
      fromX + Math.sign(toX - fromX) * step, fromZ + Math.sign(toZ - fromZ) * step,
      fromY + (toY - fromY) * step / distance,
    ]);
  }
  return path;
}

export function createAetherwildsRegionalCrossings(world, prior) {
  const sites = placements.map(spec => {
    const { biome } = spec, sign = spec.portal[3], archive = archives[biome];
    return { ...spec, room: dungeonRoom13(biome, 0),
      archive: { ...archive, biome, room: dungeonRoom13(biome, 1), portal: [...archive.exit, sign] } };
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
    const route = corridorColumns(turns), first = route[0] ?? [cx, entry, floor];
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
    const preceding = REGIONAL_BRANCH_STAGES[REGIONAL_BRANCH_STAGES.indexOf(stage) - 1];
    if (!site || !optionalTransition13(biome, { ...edge, dimension: DIMENSION, resident: true,
      pending: false, ownerProof: true, revision }) || preceding && !mounted.has(ownerKey(biome, preceding))) return false;
    const id = ownerKey(biome, stage);
    if (!prepared.has(id)) prepared.set(id, stage === 'returnGate' ? mountReturn(site) :
      mount(stage === 'crossing' ? site : site.archive));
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
  function observe(player, eye, facing, resident, terrain) {
    if (!player?.onGround) return null;
    for (const { biome, room, portal, archive } of sites) {
      const stage = REGIONAL_BRANCH_STAGES.find(stage => !mounted.has(ownerKey(biome, stage)));
      if (!stage) continue;
      const [X, Y, Z, sign, wall] = portal, [ax, ay, az] = archive.exit;
      const [x, floor, z, fromX, fromZ, expectedWall] = stage === 'crossing' ? [X, Y, Z, X, Z - sign, wall] :
        stage === 'archive' ? [ax, ay, az + sign, ax, az, world.surface(ax, az + sign).stone] : returns[biome].source;
      if (Math.floor(player.x) !== fromX || Math.floor(player.z) !== fromZ ||
          Math.abs(player.feet - floor - 1) > .06 || terrain.material(terrain.getVisual(x, floor + 1, z))?.id !== expectedWall ||
          !resident(fromX, floor, fromZ)) continue;
      const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
        terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
      if (hit && hit.cell[0] === x && hit.cell[2] === z && opening.includes(hit.cell[1] - floor) && resident(...hit.cell)) {
        const name = stage === 'crossing' ? room.name : archive.room.name + (stage === 'returnGate' ? ' return' : '');
        return { kind: 'regional-crossing', biome, name, cell: hit.cell, ...(stage === 'crossing' ? {} : { stage }) };
      }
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
