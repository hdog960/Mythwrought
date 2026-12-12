import { architecture13 } from '../aetherwilds/architecture-thirteen.mjs';
import { architecture14 } from '../aetherwilds/architecture-fourteen.mjs';
import { architecture15 } from '../aetherwilds/architecture-fifteen.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { BIOMES } from '../aetherwilds/provider.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';
import { mountAetherwildsRoom } from './aetherwilds-whisper-bridge.mjs';

const air = 'aw:air';
const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const arrivals = new WeakMap();
const originals = new Map([
  ['family13b', region => architecture13(region, 3)],
  ['family14', region => architecture14(region, 3)],
  ['family15', region => architecture15(region, 5)],
]);

export function planAetherwildsUndergroundFootprint(world, [x, feet, z], kind, rotation, approach = 0) {
  if (![x, feet, z, rotation, approach].every(Number.isSafeInteger) || feet < -150 || feet > -25 ||
      approach < 0 || approach > 16 || !directions[rotation]) return null;
  const region = BIOMES.indexOf(world.surface(x, z).biome), blueprint = originals.get(kind);
  if (region < 0 || !blueprint || world.cell(x, feet, z) !== air ||
      world.cell(x, feet + 1, z) !== air || world.cell(x, feet - 1, z) === air) return null;

  const room = blueprint(region), [dx, dz] = directions[rotation];
  const distance = approach + 1 - room.entrances[0].z, floor = feet - 1;
  const center = { x: x + dx * distance, y: floor, z: z + dz * distance };
  const roof = Math.max(...room.cells.map(cell => cell.y)), cap = floor + roof;
  const lining = allocation17()[region].ids.at(-1);
  if (!arrivals.has(world)) arrivals.set(world, world.arrival());
  const arrival = arrivals.get(world);
  const indexed = new Map(), footprint = new Set();
  const coord = (x, z) => x + ',' + z;
  const voxel = (x, y, z) => x + ',' + y + ',' + z;
  const protectedColumn = (x, z) =>
    protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x, z, floor, top: cap });
  const put = (x, y, z, material) => indexed.set(voxel(x, y, z), { x, y, z, material });
  let valid = true;
  mountAetherwildsRoom(room, center, roof, (X, Z) => {
    if (valid && protectedColumn(X, Z)) valid = false;
    footprint.add(coord(X, Z));
  }, put, rotation);
  if (!valid || indexed.size > 24000) return null;

  const passage = new Set([coord(x, z)]);
  for (let step = 1; step <= approach; step++) {
    const X = x + dx * step, Z = z + dz * step;
    passage.add(coord(X, Z));
    if (world.cell(X, floor, Z) !== air && world.cell(X, feet, Z) === air &&
        world.cell(X, feet + 1, Z) === air) continue;
    if (protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x: X, z: Z, floor, top: floor + 4 }))
      return null;
    for (let dy = 0; dy <= 4; dy++) put(X, floor + dy, Z, dy === 0 || dy === 4 ? lining : air);
  }

  const outside = new Set();
  for (const key of footprint) {
    const [X, Z] = key.split(',').map(Number);
    for (const [ux, uz] of directions) {
      const px = X + ux, pz = Z + uz, neighbor = coord(px, pz);
      if (footprint.has(neighbor) || outside.has(neighbor) || passage.has(neighbor)) continue;
      outside.add(neighbor);
      let needsLining = false;
      for (let y = floor + 1; y <= cap; y++) if (world.cell(px, y, pz) === air) needsLining = true;
      if (!needsLining) continue;
      if (protectedColumn(px, pz)) return null;
      for (let y = floor + 1; y <= cap; y++) if (world.cell(px, y, pz) === air) put(px, y, pz, lining);
    }
  }
  if (indexed.size > 24000) return null;

  const sampled = (x, y, z) => indexed.get(voxel(x, y, z))?.material ?? world.cell(x, y, z);
  const route = [];
  for (let step = 0; step <= distance; step++) {
    const X = x + dx * step, Z = z + dz * step;
    if (sampled(X, floor, Z) === air || sampled(X, feet, Z) !== air || sampled(X, feet + 1, Z) !== air) return null;
    route.push({ x: X, y: feet, z: Z });
  }
  const changes = [];
  let carved = 0;
  const bounds = { L: Infinity, R: -Infinity, F: Infinity, B: -Infinity, minY: floor, maxY: cap };
  for (const cell of indexed.values()) {
    const { x, y, z, material } = cell, old = world.cell(x, y, z);
    bounds.L = Math.min(bounds.L, x); bounds.R = Math.max(bounds.R, x);
    bounds.F = Math.min(bounds.F, z); bounds.B = Math.max(bounds.B, z);
    if (old === material) continue;
    if (material === air) carved++;
    changes.push({ ...cell, old });
  }
  return { room, bounds, changes, carved, lined: changes.length - carved, route, center };
}
