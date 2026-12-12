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
const generatedBloom = { x: 71, y: -56, z: 61 };
const generatedBloomRoute = Object.freeze([
  [71, -43, 61], [71, -44, 62], [71, -45, 63], [71, -46, 64], [71, -47, 65], [71, -47, 66], [71, -47, 67],
  [71, -47, 68], [71, -47, 69], [71, -47, 70], [71, -47, 71], [71, -48, 72], [70, -49, 72], [69, -50, 72],
  [68, -51, 72], [67, -52, 72], [66, -53, 72], [65, -54, 72], [64, -55, 72], [63, -56, 72], [62, -57, 72],
  [61, -58, 72], [60, -58, 72], [59, -58, 72], [58, -58, 72], [57, -58, 72], [56, -58, 72], [55, -58, 72],
  [54, -58, 72], [53, -58, 72], [53, -58, 71], [53, -58, 70], [53, -58, 69], [53, -58, 68], [53, -58, 67],
  [53, -58, 66], [53, -58, 65], [53, -58, 64], [53, -58, 63], [53, -57, 62], [53, -56, 61],
].map(Object.freeze));
export const BLOOM_PASSAGE_TURNS = Object.freeze([
  [-1731, -3271], [-1699, -3271], [-1699, -3273], [-1698, -3273],
  [-1698, -3275], [-1693, -3275], [-1693, -3271],
].map(Object.freeze));

const defaultGeneratedFungalLayout = {
  gate: GENERATED_MYCELIAL_GATE, gallery: generatedGallery, galleryRoute: generatedGalleryRoute,
  bloom: generatedBloom, bloomRoute: generatedBloomRoute, bloomMinX: 52, bloomMinY: -58,
};

