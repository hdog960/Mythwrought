import { MATERIAL14 } from '../aetherwilds/architecture-fourteen.mjs';
import { MATERIAL15 } from '../aetherwilds/architecture-fifteen.mjs';
import { dungeonRoom15 } from '../aetherwilds/dungeon-fifteen.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';
import { mountAetherwildsRoom } from './aetherwilds-whisper-bridge.mjs';
import { createAetherwildsVerdantReturn } from './aetherwilds-wind-council.mjs';

const air = 'aw:air', rock = 'aw:verdant-stone', shell = allocation17()[0].ids.at(-1);
const councilWall = MATERIAL14[0][0], retreatWall = MATERIAL15[0][0];
const key = (x, y, z) => [x, y, z].join(',');
const column = (x, z) => x + ',' + z;
const opening = [1, 2, 3];
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const petalVault = dungeonRoom15(0, 2), galeRetreat = dungeonRoom15(0, 3);
export const PETAL_VAULT_PORTAL = Object.freeze({ x: -1791, y: -50, z: -2189, fromX: -1791, fromZ: -2190 });
export const GALE_RETREAT_PORTAL = Object.freeze({ x: -1791, y: -50, z: -2160, fromX: -1791, fromZ: -2161 });
export const GALE_RETREAT_RETURN_PORTAL = Object.freeze({ x: -1782, y: -58, z: -2156, fromX: -1782, fromZ: -2155 });
const councilExit = { x: -1783, z: -2193 };
const descent = [
  [-1791, -2160, -51], [-1791, -2159, -52], [-1791, -2158, -53], [-1791, -2157, -54],
  [-1790, -2157, -55], [-1789, -2157, -56], [-1788, -2157, -57], [-1787, -2157, -58], [-1786, -2157, -59],
];
const returnTurns = [[-1782, -2157, -59], [-1782, -2185, -59], [-1782, -2193, -51]];

function mount(world, room, center, occupied, corridor = []) {
  const arrival = world.arrival(), materials = new Map();
  const roof = Math.max(...room.cells.map(point => point.y)), width = Math.max(...room.cells.map(point => Math.abs(point.x)));
  const [entry, exit] = room.entrances.map(point => center.z + point.z);
  const put = (x, y, z, material) => materials.set(key(x, y, z), { x, y, z, material });
  function requireNatural(x, z, floor, top) {
    if (protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x, z, floor, top }))
      throw Error(room.name + ' conflicts with protected terrain at ' + column(x, z));
    for (let y = floor; y <= top; y++) if (occupied(x, y, z) !== undefined)
      throw Error(room.name + ' overlaps an original room at ' + key(x, y, z));
  }
  mountAetherwildsRoom(room, center, roof, (x, z, top) => requireNatural(x, z, center.y, top), put, false);
  const path = new Set(corridor.map(([x, z]) => column(x, z)));
  for (const [x, z, floor] of corridor) {
    requireNatural(x, z, floor, floor + 5);
    for (let dy = 0; dy <= 5; dy++) put(x, floor + dy, z, dy === 0 || dy === 5 ? shell : air);
    for (const [dx, dz] of neighbors) {
      const X = x + dx, Z = z + dz;
      if (path.has(column(X, Z)) || Z >= entry && materials.has(key(X, center.y, Z)) ||
          X === GALE_RETREAT_PORTAL.fromX && Z === GALE_RETREAT_PORTAL.fromZ) continue;
      for (let dy = 1; dy <= 4; dy++) {
        const y = floor + dy, existing = occupied(X, y, Z);
        if (existing !== undefined && existing !== air || world.cell(X, y, Z) === rock) continue;
        requireNatural(X, Z, floor, floor + 5);
        put(X, y, Z, shell);
      }
    }
  }
  const changed = [...materials.values()].map(({ x, y, z }) => [x, y, z]);
  const zMin = Math.min(entry, ...corridor.map(point => point[1] - 1));
  const yMax = Math.max(center.y + roof, ...corridor.map(point => point[2] + 5));
  return Object.freeze({ changed,
    cell(x, y, z) {
      if (Math.abs(x - center.x) > width || y < center.y || y > yMax || z < zMin || z > exit) return undefined;
      return materials.get(key(x, y, z))?.material;
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && z >= entry && z < exit + 1 && Math.abs(feet - center.y - 1) <= .1 &&
        materials.has(key(Math.floor(x), center.y, Math.floor(z))) ? room.name : null;
    },
  });
}
function exactExit(world, prior, portal) {
  return opening.every(dy => {
    const y = portal.y + dy - 1;
    return prior.cell(portal.fromX, y, portal.fromZ) === air && world.cell(portal.x, y, portal.z) === rock;
  });
}
export function createAetherwildsPetalVault(world, council, occupied) {
  if (!exactExit(world, council, PETAL_VAULT_PORTAL)) throw Error('Petal vault requires the sealed Gale Council exit');
  return mount(world, petalVault, { x: -1791, y: -51, z: -2175 }, occupied);
}
export function createAetherwildsGaleRetreat(world, vault, occupied) {
  if (!exactExit(world, vault, GALE_RETREAT_PORTAL)) throw Error('Gale retreat requires the sealed Petal vault exit');
  return mount(world, galeRetreat, { x: -1786, y: -59, z: -2140 }, occupied, descent);
}
export function createAetherwildsGaleRetreatReturn(world, retreat, council, occupied) {
  const portal = GALE_RETREAT_RETURN_PORTAL;
  if (opening.some(dy => {
    const y = portal.y + dy - 1;
    return retreat.cell(portal.x, y, portal.z) !== retreatWall || retreat.cell(portal.fromX, y, portal.fromZ) !== air ||
      council.cell(councilExit.x, -51 + dy, councilExit.z) !== councilWall ||
      council.cell(councilExit.x - 1, -51 + dy, councilExit.z) !== air;
  })) throw Error('Gale retreat return requires the original retreat and Council portals');
  return createAetherwildsVerdantReturn(world, { room: galeRetreat, name: 'Gale retreat return passage',
    portal, exit: councilExit, turns: returnTurns, occupied });
}
