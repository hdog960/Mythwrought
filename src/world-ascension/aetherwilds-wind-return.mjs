import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';

const floor = -51;
const air = 'aw:air', shell = allocation17()[0].ids.at(-1), stone = 'aw:verdant-stone';
export const WIND_RETURN_PORTAL = Object.freeze({ x: -1648, z: -2249 });
export const WIND_RETURN_TURNS = Object.freeze([
  [-1648, -2249], [-1647, -2249], [-1647, -2260], [-1648, -2260],
  [-1648, -2261], [-1649, -2261], [-1649, -2262], [-1740, -2262],
].map(Object.freeze));
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cellKey = (x, y, z) => [x, y, z].join(',');
const columnKey = (x, z) => x + ',' + z;

function routeColumns() {
  const route = [WIND_RETURN_TURNS[0]];
  for (let index = 1; index < WIND_RETURN_TURNS.length; index++) {
    const [fromX, fromZ] = WIND_RETURN_TURNS[index - 1], [toX, toZ] = WIND_RETURN_TURNS[index];
    const dx = Math.sign(toX - fromX), dz = Math.sign(toZ - fromZ);
    for (let step = 1; step <= Math.abs(toX - fromX) + Math.abs(toZ - fromZ); step++)
      route.push([fromX + dx * step, fromZ + dz * step]);
  }
  return route;
}

export function createAetherwildsWindReturn(world, { gallery, archive, priorCell }) {
  const arrival = world.arrival(), columns = routeColumns();
  const walked = new Set(columns.map(([x, z]) => columnKey(x, z)));
  const materials = new Map();
  const put = (x, y, z, material) => materials.set(cellKey(x, y, z), { x, y, z, material });
  const protectedColumn = (x, z) => protectedAetherwildsRoomColumn(world, arrival,
    { biome: 'verdant-highlands', x, z, floor, top: floor + 4 });
  const opening = [floor + 1, floor + 2, floor + 3];
  for (const y of opening) {
    if (archive.cell(WIND_RETURN_PORTAL.x - 1, y, WIND_RETURN_PORTAL.z) !== air ||
        world.cell(WIND_RETURN_PORTAL.x, y, WIND_RETURN_PORTAL.z) !== stone ||
        gallery.cell(-1740, y, -2261) !== shell || gallery.cell(-1740, y, -2260) !== 'aw:windstone' ||
        gallery.cell(-1740, y, -2259) !== air)
      throw Error('Wind Archive return requires the two exact protected portals');
  }
  for (const [x, z] of columns) {
    if (protectedColumn(x, z)) throw Error('Wind Archive return conflicts with a natural landmark');
    for (let dy = 0; dy <= 4; dy++) {
      if (priorCell(x, floor + dy, z) !== undefined) throw Error('Wind Archive return overlaps an original room');
      put(x, floor + dy, z, dy === 0 || dy === 4 ? shell : air);
    }
    for (const [dx, dz] of neighbors) {
      const X = x + dx, Z = z + dz;
      if (walked.has(columnKey(X, Z)) || X === WIND_RETURN_PORTAL.x - 1 && Z === WIND_RETURN_PORTAL.z) continue;
      for (const y of opening) {
        const existing = priorCell(X, y, Z);
        if (existing !== undefined) {
          if (existing === air) throw Error('Wind Archive return conflicts with an existing room opening');
          continue;
        }
        if (world.cell(X, y, Z) === stone) continue;
        if (protectedColumn(X, Z)) throw Error('Wind Archive return would open a protected cave');
        put(X, y, Z, shell);
      }
    }
  }
  for (const y of opening) {
    put(-1740, y, -2261, air);
    put(-1740, y, -2260, air);
  }
  const changed = [...materials.values()].map(({ x, y, z }) => [x, y, z]);
  return Object.freeze({ changed,
    cell(x, y, z) {
      if (x < -1741 || x > -1646 || y < floor || y > floor + 4 || z < -2263 || z > -2248) return undefined;
      return materials.get(cellKey(x, y, z))?.material;
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && Math.abs(feet - floor - 1) <= .1 && walked.has(columnKey(Math.floor(x), Math.floor(z))) ?
        'Cloud Gallery return passage' : null;
    },
  });
}
