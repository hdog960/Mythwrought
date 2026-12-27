import { dungeonRoom12 } from '../aetherwilds/dungeons-twelve.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';

const room = dungeonRoom12(1, 2);
const signedCenter = { x: -1739, y: -57, z: -704 };
const generatedCenter = { x: -1472, y: -52, z: -709 };
const descentStart = -1517, ascentStart = -1490;
const roof = Math.max(...room.cells.map(point => point.y));
const air = 'aw:air', shell = allocation17()[1].ids.at(-1);
export const CANOPY_GATE = Object.freeze({ x: -1779, z: signedCenter.z });
export const GENERATED_CANOPY_GATE = Object.freeze({ x: -1525, z: generatedCenter.z });
const key = (x, y, z) => [x, y, z].join(',');

export function createAetherwildsCanopyGallery(world, maze, { generated = false } = {}) {
  const center = generated ? generatedCenter : signedCenter;
  const gate = generated ? GENERATED_CANOPY_GATE : CANOPY_GATE;
  const [entry, end] = room.entrances.map(point => center.x + point.z);
  const gateFloor = generated ? maze.plan.bounds.minY : center.y;
  const lowFloor = generated ? -57 : center.y - 5;
  const arrival = world.arrival();
  const wall = [1, 2, 3].map(dy => [gate.x, gateFloor + dy, gate.z]);
  if (!maze.open || wall.some(([x, y, z]) => maze.cell(x, y, z) !== shell || maze.cell(x - 1, y, z) !== air))
    throw Error('Canopy Gallery requires the original protected Root Maze wall');
  const materials = new Map();
  const put = (x, y, z, material) => materials.set(key(x, y, z), { x, y, z, material });
  const authored = new Map(room.cells.map(({ x, y, z, material }) =>
    [key(center.x + z, center.y + y, center.z - x), material]));
  function requireNatural(x, z, floor, top) {
    if (protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x, z, floor, top }))
      throw Error('Canopy Gallery conflicts with protected native terrain');
  }
  for (const point of room.cells) {
    if (point.y !== 0) continue;
    const x = center.x + point.z, z = center.z - point.x;
    requireNatural(x, z, center.y, center.y + roof);
    for (let dy = 0; dy <= roof; dy++) put(x, center.y + dy, z, authored.get(key(x, center.y + dy, z)) ?? air);
  }
  for (let x = gate.x + 1; x < entry; x++) {
    const floor = generated ? gateFloor - Math.min(gateFloor - lowFloor, Math.max(0, x - descentStart)) + Math.max(0, x - ascentStart) :
      center.y - Math.min(5, x - gate.x - 1, entry - 1 - x);
    for (let z = center.z - 1; z <= center.z + 1; z++) {
      requireNatural(x, z, floor, floor + 4);
      for (let dy = 0; dy <= 4; dy++) put(x, floor + dy, z, dy === 0 || dy === 4 || z !== center.z ? shell : air);
    }
  }
  for (const [x, y, z] of wall) put(x, y, z, air);
  return Object.freeze({ changed: [...materials.values()].map(({ x, y, z }) => [x, y, z]),
    observe({ x, feet, z, onGround }) {
      return onGround && Math.floor(x) === center.x && Math.floor(z) === center.z &&
        Math.abs(feet - center.y - 1) <= .06 ? { x: center.x, y: center.y + 1, z: center.z } : null;
    },
    cell(x, y, z) {
      if (x < gate.x || x > end || y < lowFloor || y > Math.max(gateFloor + 4, center.y + roof) || Math.abs(z - center.z) > 16)
        return undefined;
      return materials.get(key(x, y, z))?.material;
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && x >= entry && x < end + 1 && Math.abs(feet - center.y - 1) <= .1 &&
        materials.has(key(Math.floor(x), center.y, Math.floor(z))) ? room.name : null;
    },
  });
}
