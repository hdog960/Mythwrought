import { dungeonGraph14, dungeonRoom14, optionalTransition14 } from '../aetherwilds/dungeon-fourteen.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { editableDungeonColumn, dungeonCorridorColumns } from './aetherwilds-dungeon-return.mjs';
import { mountAetherwildsRoom } from './aetherwilds-whisper-bridge.mjs';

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
export const REGIONAL_RESERVOIR_EDGES = Object.freeze(Object.fromEntries(sites.map(({ biome }) =>
  [biome, Object.freeze({ reservoir: dungeonGraph14(biome).edges.find(edge => edge.gate === 'reservoir-admission') })])));

const air = 'aw:air', opening = [1, 2, 3];
const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const key = (x, y, z) => [x, y, z].join(',');
const column = (x, z) => x + ',' + z;

export function createAetherwildsRegionalReservoirs(world, prior) {
  const mounted = new Map(), prepared = new Map(), arrival = world.arrival();
  const rooms = sites.map(site => ({ ...site, room: dungeonRoom14(site.biome, 0) }));
  function mount({ biome, room, portal: [x, y, z, depth, shell, inner], rotation, center, turns }) {
    const [dx, dz] = directions[rotation], [cx, floor, cz] = center;
    const openings = [[x, z, shell]];
    if (depth === 2) openings.push([x - dx, z - dz, inner]);
    if (opening.some(dy => prior(x - depth * dx, y + dy, z - depth * dz) !== air ||
        openings.some(([X, Z, id]) => prior(X, y + dy, Z) !== id)))
      throw Error(room.name + ' requires the original trial wall');
    const roof = Math.max(...room.cells.map(point => point.y));
    const rz = room.entrances[1].z;
    const path = dungeonCorridorColumns(turns), first = path[0] ?? [cx - dx * rz, cz - dz * rz, floor];
    const last = path.at(-1) ?? [x, z, y];
    if (first[0] !== x + dx || first[1] !== z + dz || first[2] !== y || last[0] !== cx - dx * (rz + 1) ||
        last[1] !== cz - dz * (rz + 1) || last[2] !== floor)
      throw Error(room.name + ' requires connected original source portals');
    const lining = allocation17()[biome].ids.at(-1), materials = new Map(), footprint = new Set();
    const put = (X, Y, Z, material) => materials.set(key(X, Y, Z), { x: X, y: Y, z: Z, material });
    function check(x, z, ground, top) {
      if (!editableDungeonColumn(world, room, arrival, prior, x, z, ground, top))
        throw Error(room.name + ' conflicts with protected terrain at ' + column(x, z));
    }
    mountAetherwildsRoom(room, { x: cx, y: floor, z: cz }, roof, (X, Z, top) => {
      check(X, Z, floor, top);
      footprint.add(column(X, Z));
    }, put, rotation);
    const walked = new Set(path.map(([X, Z]) => column(X, Z)));
    for (const [X, Z, ground] of path) {
      check(X, Z, ground, ground + 5);
      for (let dy = 0; dy <= 5; dy++) put(X, ground + dy, Z, dy === 0 || dy === 5 ? lining : air);
      for (const [ox, oz] of directions) {
        const sx = X + ox, sz = Z + oz, at = column(sx, sz);
        if (walked.has(at) || footprint.has(at) || openings.some(([X, Z]) => X === sx && Z === sz)) continue;
        for (let dy = 1; dy <= 4; dy++) {
          const sy = ground + dy, existing = prior(sx, sy, sz);
          if (existing !== undefined && existing !== air || world.cell(sx, sy, sz) === world.surface(sx, sz).stone) continue;
          check(sx, sz, ground, ground + 5);
          put(sx, sy, sz, lining);
        }
      }
    }
    for (const [X, Z] of openings) for (const dy of opening) put(X, y + dy, Z, air);
    const cells = [...materials.values()], changed = cells.map(({ x, y, z }) => [x, y, z]);
    const minX = Math.min(...cells.map(cell => cell.x)), maxX = Math.max(...cells.map(cell => cell.x));
    const minY = Math.min(...cells.map(cell => cell.y)), maxY = Math.max(...cells.map(cell => cell.y));
    const minZ = Math.min(...cells.map(cell => cell.z)), maxZ = Math.max(...cells.map(cell => cell.z));
    return Object.freeze({ changed,
      cell(x, y, z) {
        if (x < minX || x > maxX || y < minY || y > maxY || z < minZ || z > maxZ) return undefined;
        return materials.get(key(x, y, z))?.material;
      },
      nameAt({ x, feet, z, onGround }) {
        return onGround && Math.abs(feet - floor - 1) <= .1 && footprint.has(column(Math.floor(x), Math.floor(z))) ?
          room.name : null;
      },
    });
  }
  function prepare(biome, revision) {
    const site = rooms.find(site => site.biome === biome), edge = REGIONAL_RESERVOIR_EDGES[biome]?.reservoir;
    if (!site || !optionalTransition14(biome, { ...edge, dimension: DIMENSION, resident: true,
      pending: false, ownerProof: true, revision })) return false;
    if (!prepared.has(biome)) prepared.set(biome, mount(site));
    return true;
  }
  function open(biome, revision) {
    if (mounted.has(biome)) return [];
    if (!prepare(biome, revision)) throw Error('Original regional reservoir cannot open');
    const room = prepared.get(biome);
    mounted.set(biome, room);
    return room.changed;
  }
  function observe(player, eye, facing, resident, terrain) {
    if (!player?.onGround) return null;
    for (const { biome, room, portal: [x, y, z, depth, wall, inner], rotation } of rooms) {
      const [dx, dz] = directions[rotation], sx = x - depth * dx, sz = z - depth * dz;
      const aimX = sx + dx, aimZ = sz + dz, material = depth === 2 ? inner : wall;
      if (mounted.has(biome) || Math.floor(player.x) !== sx || Math.floor(player.z) !== sz ||
          Math.abs(player.feet - y - 1) > .06 || prior(aimX, y + 1, aimZ) !== material || !resident(sx, y, sz)) continue;
      const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
        terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
      if (hit && hit.cell[0] === aimX && hit.cell[2] === aimZ && opening.includes(hit.cell[1] - y) && resident(...hit.cell))
        return { kind: 'regional-reservoir', biome, name: room.name, cell: hit.cell };
    }
    return null;
  }
  return Object.freeze({ prepare, open, observe,
    restore: (records, revision) => Object.keys(records).flatMap(biome => open(Number(biome), revision)),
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
