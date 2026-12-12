import { dungeonRoom12 } from '../aetherwilds/dungeons-twelve.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';
import { dungeonCorridorColumns } from './aetherwilds-dungeon-return.mjs';

const room = dungeonRoom12(1, 3);
const signedCenter = { x: -1716, y: -57, z: -704 };
export const GENERATED_HEARTWOOD_CENTER = Object.freeze({ x: -1413, y: -52, z: -709 });
export const GENERATED_HEARTWOOD_TURNS = Object.freeze([
  [-1459, -709], [-1423, -709], [-1423, -721], [-1422, -721], [-1422, -722],
  [-1421, -722], [-1421, -723], [-1420, -723], [-1420, -724], [-1413, -724],
].map(Object.freeze));
const roof = Math.max(...room.cells.map(point => point.y));
const air = 'aw:air', shell = allocation17()[1].ids.at(-1);
const key = (x, y, z) => [x, y, z].join(',');
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function createAetherwildsHeartwoodSanctum(world, gallery, { generated = false } = {}) {
  const center = generated ? GENERATED_HEARTWOOD_CENTER : signedCenter;
  const galleryExit = generated ? -1460 : -1727;
  const [entry, end] = room.entrances.map(point => center.z + point.z);
  const arrival = world.arrival(), floor = center.y;
  const opening = [floor + 1, floor + 2, floor + 3];
  if (opening.some(y => gallery.cell(galleryExit, y, center.z) !== air ||
      world.cell(galleryExit + 1, y, center.z) !== world.surface(galleryExit + 1, center.z).stone))
    throw Error('Heartwood Sanctum requires the original Canopy Gallery exit');
  const materials = new Map();
  const put = (x, y, z, material) => materials.set(key(x, y, z), { x, y, z, material });
  const authored = new Map(room.cells.map(({ x, y, z, material }) =>
    [key(center.x + x, floor + y, center.z + z), material]));
  function protectedColumn(x, z, top) {
    return protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x, z, floor, top });
  }
  for (const point of room.cells) {
    if (point.y !== 0) continue;
    const x = center.x + point.x, z = center.z + point.z;
    if (protectedColumn(x, z, floor + roof)) throw Error('Heartwood Sanctum conflicts with protected terrain');
    for (let dy = 0; dy <= roof; dy++) put(x, floor + dy, z, authored.get(key(x, floor + dy, z)) ?? air);
  }
  const turns = generated ? GENERATED_HEARTWOOD_TURNS :
    [[galleryExit + 1, center.z], [galleryExit + 1, entry - 1], [center.x, entry - 1]];
  const dogleg = dungeonCorridorColumns(turns.map(([x, z]) => [x, z, floor]));
  const path = new Set(dogleg.map(([x, z]) => key(x, floor, z)));
  for (const [x, z] of dogleg) {
    if (protectedColumn(x, z, floor + 4)) throw Error('The Heartwood approach conflicts with protected terrain');
    for (let dy = 0; dy <= 4; dy++) put(x, floor + dy, z, dy === 0 || dy === 4 ? shell : air);
    for (const [dx, dz] of neighbors) {
      const X = x + dx, Z = z + dz, column = key(X, floor, Z);
      if (path.has(column) || materials.has(column) || gallery.cell(X, floor, Z) !== undefined) continue;
      for (const y of opening) {
        if (world.cell(X, y, Z) === world.surface(X, Z).stone) continue;
        if (protectedColumn(X, Z, floor + 4)) throw Error('The Heartwood approach would open a protected cave');
        put(X, y, Z, shell);
      }
    }
  }
  return Object.freeze({ changed: [...materials.values()].map(({ x, y, z }) => [x, y, z]),
    cell(x, y, z) {
      if (x < galleryExit || x > center.x + 16 || y < floor || y > floor + roof || z < entry - 2 || z > end)
        return undefined;
      return materials.get(key(x, y, z))?.material;
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && z >= entry && z <= end && Math.abs(feet - floor - 1) <= .1 &&
        materials.has(key(Math.floor(x), floor, Math.floor(z))) ? room.name : null;
    },
  });
}
