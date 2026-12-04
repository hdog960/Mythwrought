import { dungeonRoom13 } from '../aetherwilds/dungeon-thirteen.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';

const room = dungeonRoom13(0, 0);
const air = 'aw:air';
const shell = allocation17()[0].ids.at(-1);
const center = { x: -1680, y: -51, z: -2249 };
export const WHISPER_GATE = Object.freeze({ x: -1726, z: center.z });
const [entry, exit] = room.entrances.map(point => center.x + point.z);
const roof = Math.max(...room.cells.map(point => point.y));
const key = (x, y, z) => [x, y, z].join(',');
export const WIND_ARCHIVE_GATE = Object.freeze({ x: exit + 1, z: center.z });

export function mountAetherwildsRoom(source, site, roofHeight, requireNatural, put, rotation = 3) {
  const [axisX, axisZ] = [[1, 0], [0, 1], [-1, 0], [0, -1]][rotation];
  const position = ({ x, z }) => [site.x + axisX * x - axisZ * z, site.z + axisZ * x + axisX * z];
  const authored = new Map(source.cells.map(point => {
    const [x, z] = position(point);
    return [key(x, site.y + point.y, z), point.material];
  }));
  for (const point of source.cells) {
    if (point.y !== 0) continue;
    const [x, z] = position(point);
    requireNatural(x, z, site.y + roofHeight);
    for (let y = site.y; y <= site.y + roofHeight; y++) put(x, y, z, authored.get(key(x, y, z)) ?? air);
  }
}

export function createAetherwildsWhisperBridge(world, gallery) {
  const floor = center.y, arrival = world.arrival();
  const testedGate = [1, 2, 3].map(dy => [WHISPER_GATE.x, floor + dy, WHISPER_GATE.z]);
  if (testedGate.some(([x, y, z]) => gallery.cell(x, y, z) !== shell || gallery.cell(x - 1, y, z) !== air))
    throw Error('Whisper Bridge requires the original Cloud Gallery wall');
  for (let dz = -1; dz <= 1; dz++) for (let dy = 1; dy <= 3; dy++) {
    const x = exit + 1, z = center.z + dz;
    if (world.cell(x, floor + dy, z) !== world.surface(x, z).stone)
      throw Error('Whisper Bridge far portal must retain its natural seal');
  }

  const materials = new Map(), changed = [];
  function put(x, y, z, material) {
    materials.set(key(x, y, z), material);
    changed.push([x, y, z]);
  }
  function requireNatural(x, z, top) {
    if (protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x, z, floor, top }))
      throw Error('Whisper Bridge conflicts with protected terrain');
  }
  mountAetherwildsRoom(room, center, roof, requireNatural, put);
  for (let x = WHISPER_GATE.x + 1; x < entry; x++) {
    for (let z = center.z - 1; z <= center.z + 1; z++) {
      requireNatural(x, z, floor + 4);
      for (let dy = 0; dy <= 4; dy++) put(x, floor + dy, z, dy === 0 || dy === 4 || z !== center.z ? shell : air);
    }
  }
  for (const [x, y, z] of testedGate) put(x, y, z, air);
  return Object.freeze({ changed,
    cell(x, y, z) {
      if (x < WHISPER_GATE.x || x > exit || y < floor || y > floor + roof || Math.abs(z - center.z) > 10) return undefined;
      return materials.get(key(x, y, z));
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && x >= entry && x <= exit && Math.abs(feet - floor - 1) <= .1 &&
        materials.has(key(Math.floor(x), floor, Math.floor(z))) ? room.name : null;
    },
  });
}

export function createAetherwildsWindArchive(world, bridge) {
  const source = dungeonRoom13(0, 1);
  const site = { x: -1658, y: center.y, z: WIND_ARCHIVE_GATE.z };
  const roof = Math.max(...source.cells.map(point => point.y));
  const [entrance, end] = source.entrances.map(point => site.x + point.z);
  if (entrance !== WIND_ARCHIVE_GATE.x) throw Error('Wind Archive entrance separates from the original bridge');
  for (let dz = -1; dz <= 1; dz++) for (let dy = 1; dy <= 3; dy++) {
    const y = site.y + dy, z = site.z + dz;
    if (bridge.cell(entrance - 1, y, z) !== air || world.cell(entrance, y, z) !== world.surface(entrance, z).stone)
      throw Error('Wind Archive requires the protected Whisper Bridge exit');
  }
  const arrival = world.arrival(), materials = new Map(), changed = [];
  mountAetherwildsRoom(source, site, roof, (x, z, top) => {
    if (protectedAetherwildsRoomColumn(world, arrival, { biome: source.biome, x, z, floor: site.y, top }))
      throw Error('Wind Archive conflicts with protected terrain');
  }, (x, y, z, material) => {
    materials.set(key(x, y, z), material);
    changed.push([x, y, z]);
  });
  return Object.freeze({ changed,
    cell(x, y, z) {
      if (x < entrance || x > end || y < site.y || y > site.y + roof || Math.abs(z - site.z) > 10) return undefined;
      return materials.get(key(x, y, z));
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && x >= entrance && x < end + 1 && Math.abs(feet - site.y - 1) <= .1 &&
        materials.has(key(Math.floor(x), site.y, Math.floor(z))) ? source.name : null;
    },
  });
}
