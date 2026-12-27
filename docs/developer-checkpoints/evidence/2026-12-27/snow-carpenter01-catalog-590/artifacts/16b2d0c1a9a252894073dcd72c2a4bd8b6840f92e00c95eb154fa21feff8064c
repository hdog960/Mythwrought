import { dungeonRoom12 } from '../aetherwilds/dungeons-twelve.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';

const sites = {
  shadow: {
    gallery: { center: [1343, -64, 521], turns: [[1328, -64, 545], [1328, -64, 521]] },
    sanctum: { center: [1375, -69, 514], turns: [[1358, -64, 521], [1358, -64, 519], [1358, -69, 514]] },
  },
  facet: {
    gallery: { center: [-1231, -49, -2047], turns: [
      [-1256, -49, -2047], [-1251, -49, -2047], [-1250, -50, -2047], [-1246, -50, -2047], [-1245, -49, -2047],
    ] },
    sanctum: { center: [-1201, -46, -2044], turns: [[-1217, -49, -2047], [-1217, -46, -2044]] },
  },
  counterweight: {
    gallery: { center: [-461, -66, -2528], turns: [] },
    sanctum: { center: [-433, -71, -2533], turns: [[-448, -66, -2528], [-448, -71, -2533]] },
  },
};
const air = 'aw:air';
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, y, z) => [x, y, z].join(',');
const column = (x, z) => x + ',' + z;

function corridorColumns(turns) {
  if (turns.length === 0) return [];
  const result = [turns[0]];
  for (let index = 1; index < turns.length; index++) {
    const [x, y, z] = turns[index - 1], [toX, toY, toZ] = turns[index];
    const distance = Math.abs(toX - x) + Math.abs(toZ - z);
    for (let step = 1; step <= distance; step++) result.push([
      x + Math.sign(toX - x) * step, y + (toY - y) * step / distance, z + Math.sign(toZ - z) * step,
    ]);
  }
  return result;
}

export function createAetherwildsRegionalRoom(world, region, biome, kind, prior, layout = sites) {
  const { center: [cx, floor, cz], turns } = layout[region][kind];
  const gallery = kind === 'gallery', room = dungeonRoom12(biome, gallery ? 2 : 3);
  const arrival = world.arrival(), shell = allocation17()[biome].ids.at(-1);
  const roof = Math.max(...room.cells.map(cell => cell.y));
  const [entry, exit] = room.entrances.map(cell => cx + cell.z);
  const opening = [prior.floor + 1, prior.floor + 2, prior.floor + 3];
  const route = corridorColumns(turns);
  const first = route[0] ?? [entry, floor, cz], last = route.at(-1) ?? [prior.exit, prior.floor, prior.z];
  if (first[0] !== prior.exit + 1 || first[1] !== prior.floor || first[2] !== prior.z ||
      last[0] !== entry - 1 || last[1] !== floor || last[2] !== cz ||
      opening.some(y => prior.cell(prior.exit, y, prior.z) !== (gallery ? shell : air) ||
        prior.cell(prior.exit - 1, y, prior.z) !== air))
    throw Error(room.name + ' requires connected original room portals');
  const authored = new Map(room.cells.map(({ x, y, z, material }) =>
    [key(cx + z, floor + y, cz - x), material]));
  const materials = new Map();
  const put = (x, y, z, material) => materials.set(key(x, y, z), { x, y, z, material });
  const protectedColumn = (x, z, ground, top) => protectedAetherwildsRoomColumn(world, arrival,
    { biome: room.biome, x, z, floor: ground, top });
  const footprint = new Set();
  for (const point of room.cells) {
    if (point.y !== 0) continue;
    const x = cx + point.z, z = cz - point.x;
    if (protectedColumn(x, z, floor, floor + roof)) throw Error(room.name + ' conflicts with protected native terrain');
    footprint.add(column(x, z));
    for (let dy = 0; dy <= roof; dy++) put(x, floor + dy, z, authored.get(key(x, floor + dy, z)) ?? air);
  }
  const walkway = new Set(route.map(([x, , z]) => column(x, z)));
  for (const [x, y, z] of route) {
    if (protectedColumn(x, z, y, y + 5)) throw Error(room.name + ' passage conflicts with protected native terrain');
    for (let dy = 0; dy <= 5; dy++) put(x, y + dy, z, dy === 0 || dy === 5 ? shell : air);
    for (const [dx, dz] of neighbors) {
      const X = x + dx, Z = z + dz, side = column(X, Z);
      if (walkway.has(side) || footprint.has(side)) continue;
      for (let dy = 1; dy <= 4; dy++) {
        const Y = y + dy;
        if (prior.cell(X, Y, Z) !== undefined || world.cell(X, Y, Z) === world.surface(X, Z).stone) continue;
        if (protectedColumn(X, Z, y, y + 5)) throw Error(room.name + ' passage would open a protected cave at ' + side);
        put(X, Y, Z, shell);
      }
    }
  }
  if (gallery) for (const y of opening) put(prior.exit, y, prior.z, air);
  const width = Math.max(...room.cells.map(point => Math.abs(point.x)));
  const minY = Math.min(floor, ...route.map(point => point[1])), maxY = Math.max(floor + roof, ...route.map(point => point[1] + 5));
  const minZ = Math.min(cz - width, ...route.map(point => point[2] - 1)), maxZ = Math.max(cz + width, ...route.map(point => point[2] + 1));
  return Object.freeze({ exit, floor, z: cz, changed: [...materials.values()].map(({ x, y, z }) => [x, y, z]),
    cell(x, y, z) {
      if (x < prior.exit || x > exit + 1 || y < minY || y > maxY || z < minZ || z > maxZ) return undefined;
      return materials.get(key(x, y, z))?.material;
    },
    observe({ x, feet, z, onGround }) {
      return onGround && Math.floor(x) === cx && Math.floor(z) === cz &&
        Math.abs(feet - floor - 1) <= .06 ? { x: cx, y: floor + 1, z: cz } : null;
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && x >= entry && x < exit + 1 && Math.abs(feet - floor - 1) <= .1 &&
         footprint.has(column(Math.floor(x), Math.floor(z))) ? room.name : null;
    },
  });
}