// Original authored rooms positioned on the surveyed fungal descent.
export const surveyedFungalLayout = {
  gate: {"x":1306,"z":1092,"fromX":1306,"fromZ":1091},
  gallery: {"x":1345,"y":-60,"z":1094},
  galleryRoute: [
    [1306,-46,1094], [1307,-46,1094], [1308,-46,1094], [1309,-46,1094], [1310,-45,1094],
    [1311,-45,1094], [1312,-45,1094], [1313,-45,1094], [1314,-45,1094], [1315,-46,1094],
    [1316,-47,1094], [1317,-48,1094], [1318,-49,1094], [1319,-50,1094], [1320,-51,1094],
    [1321,-52,1094], [1322,-53,1094], [1323,-54,1094], [1324,-55,1094], [1325,-56,1094],
    [1326,-57,1094], [1327,-58,1094], [1328,-59,1094], [1329,-60,1094],
  ],
  bloom: {"x":1361,"y":-73,"z":1094},
  bloomRoute: [
    [1361,-60,1094], [1361,-61,1095], [1361,-62,1096], [1361,-63,1097], [1361,-64,1098],
    [1361,-64,1099], [1361,-64,1100], [1361,-64,1101], [1361,-64,1102], [1361,-64,1103],
    [1361,-64,1104], [1361,-65,1105], [1360,-66,1105], [1359,-67,1105], [1358,-68,1105],
    [1357,-69,1105], [1356,-70,1105], [1355,-71,1105], [1354,-72,1105], [1353,-73,1105],
    [1352,-74,1105], [1351,-75,1105], [1350,-75,1105], [1349,-75,1105], [1348,-75,1105],
    [1347,-75,1105], [1346,-75,1105], [1345,-75,1105], [1344,-75,1105], [1343,-75,1105],
    [1343,-75,1104], [1343,-75,1103], [1343,-75,1102], [1343,-75,1101], [1343,-75,1100],
    [1343,-75,1099], [1343,-75,1098], [1343,-75,1097], [1343,-75,1096], [1343,-74,1095],
    [1343,-73,1094],
  ],
  bloomMinX: 1342,
  bloomMinY: -75,
};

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
  function finish(minX, { lowest = floor, highest = floor + roof } = {}) {
    return Object.freeze({ exit, changed: [...materials.values()].map(({ x, y, z }) => [x, y, z]),
      cell(x, y, z) {
        if (x < minX || x > exit || y < lowest || y > highest || Math.abs(z - centerZ) > 17) return undefined;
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
  return { put, materials, protectedColumn, finish, roof };
}

function appendGeneratedPassage(world, route, { put, materials }, priorCell, joins) {
  const arrival = world.arrival();
  const walked = new Set(route.map(([x, , z]) => x + ',' + z));
  function requireNatural(X, floor, Z) {
    if (protectedAetherwildsRoomColumn(world, arrival, { biome: 'fungal-expanse', x: X, z: Z, floor, top: floor + 4 }))
      throw Error('Generated Fungal passage conflicts with protected native terrain at '+key(X,floor,Z));
  }
  for (const [X, floor, Z] of route) {
    requireNatural(X, floor, Z);
    for (let dy = 0; dy <= 4; dy++) {
      const y = floor + dy;
      if (priorCell(X, y, Z) !== undefined || materials.has(key(X, y, Z)))
        throw Error('Generated Fungal passage overlaps an original room');
      put(X, y, Z, dy === 0 || dy === 4 ? shell : air);
    }
    for (const [dx, dz] of neighbors) {
      const sideX = X + dx, sideZ = Z + dz;
      if (walked.has(sideX + ',' + sideZ)) continue;
      for (let dy = 1; dy <= 3; dy++) {
        const y = floor + dy, previous = priorCell(sideX, y, sideZ);
        if (previous !== undefined) {
          if (previous === air && !joins(sideX, sideZ))
            throw Error('Generated Fungal passage touches an existing opening at ' + key(sideX, y, sideZ));
          continue;
        }
        if (materials.has(key(sideX, y, sideZ)) || world.cell(sideX, y, sideZ) === stone) continue;
        requireNatural(sideX, floor, sideZ);
        put(sideX, y, sideZ, shell);
      }
    }
  }
}

function createGeneratedMycelialGallery(world, trial, layout) {
  const { x, z, fromZ } = layout.gate, trialFloor = trial.plan.bounds.minY;
  const doors = [1, 2, 3].map(dy => trialFloor + dy);
  if (!trial.open || doors.some(y => trial.cell(x, y, fromZ) !== air ||
      trial.cell(x, y, z) !== 'aw:spore-brick' || trial.cell(x, y, z + 1) !== shell))
    throw Error('Generated Mycelial Gallery requires both original Spore Lantern walls');
  const room = authorRoom(world, 2, layout.gallery), { L, R, F, B } = trial.plan.bounds;
  const priorCell = (X, y, Z) => X >= L && X <= R && Z >= F && Z <= B ? trial.cell(X, y, Z) : undefined;
  appendGeneratedPassage(world, layout.galleryRoute, room, priorCell, (X, Z) => X === x && Z === z + 1);
  for (const y of doors) {
    room.put(x, y, z, air);
    room.put(x, y, z + 1, air);
  }
  const highest = Math.max(layout.gallery.y + room.roof, trialFloor + 3,
    ...layout.galleryRoute.map(([, floor]) => floor + 4));
  return room.finish(x - 1, { highest });
}

export function createAetherwildsMycelialGallery(world, trial, { generated = false, layout = defaultGeneratedFungalLayout } = {}) {
  if (generated) return createGeneratedMycelialGallery(world, trial, layout);
  const { x, z } = MYCELIAL_GATE;
  if (!trial.open || opening.some(y => trial.cell(x, y, z) !== shell || trial.cell(x - 1, y, z) !== air))
    throw Error('Mycelial Gallery requires the original protected Spore Lantern wall');
  const { put, finish } = authorRoom(world, 2, { x: -1747, y: floor, z: centerZ });
  for (const y of opening) put(x, y, z, air);
  return finish(x);
}

function createGeneratedBloomSanctum(world, gallery, layout) {
  const [x, floor, z] = layout.bloomRoute[0];
  const opening = [-1, 0, 1];
  if (gallery.exit !== x - 1 || opening.some(dz => [1, 2, 3].some(dy =>
    gallery.cell(x - 1, floor + dy, z + dz) !== air || world.cell(x, floor + dy, z + dz) !== stone)))
    throw Error('Generated Bloom Sanctum requires the original sealed Mycelial Gallery exit');
  const room = authorRoom(world, 3, layout.bloom);
  appendGeneratedPassage(world, layout.bloomRoute, room, gallery.cell, (X, Z) => X === x - 1 && Math.abs(Z - z) <= 1);
  return room.finish(layout.bloomMinX, { lowest: layout.bloomMinY, highest: floor + 4 });
}

export function createAetherwildsBloomSanctum(world, gallery, { generated = false, layout = defaultGeneratedFungalLayout } = {}) {
  if (generated) return createGeneratedBloomSanctum(world, gallery, layout);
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
