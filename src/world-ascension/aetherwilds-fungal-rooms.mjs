import { dungeonRoom12 } from '../aetherwilds/dungeons-twelve.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';

const floor = -46, centerZ = -3271;
const air = 'aw:air', shell = allocation17()[2].ids.at(-1), stone = 'aw:glowing-fungal-stone';
const opening = [floor + 1, floor + 2, floor + 3];
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, y, z) => [x, y, z].join(',');
export const MYCELIAL_GATE = Object.freeze({ x: -1763, z: centerZ });
export const GENERATED_MYCELIAL_GATE = Object.freeze({ x: 24, z: 67, fromX: 24, fromZ: 66 });
const generatedGallery = { x: 55, y: -43, z: 61 };
const generatedGalleryRoute = Object.freeze([
  [24, -41, 69], [25, -41, 69], [26, -41, 69], [27, -41, 69], [28, -41, 69], [29, -41, 69], [30, -41, 69],
  [31, -40, 69], [32, -40, 69], [33, -40, 69], [34, -40, 69], [35, -40, 69], [36, -40, 69], [37, -40, 69],
  [38, -40, 69], [39, -40, 69], [39, -40, 68], [39, -40, 67], [39, -40, 66], [39, -40, 65], [39, -40, 64],
  [39, -41, 63], [39, -42, 62], [39, -43, 61],
].map(Object.freeze));
export const BLOOM_PASSAGE_TURNS = Object.freeze([
  [-1731, -3271], [-1699, -3271], [-1699, -3273], [-1698, -3273],
  [-1698, -3275], [-1693, -3275], [-1693, -3271],
].map(Object.freeze));

function authorRoom(world, ordinal, { x: centerX, y: floor, z: centerZ }) {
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

function createGeneratedMycelialGallery(world, trial) {
  const { x, z, fromZ } = GENERATED_MYCELIAL_GATE, trialFloor = trial.plan.bounds.minY;
  const doors = [1, 2, 3].map(dy => trialFloor + dy);
  if (!trial.open || doors.some(y => trial.cell(x, y, fromZ) !== air ||
      trial.cell(x, y, z) !== 'aw:spore-brick' || trial.cell(x, y, z + 1) !== shell))
    throw Error('Generated Mycelial Gallery requires both original Spore Lantern walls');
  const { put, materials, finish } = authorRoom(world, 2, generatedGallery);
  const arrival = world.arrival(), { L, R, F, B } = trial.plan.bounds;
  const walked = new Set(generatedGalleryRoute.map(([X, , Z]) => X + ',' + Z));
  function requireNatural(X, floor, Z) {
    if (protectedAetherwildsRoomColumn(world, arrival, { biome: 'fungal-expanse', x: X, z: Z, floor, top: floor + 4 }))
      throw Error('Generated Mycelial passage conflicts with protected native terrain');
  }
  for (const [X, floor, Z] of generatedGalleryRoute) {
    requireNatural(X, floor, Z);
    for (let dy = 0; dy <= 4; dy++) put(X, floor + dy, Z, dy === 0 || dy === 4 ? shell : air);
    for (const [dx, dz] of neighbors) {
      const sideX = X + dx, sideZ = Z + dz;
      if (walked.has(sideX + ',' + sideZ) || sideX >= L && sideX <= R && sideZ >= F && sideZ <= B) continue;
      for (let dy = 1; dy <= 3; dy++) {
        const y = floor + dy;
        if (materials.has(key(sideX, y, sideZ)) || world.cell(sideX, y, sideZ) === stone) continue;
        requireNatural(sideX, floor, sideZ);
        put(sideX, y, sideZ, shell);
      }
    }
  }
  for (const y of doors) {
    put(x, y, z, air);
    put(x, y, z + 1, air);
  }
  return finish(x - 1);
}

export function createAetherwildsMycelialGallery(world, trial, { generated = false } = {}) {
  if (generated) return createGeneratedMycelialGallery(world, trial);
  const { x, z } = MYCELIAL_GATE;
  if (!trial.open || opening.some(y => trial.cell(x, y, z) !== shell || trial.cell(x - 1, y, z) !== air))
    throw Error('Mycelial Gallery requires the original protected Spore Lantern wall');
  const { put, finish } = authorRoom(world, 2, { x: -1747, y: floor, z: centerZ });
  for (const y of opening) put(x, y, z, air);
  return finish(x);
}

export function createAetherwildsBloomSanctum(world, gallery) {
  const [startX, startZ] = BLOOM_PASSAGE_TURNS[0];
  if (gallery.exit !== startX - 1 || opening.some(y =>
    gallery.cell(gallery.exit, y, startZ) !== air || world.cell(startX, y, startZ) !== stone))
    throw Error('Bloom Sanctum requires the original Mycelial Gallery exit');
  const { put, materials, protectedColumn, finish } = authorRoom(world, 3, { x: -1675, y: floor, z: centerZ });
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
