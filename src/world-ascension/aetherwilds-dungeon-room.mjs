import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { dungeonCorridorColumns, editableDungeonColumn } from './aetherwilds-dungeon-return.mjs';
import { mountAetherwildsRoom } from './aetherwilds-whisper-bridge.mjs';

const air = 'aw:air', opening = [1, 2, 3];
const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const key = (x, y, z) => [x, y, z].join(',');
const column = (x, z) => x + ',' + z;

export function mountAetherwildsBranchRoom(world, { biome, room, portal: [x, y, z, depth, shell, inner], rotation, center, turns }, occupied) {
  const arrival = world.arrival();
  const [dx, dz] = directions[rotation], [cx, floor, cz] = center;
  const openings = depth ? [[x, z, shell]] : [];
  if (depth === 2) openings.push([x - dx, z - dz, inner]);
  const seal = world.surface(x + dx, z + dz).stone;
  if (opening.some(dy => occupied(x - depth * dx, y + dy, z - depth * dz) !== air ||
      openings.some(([X, Z, id]) => occupied(X, y + dy, Z) !== id) ||
      !depth && world.cell(x + dx, y + dy, z + dz) !== seal))
    throw Error(room.name + ' requires the sealed original portal');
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
    if (!editableDungeonColumn(world, room, arrival, occupied, x, z, ground, top))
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
      if (walked.has(at) || footprint.has(at) || sx === x && sz === z || openings.some(([X, Z]) => X === sx && Z === sz)) continue;
      for (let dy = 1; dy <= 4; dy++) {
        const sy = ground + dy, existing = occupied(sx, sy, sz);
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
