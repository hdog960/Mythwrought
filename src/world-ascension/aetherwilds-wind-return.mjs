import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';

const air = 'aw:air', shell = allocation17()[0].ids.at(-1), stone = 'aw:verdant-stone';
export const WIND_RETURN_PORTAL = Object.freeze({ x: -1648, z: -2249 });
export const WIND_RETURN_TURNS = Object.freeze([
  [-1648, -2249], [-1647, -2249], [-1647, -2260], [-1648, -2260],
  [-1648, -2261], [-1649, -2261], [-1649, -2262], [-1740, -2262],
].map(Object.freeze));
export const GENERATED_WIND_RETURN_PORTAL = Object.freeze({ x: 308, z: -173, fromX: 308, fromZ: -174 });
const generatedTurns = Object.freeze([
  [308, -173], [308, -172], [319, -172], [319, -218], [315, -218], [315, -225],
  [316, -225], [316, -226], [320, -226], [320, -227], [323, -227], [323, -247],
].map(Object.freeze));
const generatedGallery = Object.freeze({ x: 308, z: -247 });
function generatedOffset(gallery) {
  return [gallery.center.x - generatedGallery.x, gallery.center.z - generatedGallery.z];
}

export function windReturnPortal(gallery, generated) {
  if (!generated) return WIND_RETURN_PORTAL;
  const [dx, dz] = generatedOffset(gallery), { x, z, fromX, fromZ } = GENERATED_WIND_RETURN_PORTAL;
  return { x: x + dx, z: z + dz, fromX: fromX + dx, fromZ: fromZ + dz };
}

const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cellKey = (x, y, z) => [x, y, z].join(',');
const columnKey = (x, z) => x + ',' + z;

function routeColumns(turns) {
  const route = [turns[0]];
  for (let index = 1; index < turns.length; index++) {
    const [fromX, fromZ] = turns[index - 1], [toX, toZ] = turns[index];
    const dx = Math.sign(toX - fromX), dz = Math.sign(toZ - fromZ);
    for (let step = 1; step <= Math.abs(toX - fromX) + Math.abs(toZ - fromZ); step++)
      route.push([fromX + dx * step, fromZ + dz * step]);
  }
  return route;
}

export function createAetherwildsWindReturn(world, { gallery, archive, priorCell, generated = false }) {
  const portal = windReturnPortal(gallery, generated);
  const fromX = portal.fromX ?? portal.x - 1, fromZ = portal.fromZ ?? portal.z;
  const floor = gallery.center.y;
  const [dx, dz] = generated ? generatedOffset(gallery) : [0, 0];
  const galleryPortal = generated ? [[322 + dx, -247 + dz, shell], [321 + dx, -247 + dz, air]] :
    [[-1740, -2261, shell], [-1740, -2260, 'aw:windstone'], [-1740, -2259, air]];
  const arrival = world.arrival(), columns = routeColumns(generated ? generatedTurns.map(([x, z]) => [x + dx, z + dz]) : WIND_RETURN_TURNS);
  const walked = new Set(columns.map(([x, z]) => columnKey(x, z)));
  const materials = new Map();
  const put = (x, y, z, material) => materials.set(cellKey(x, y, z), { x, y, z, material });
  const protectedColumn = (x, z) => protectedAetherwildsRoomColumn(world, arrival,
    { biome: 'verdant-highlands', x, z, floor, top: floor + 4 });
  const opening = [floor + 1, floor + 2, floor + 3];
  for (const y of opening) {
    if (archive.cell(fromX, y, fromZ) !== air || world.cell(portal.x, y, portal.z) !== stone ||
        galleryPortal.some(([x, z, material]) => gallery.cell(x, y, z) !== material))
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
      if (walked.has(columnKey(X, Z)) || X === fromX && Z === fromZ) continue;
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
  const openedGalleryCells = galleryPortal.slice(0, -1);
  for (const y of opening) for (const [x, z] of openedGalleryCells) put(x, y, z, air);
  const changed = [...materials.values()].map(({ x, y, z }) => [x, y, z]);
  const xs = changed.map(([x]) => x), zs = changed.map(([, , z]) => z);
  const left = Math.min(...xs), right = Math.max(...xs), front = Math.min(...zs), back = Math.max(...zs);
  return Object.freeze({ changed,
    cell(x, y, z) {
      if (x < left || x > right || y < floor || y > floor + 4 || z < front || z > back) return undefined;
      return materials.get(cellKey(x, y, z))?.material;
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && Math.abs(feet - floor - 1) <= .1 && walked.has(columnKey(Math.floor(x), Math.floor(z))) ?
        'Cloud Gallery return passage' : null;
    },
  });
}
