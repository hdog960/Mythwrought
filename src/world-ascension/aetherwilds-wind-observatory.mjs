import { MATERIAL13 } from '../aetherwilds/architecture-thirteen.mjs';
import { MATERIAL15 } from '../aetherwilds/architecture-fifteen.mjs';
import { dungeonRoom15 } from '../aetherwilds/dungeon-fifteen.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';
import { mountAetherwildsRoom } from './aetherwilds-whisper-bridge.mjs';
import { createAetherwildsVerdantReturn } from './aetherwilds-wind-council.mjs';

const x = -1664, floor = -51;
const opening = [floor + 1, floor + 2, floor + 3];
const air = 'aw:air', rock = 'aw:verdant-stone', shell = allocation17()[0].ids.at(-1);
const archiveWall = MATERIAL13[0][0], observatoryWall = MATERIAL15[0][0];
const key = (x, y, z) => [x, y, z].join(',');
export const WIND_WORKSHOP_PORTAL = Object.freeze({ x, z: -2239, fromX: x, fromZ: -2240 });
export const CLOUD_OBSERVATORY_PORTAL = Object.freeze({ x, z: -2217, fromX: x, fromZ: -2218 });
export const CLOUD_OBSERVATORY_RETURN_PORTAL = Object.freeze({ x: -1657, z: -2200, fromX: -1658, fromZ: -2200 });
const archiveExit = { x: -1654, z: -2239 };
const turns = [[-1656, -2200, floor], [-1656, -2219, floor], [-1654, -2219, floor], [-1654, -2238, floor]];
const workshop = dungeonRoom15(0, 0), observatory = dungeonRoom15(0, 1);

function mount(world, room, cz, occupied, portal, through) {
  const arrival = world.arrival(), materials = new Map();
  const roof = Math.max(...room.cells.map(point => point.y)), width = Math.max(...room.cells.map(point => Math.abs(point.x)));
  const [entry, exit] = room.entrances.map(point => cz + point.z);
  const put = (x, y, z, material) => materials.set(key(x, y, z), { x, y, z, material });
  function requireNatural(x, z, top) {
    if (protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x, z, floor, top }))
      throw Error(room.name + ' conflicts with protected native terrain');
    for (let y = floor; y <= top; y++) if (occupied(x, y, z) !== undefined)
      throw Error(room.name + ' overlaps an original room');
  }
  mountAetherwildsRoom(room, { x, y: floor, z: cz }, roof, (x, z, top) => requireNatural(x, z, top), put, false);
  if (through) {
    for (let z = portal.z; z < entry; z++) {
      requireNatural(x, z, floor + 4);
      for (let dy = 0; dy <= 4; dy++) put(x, floor + dy, z, dy === 0 || dy === 4 ? shell : air);
      for (const X of [x - 1, x + 1]) for (const y of opening) {
        if (world.cell(X, y, z) === rock) continue;
        requireNatural(X, z, floor + 4);
        put(X, y, z, shell);
      }
    }
  } else {
    for (const y of opening) put(portal.x, y, portal.z, air);
  }
  return Object.freeze({ changed: [...materials.values()].map(({ x, y, z }) => [x, y, z]),
    cell(X, y, z) {
      if (Math.abs(X - x) > width || y < floor || y > floor + roof || z < portal.z || z > exit) return undefined;
      return materials.get(key(X, y, z))?.material;
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && z >= entry && z < exit + 1 && Math.abs(feet - floor - 1) <= .1 &&
        materials.has(key(Math.floor(x), floor, Math.floor(z))) ? room.name : null;
    },
  });
}
export function createAetherwildsWindWorkshop(world, archive, occupied) {
  const { x, z, fromX, fromZ } = WIND_WORKSHOP_PORTAL;
  if (opening.some(y => archive.cell(x, y, z) !== archiveWall || archive.cell(fromX, y, fromZ) !== air))
    throw Error('Wind instrument workshop requires the original archive wall');
  return mount(world, workshop, -2228, occupied, WIND_WORKSHOP_PORTAL, false);
}
export function createAetherwildsCloudObservatory(world, workshop, occupied) {
  const { x, z, fromX, fromZ } = CLOUD_OBSERVATORY_PORTAL;
  if (opening.some(y => workshop.cell(fromX, y, fromZ) !== air || world.cell(x, y, z) !== rock))
    throw Error('Cloud observatory requires the original Wind instrument workshop exit');
  return mount(world, observatory, -2192, occupied, CLOUD_OBSERVATORY_PORTAL, true);
}
export function createAetherwildsCloudObservatoryReturn(world, hall, archive, occupied) {
  const portal = CLOUD_OBSERVATORY_RETURN_PORTAL;
  if (opening.some(y => hall.cell(portal.x, y, portal.z) !== observatoryWall ||
      hall.cell(portal.fromX, y, portal.fromZ) !== air || archive.cell(archiveExit.x, y, archiveExit.z) !== archiveWall ||
      archive.cell(archiveExit.x, y, archiveExit.z - 1) !== air))
    throw Error('Cloud observatory return requires the two original room portals');
  return createAetherwildsVerdantReturn(world, { room: observatory, name: 'Cloud observatory return passage',
    portal, exit: archiveExit, turns, occupied });
}
