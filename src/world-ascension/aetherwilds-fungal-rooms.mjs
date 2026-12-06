import { dungeonRoom12 } from '../aetherwilds/dungeons-twelve.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';

const floor = -46, centerZ = -3271;
const air = 'aw:air', shell = allocation17()[2].ids.at(-1), stone = 'aw:glowing-fungal-stone';
const opening = [floor + 1, floor + 2, floor + 3];
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, y, z) => [x, y, z].join(',');
export const MYCELIAL_GATE = Object.freeze({ x: -1763, z: centerZ });
export const BLOOM_PASSAGE_TURNS = Object.freeze([
  [-1731, -3271], [-1699, -3271], [-1699, -3273], [-1698, -3273],
  [-1698, -3275], [-1693, -3275], [-1693, -3271],
].map(Object.freeze));

function authorRoom(world, ordinal, centerX) {
  const room = dungeonRoom12(2, ordinal), arrival = world.arrival();
  const roof = Math.max(...room.cells.map(point => point.y));
  const materials = new Map();
  const [entry, exit] = room.entrances.map(door => centerX + door.z);
  const protectedColumn = (x, z, top) => protectedAetherwildsRoomColumn(world, arrival,
    { biome: room.biome, x, z, floor, top });
  const put = (x, y, z, material) => materials.set(key(x, y, z), { x, y, z, material });
  const authored = new Map(room.cells.map(({ x, y, z, material }) =>
    [key(centerX + z, floor + y, centerZ - x), material]));
  for (const point of room.cells) {
    if (point.y !== 0) continue;
    const x = centerX + point.z, z = centerZ - point.x;
    if (protectedColumn(x, z, floor + roof)) throw Error(room.name + ' conflicts with protected native terrain');
    for (let dy = 0; dy <= roof; dy++) put(x, floor + dy, z, authored.get(key(x, floor + dy, z)) ?? air);
  }
  function finish(minX) {
    return Object.freeze({ exit, changed: [...materials.values()].map(({ x, y, z }) => [x, y, z]),
      cell(x, y, z) {
        if (x < minX || x > exit || y < floor || y > floor + roof || Math.abs(z - centerZ) > 17) return undefined;
        return materials.get(key(x, y, z))?.material;
      },
      observe({ x, feet, z, onGround }) {
        return onGround && Math.floor(x) === centerX && Math.floor(z) === centerZ &&
          Math.abs(feet - floor - 1) <= .06 ? { x: centerX, y: floor + 1, z: centerZ } : null;
      },
      nameAt({ x, feet, z, onGround }) {
        return onGround && x >= entry && x < exit + 1 && Math.abs(feet - floor - 1) <= .1 &&
          materials.has(key(Math.floor(x), floor, Math.floor(z))) ? room.name : null;
      },
    });
  }
  return { put, materials, protectedColumn, finish };
}

export function createAetherwildsMycelialGallery(world, trial) {
  const { x, z } = MYCELIAL_GATE;
  if (!trial.open || opening.some(y => trial.cell(x, y, z) !== shell || trial.cell(x - 1, y, z) !== air))
    throw Error('Mycelial Gallery requires the original protected Spore Lantern wall');
  const { put, finish } = authorRoom(world, 2, -1747);
  for (const y of opening) put(x, y, z, air);
  return finish(x);
}

export function createAetherwildsBloomSanctum(world, gallery) {
  const [startX, startZ] = BLOOM_PASSAGE_TURNS[0];
  if (gallery.exit !== startX - 1 || opening.some(y =>
    gallery.cell(gallery.exit, y, startZ) !== air || world.cell(startX, y, startZ) !== stone))
    throw Error('Bloom Sanctum requires the original Mycelial Gallery exit');
  const { put, materials, protectedColumn, finish } = authorRoom(world, 3, -1675);
  const route = [BLOOM_PASSAGE_TURNS[0]];
  for (let i = 1; i < BLOOM_PASSAGE_TURNS.length; i++) {
    const [fromX, fromZ] = BLOOM_PASSAGE_TURNS[i - 1], [toX, toZ] = BLOOM_PASSAGE_TURNS[i];
    const dx = Math.sign(toX - fromX), dz = Math.sign(toZ - fromZ);
    for (let step = 1; step <= Math.abs(toX - fromX) + Math.abs(toZ - fromZ); step++)
      route.push([fromX + dx * step, fromZ + dz * step]);
  }
  const walked = new Set(route.map(([x, z]) => key(x, floor, z)));
  for (const [x, z] of route) {
    if (protectedColumn(x, z, floor + 4)) throw Error('Bloom passage conflicts with protected native terrain');
    for (let dy = 0; dy <= 4; dy++) put(x, floor + dy, z, dy === 0 || dy === 4 ? shell : air);
    for (const [dx, dz] of neighbors) {
      const X = x + dx, Z = z + dz, column = key(X, floor, Z);
      if (walked.has(column) || materials.has(column) || gallery.cell(X, floor, Z) !== undefined) continue;
      for (const y of opening) {
        if (world.cell(X, y, Z) === stone) continue;
        if (protectedColumn(X, Z, floor + 4)) throw Error('Bloom passage would open a protected cave');
        put(X, y, Z, shell);
      }
    }
  }
  return finish(startX - 1);
}
