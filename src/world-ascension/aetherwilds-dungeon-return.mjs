import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { BIOMES } from '../aetherwilds/provider.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';

const air = 'aw:air';
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, y, z) => [x, y, z].join(',');
const column = (x, z) => x + ',' + z;

export function editableDungeonColumn(world, room, arrival, prior, x, z, ground, top) {
  if (protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x, z, floor: ground, top })) return false;
  for (let y = ground; y <= top; y++) if (prior(x, y, z) !== undefined) return false;
  return true;
}
export function dungeonCorridorColumns(turns) {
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

export function mountAetherwildsDungeonReturn(world, room, { source, destination, turns }, occupied) {
  const exactPortal = ({ portal: [x, y, z], stance: [sx, sy, sz], wall, inner }) =>
    [1, 2, 3].every(dy => occupied(x, y + dy, z) === wall && occupied(sx, sy + dy, sz) === air &&
      (!inner || occupied(inner[0], inner[1] + dy, inner[2]) === inner[3]));
  if (!exactPortal(source) || !exactPortal(destination))
    throw Error(room.name + ' requires the original return walls');
  const [x, , z] = destination.portal;
  const exit = { x, z, ...(destination.inner ? { inner: { x: destination.inner[0], z: destination.inner[2] } } : {}) };
  return createAetherwildsDungeonReturn(world, { room, name: room.name + ' return passage',
    portal: { x: source.portal[0], z: source.portal[2] }, exit, turns, occupied });
}

export function createAetherwildsDungeonReturn(world, { room, name, portal, exit, turns, occupied }) {
  const arrival = world.arrival(), materials = new Map(), route = dungeonCorridorColumns(turns);
  const shell = allocation17()[BIOMES.indexOf(room.biome)].ids.at(-1);
  const put = (x, y, z, material) => materials.set(key(x, y, z), { x, y, z, material });
  const walked = new Map(route.map(([x, z, ground]) => [column(x, z), ground]));
  for (const [x, z, ground] of route) {
    if (!editableDungeonColumn(world, room, arrival, occupied, x, z, ground, ground + 4))
      throw Error(name + ' crosses protected terrain at ' + column(x, z));
    for (let dy = 0; dy <= 4; dy++) put(x, ground + dy, z, dy === 0 || dy === 4 ? shell : air);
    for (const [dx, dz] of neighbors) {
      const X = x + dx, Z = z + dz;
      if (walked.has(column(X, Z)) || X === portal.x && Z === portal.z || X === exit.x && Z === exit.z) continue;
      for (let dy = 1; dy <= 3; dy++) {
        const y = ground + dy, existing = occupied(X, y, Z);
        if (existing !== undefined && existing !== air || world.cell(X, y, Z) === world.surface(X, Z).stone) continue;
        if (!editableDungeonColumn(world, room, arrival, occupied, X, Z, ground, ground + 4))
          throw Error(name + ' would open a protected cave at ' + column(X, Z));
        put(X, y, Z, shell);
      }
    }
  }
  for (let dy = 1; dy <= 3; dy++) {
    put(portal.x, route[0][2] + dy, portal.z, air);
    put(exit.x, route.at(-1)[2] + dy, exit.z, air);
    if (exit.inner) put(exit.inner.x, route.at(-1)[2] + dy, exit.inner.z, air);
  }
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
      const ground = walked.get(column(Math.floor(x), Math.floor(z)));
      return onGround && Math.abs(feet - ground - 1) <= .1 ? name : null;
    },
  });
}
