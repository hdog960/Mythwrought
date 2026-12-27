import { dungeonRoom13 } from '../aetherwilds/dungeon-thirteen.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';
import { protectedAetherwildsRoomColumn } from './aetherwilds-cloud-gallery.mjs';

const room = dungeonRoom13(0, 0);
const air = 'aw:air';
const shell = allocation17()[0].ids.at(-1);
const signedCenter = { x: -1680, y: -51, z: -2249 };
export const WHISPER_GATE = Object.freeze({ x: -1726, z: signedCenter.z });
export const WIND_ARCHIVE_GATE = Object.freeze({ x: signedCenter.x + room.entrances[1].z + 1, z: signedCenter.z });
const roof = Math.max(...room.cells.map(point => point.y));
const key = (x, y, z) => [x, y, z].join(',');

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

export function createAetherwildsWhisperBridge(world, gallery, { south = false } = {}) {
  const parent = gallery.center;
  const center = south ? { x: parent.x + 42, y: parent.y, z: parent.z } : signedCenter;
  const gate = south ? { x: parent.x + 12, z: parent.z } : WHISPER_GATE;
  const [entry, exit] = room.entrances.map(point => center.x + point.z);
  const project = (x, z) => south ? [parent.x + parent.z - z, parent.z + x - parent.x] : [x, z];
  const local = (x, z, offset = 0) => south ? [parent.x + z - parent.z, parent.z + parent.x - x + offset] : [x, z];
  const floor = center.y, arrival = world.arrival();
  const approach = gate.x - (south ? 2 : 1);
  function authoredCell(x, y, z) {
    const [X, Z] = project(x, z);
    return gallery.cell(X, y, Z);
  }
  const testedGate = [1, 2, 3].map(dy => [gate.x, floor + dy, gate.z]);
  if (testedGate.some(([x, y, z]) => authoredCell(x, y, z) !== shell || authoredCell(approach, y, z) !== air ||
      south && authoredCell(x - 1, y, z) !== 'aw:windstone'))
    throw Error('Whisper Bridge requires the original Cloud Gallery wall');
  for (let dz = -1; dz <= 1; dz++) for (let dy = 1; dy <= 3; dy++) {
    const [x, z] = project(exit + 1, center.z + dz);
    if (world.cell(x, floor + dy, z) !== world.surface(x, z).stone)
      throw Error('Whisper Bridge far portal must retain its natural seal');
  }

  const materials = new Map(), changed = [];
  function put(x, y, z, material) {
    materials.set(key(x, y, z), material);
    const [X, Z] = project(x, z);
    changed.push([X, y, Z]);
  }
  function requireNatural(x, z, top) {
    const [X, Z] = project(x, z);
    if (protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x: X, z: Z, floor, top }))
      throw Error('Whisper Bridge conflicts with protected terrain');
  }
  mountAetherwildsRoom(room, center, roof, requireNatural, put);
  for (let x = gate.x + 1; x < entry; x++) {
    for (let z = center.z - 1; z <= center.z + 1; z++) {
      requireNatural(x, z, floor + 4);
      for (let dy = 0; dy <= 4; dy++) put(x, floor + dy, z, dy === 0 || dy === 4 || z !== center.z ? shell : air);
    }
  }
  for (const [x, y, z] of testedGate) {
    put(x, y, z, air);
    if (south) put(x - 1, y, z, air);
  }
  const [x, z] = project(exit + 1, center.z), [fromX, fromZ] = project(exit, center.z);
  return Object.freeze({ changed, center: Object.freeze(center), exit, project, local,
    archiveGate: Object.freeze({ x, z, fromX, fromZ }),
    cell(x, y, z) {
      const [X, Z] = local(x, z);
      if (X <= approach || X > exit || y < floor || y > floor + roof || Math.abs(Z - center.z) > 10) return undefined;
      return materials.get(key(X, y, Z));
    },
    nameAt({ x, feet, z, onGround }) {
      const [X, Z] = local(x, z, 1);
      return onGround && X >= entry && X <= exit && Math.abs(feet - floor - 1) <= .1 &&
        materials.has(key(Math.floor(X), floor, Math.floor(Z))) ? room.name : null;
    },
  });
}

export function createAetherwildsWindArchive(world, bridge) {
  const source = dungeonRoom13(0, 1);
  const { center, exit, project, local } = bridge;
  const site = { x: center.x + 22, y: center.y, z: center.z };
  const roof = Math.max(...source.cells.map(point => point.y));
  const [entrance, end] = source.entrances.map(point => site.x + point.z);
  if (entrance !== exit + 1) throw Error('Wind Archive entrance separates from the original bridge');
  for (let dz = -1; dz <= 1; dz++) for (let dy = 1; dy <= 3; dy++) {
    const y = site.y + dy, z = site.z + dz;
    const [X, Z] = project(entrance, z), [wallX, wallZ] = project(exit, z);
    if (bridge.cell(wallX, y, wallZ) !== air || world.cell(X, y, Z) !== world.surface(X, Z).stone)
      throw Error('Wind Archive requires the protected Whisper Bridge exit');
  }
  const arrival = world.arrival(), materials = new Map(), changed = [];
  mountAetherwildsRoom(source, site, roof, (x, z, top) => {
    const [X, Z] = project(x, z);
    if (protectedAetherwildsRoomColumn(world, arrival, { biome: source.biome, x: X, z: Z, floor: site.y, top }))
      throw Error('Wind Archive conflicts with protected terrain');
  }, (x, y, z, material) => {
    materials.set(key(x, y, z), material);
    const [X, Z] = project(x, z);
    changed.push([X, y, Z]);
  });
  return Object.freeze({ changed,
    cell(x, y, z) {
      const [X, Z] = local(x, z);
      if (X < entrance || X > end || y < site.y || y > site.y + roof || Math.abs(Z - site.z) > 10) return undefined;
      return materials.get(key(X, y, Z));
    },
    nameAt({ x, feet, z, onGround }) {
      const [X, Z] = local(x, z, 1);
      return onGround && X >= entrance && X < end + 1 && Math.abs(feet - site.y - 1) <= .1 &&
        materials.has(key(Math.floor(X), site.y, Math.floor(Z))) ? source.name : null;
    },
  });
}
