import { dungeonRoom14 } from '../aetherwilds/dungeon-fourteen.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { createAetherwildsDungeonReturn, editableDungeonColumn } from './aetherwilds-dungeon-return.mjs';

const floor = -51, cx = -1791;
const air = 'aw:air', shell = allocation17()[0].ids.at(-1), rock = 'aw:verdant-stone';
const opening = [floor + 1, floor + 2, floor + 3];
const key = (x, y, z) => [x, y, z].join(',');
const column = (x, z) => x + ',' + z;
export const WIND_CISTERN_PORTAL = Object.freeze({ x: cx, z: -2239, fromX: cx, fromZ: -2240 });
export const GALE_COUNCIL_PORTAL = Object.freeze({ x: cx, z: -2210, fromX: cx, fromZ: -2211 });
export const GALE_COUNCIL_RETURN_PORTAL = Object.freeze({ x: -1780, z: -2196, fromX: -1781, fromZ: -2196 });
const trialExit = { x: -1777, z: -2239 };
const turns = [
  [-1779, -2196, -51], [-1779, -2197, -52], [-1778, -2197, -53], [-1778, -2198, -54], [-1777, -2198, -55],
  [-1777, -2199, -56], [-1777, -2202, -56], [-1777, -2205, -59], [-1777, -2230, -59], [-1777, -2238, -51],
];

function mountRoom(world, room, cz, prior, corridor) {
  const arrival = world.arrival(), materials = new Map(), footprint = new Set();
  const roof = Math.max(...room.cells.map(point => point.y)), width = Math.max(...room.cells.map(point => Math.abs(point.x)));
  const [entry, exit] = room.entrances.map(point => cz + point.z);
  const edited = (x, y, z, material) => materials.set(key(x, y, z), { x, y, z, material });
  const authored = new Map(room.cells.map(({ x, y, z, material }) => [key(cx + x, floor + y, cz + z), material]));
  function check(x, z, top) {
    if (!editableDungeonColumn(world, room, arrival, prior, x, z, floor, top))
      throw Error(room.name + ' conflicts with protected native terrain');
  }
  for (const point of room.cells) {
    if (point.y !== 0) continue;
    const x = cx + point.x, z = cz + point.z;
    check(x, z, floor + roof);
    footprint.add(column(x, z));
    for (let dy = 0; dy <= roof; dy++) edited(x, floor + dy, z, authored.get(key(x, floor + dy, z)) ?? air);
  }
  if (corridor) {
    const { z: wall } = WIND_CISTERN_PORTAL;
    for (let z = wall + 1; z < entry; z++) {
      check(cx, z, floor + 4);
      for (let dy = 0; dy <= 4; dy++) edited(cx, floor + dy, z, dy === 0 || dy === 4 ? shell : air);
      for (const x of [cx - 1, cx + 1]) for (const y of opening) {
        if (world.cell(x, y, z) === rock) continue;
        check(x, z, floor + 4);
        edited(x, y, z, shell);
      }
    }
    for (const y of opening) edited(cx, y, wall, air);
    const gate = GALE_COUNCIL_PORTAL.z;
    for (let x = cx - 1; x <= cx + 1; x++) {
      check(x, gate, floor + 6);
      for (const y of opening) edited(x, y, gate, shell);
    }
  }
  return Object.freeze({ changed: [...materials.values()].map(({ x, y, z }) => [x, y, z]),
    cell(x, y, z) {
      if (Math.abs(x - cx) > width || y < floor || y > floor + roof ||
          z < (corridor ? WIND_CISTERN_PORTAL.z : entry) || z > exit + Number(corridor)) return undefined;
      return materials.get(key(x, y, z))?.material;
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && Math.abs(feet - floor - 1) <= .1 && footprint.has(column(Math.floor(x), Math.floor(z))) ?
        room.name : null;
    },
  });
}
export function createAetherwildsWindCistern(world, trialCell, occupied) {
  const { x, z, fromX, fromZ } = WIND_CISTERN_PORTAL;
  if (opening.some(y => trialCell(x, y, z) !== shell || trialCell(fromX, y, fromZ) !== air))
    throw Error('Wind Cistern requires the original Wind Reliquary wall');
  return mountRoom(world, dungeonRoom14(0, 0), -2223, occupied, true);
}
export function createAetherwildsGaleCouncil(world, cistern, occupied) {
  const { x, z, fromZ } = GALE_COUNCIL_PORTAL;
  for (let X = x - 1; X <= x + 1; X++)
    if (opening.some(y => cistern.cell(X, y, fromZ) !== air || cistern.cell(X, y, z) !== shell))
      throw Error('Gale Council requires the original Wind Cistern exit');
  const beforeGate = (X, y, Z) => Z === z && Math.abs(X - x) <= 1 && opening.includes(y) ? undefined : occupied(X, y, Z);
  return mountRoom(world, dungeonRoom14(0, 1), -2200, beforeGate, false);
}
export function createAetherwildsGaleCouncilReturn(world, council, trialCell, occupied) {
  const portal = GALE_COUNCIL_RETURN_PORTAL, room = dungeonRoom14(0, 1);
  const stone = room.cells.find(point => point.x === portal.x - cx && point.z === portal.z + 2200 && point.y === 1)?.material;
  if (!stone || opening.some(y => council.cell(portal.x, y, portal.z) !== stone ||
      council.cell(portal.fromX, y, portal.fromZ) !== air ||
      trialCell(trialExit.x, y, trialExit.z) !== shell || trialCell(trialExit.x, y, trialExit.z - 1) !== air))
    throw Error('Gale Council return requires the two original closed portals');
  return createAetherwildsDungeonReturn(world, { room, name: 'Gale Council return passage',
    portal, exit: trialExit, turns, occupied });
}
