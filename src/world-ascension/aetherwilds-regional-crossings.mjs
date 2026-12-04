import { dungeonGraph13, dungeonRoom13, optionalTransition13 } from '../aetherwilds/dungeon-thirteen.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';
import { mountAetherwildsRoom } from './aetherwilds-whisper-bridge.mjs';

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
export const REGIONAL_CROSSING_EDGES = Object.freeze(Object.fromEntries(placements.map(({ biome }) =>
  [biome, dungeonGraph13(biome).edges.find(edge => edge.gate === 'crossing-admission')])));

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
  const sites = placements.map(spec => ({ ...spec, room: dungeonRoom13(spec.biome, 0) }));
  const mounted = new Map(), prepared = new Map();
  const arrival = world.arrival();
  function mount({ biome, portal, room, center, turns }) {
    const [gateX, gateY, gateZ, sign, wall] = portal, [cx, floor, cz] = center;
    if (opening.some(dy => prior(gateX, gateY + dy, gateZ) !== wall || prior(gateX, gateY + dy, gateZ - sign) !== air))
      throw Error(room.name + ' requires the original gallery wall and passage');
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
      for (let y = ground; y <= top; y++) if (prior(x, y, z) !== undefined)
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
          const Y = y + dy, existing = prior(X, Y, Z);
          if (existing !== undefined && existing !== air || world.cell(X, Y, Z) === world.surface(X, Z).stone) continue;
          requireNatural(X, Z, y, y + 5);
          put(X, Y, Z, shell);
        }
      }
    }
    for (const dy of opening) put(gateX, gateY + dy, gateZ, air);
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
  function prepare(biome, revision) {
    const site = sites.find(site => site.biome === biome), edge = REGIONAL_CROSSING_EDGES[biome];
    if (!site || !optionalTransition13(biome, { ...edge, dimension: DIMENSION, resident: true,
      pending: false, ownerProof: true, revision })) return false;
    if (!prepared.has(biome)) prepared.set(biome, mount(site));
    return true;
  }
  function open(biome, revision) {
    if (mounted.has(biome)) return [];
    if (!prepare(biome, revision)) throw Error('Original regional crossing cannot open');
    const room = prepared.get(biome);
    mounted.set(biome, room);
    return room.changed;
  }
  function observe(player, eye, facing, resident, terrain) {
    if (!player?.onGround) return null;
    for (const { biome, portal: [x, floor, z, sign, wall], room } of sites) {
      if (mounted.has(biome) || Math.floor(player.x) !== x || Math.floor(player.z) !== z - sign ||
          Math.abs(player.feet - floor - 1) > .06 || prior(x, floor + 1, z) !== wall ||
          !resident(x, floor, z - sign)) continue;
      const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
        terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
      if (hit && hit.cell[0] === x && hit.cell[2] === z && opening.includes(hit.cell[1] - floor) && resident(...hit.cell))
        return { kind: 'regional-crossing', biome, name: room.name, cell: hit.cell };
    }
    return null;
  }
  return Object.freeze({ prepare, open, observe,
    cell(x, y, z) {
      for (const room of mounted.values()) {
        const material = room.cell(x, y, z);
        if (material !== undefined) return material;
      }
    },
    nameAt(pose) {
      for (const room of mounted.values()) {
        const name = room.nameAt(pose);
        if (name) return name;
      }
      return null;
    },
  });
}
