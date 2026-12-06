import { dungeonRoom12 } from '../aetherwilds/dungeons-twelve.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';

const room = dungeonRoom12(0, 3);
const air = 'aw:air';
const shell = allocation17()[0].ids.at(-1);
const center = { x: -1727, y: -51, z: -2215 };
const gate = { x: -1740, z: -2237 };
const roomBounds = { left: -1736, right: -1718, front: -2231, back: -2199, top: -42 };
const key = (x, y, z) => [x, y, z].join(',');
const columnKey = (x, z) => x + ',' + z;

export function createAetherwildsGaleSanctum(world, gallery) {
  const { left, right, front, back, top } = roomBounds;
  const floor = center.y, arrival = world.arrival();
  const authored = new Map(room.cells.map(({ x, y, z, material }) =>
    [key(center.x - x, floor + y, center.z + z), material]));
  const materials = new Map(), changed = [];
  function put(x, y, z, material) {
    materials.set(key(x, y, z), material);
    changed.push([x, y, z]);
  }
  function requireNatural(x, z, ceiling) {
    if (z <= gate.z || protectedAetherwildsRoomColumn(world, arrival,
      { biome: room.biome, x, z, floor, top: ceiling })) throw Error('Gale Sanctum conflicts with protected terrain');
  }
  for (let z = front; z <= back; z++) {
    for (let x = left; x <= right; x++) {
      requireNatural(x, z, top);
      for (let y = floor; y <= top; y++) {
        const border = x === left || x === right || z === back || z === front && x !== center.x;
        put(x, y, z, authored.get(key(x, y, z)) ?? (y === floor || y === top || border ? shell : air));
      }
    }
  }

  // The qualified dogleg goes around the original gallery's protected pillars.
  const bend = gate.z + 3, route = [];
  for (let z = gate.z; z <= bend; z++) route.push([gate.x, z]);
  for (let x = gate.x + 1; x <= center.x; x++) route.push([x, bend]);
  for (let z = bend + 1; z < front; z++) route.push([center.x, z]);
  const line = new Set(route.map(([x, z]) => columnKey(x, z))), columns = new Map();
  for (const [x, z] of route) {
    for (let X = x - 1; X <= x + 1; X++) {
      for (let Z = z - 1; Z <= z + 1; Z++) {
        if (Z > gate.z && (Z < front || X < left || X > right)) columns.set(columnKey(X, Z), [X, Z]);
      }
    }
  }
  for (const [column, [x, z]] of columns) {
    requireNatural(x, z, floor + 4);
    for (let dy = 0; dy <= 4; dy++) put(x, floor + dy, z, dy === 0 || dy === 4 || !line.has(column) ? shell : air);
  }
  for (let z = gate.z - 1; z <= gate.z; z++) {
    for (let y = floor + 1; y <= floor + 3; y++) {
      const old = gallery.cell(gate.x, y, z);
      if (!old || old === air) throw Error('Gale Sanctum requires the exact authored gallery wall');
      put(gate.x, y, z, air);
    }
  }
  return Object.freeze({ changed,
    cell(x, y, z) {
      if (x < gate.x - 1 || x > right || y < floor || y > top || z < gate.z - 1 || z > back) return undefined;
      return materials.get(key(x, y, z));
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && x > left && x < right && z >= front && z <= back &&
        Math.abs(feet - floor - 1) <= .1 ? room.name : null;
    },
  });
}
