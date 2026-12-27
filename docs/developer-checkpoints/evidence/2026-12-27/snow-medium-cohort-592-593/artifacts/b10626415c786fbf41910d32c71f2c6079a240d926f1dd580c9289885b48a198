import { dungeonRoom12 } from '../aetherwilds/dungeons-twelve.mjs';
import { allocation17 } from '../aetherwilds/materials-seventeen.mjs';

const room = dungeonRoom12(0, 2);
const air = 'aw:air';
const shell = allocation17()[0].ids.at(-1);
const key = (x, y, z) => [x, y, z].join(',');

export function protectedAetherwildsRoomColumn(world, arrival, { biome, x, z, floor, top }) {
  const surface = world.surface(x, z);
  if (surface.biome !== biome || surface.height < top + 8 || world.cell(x, top + 1, z) === air ||
      world.cell(x, floor - 1, z) === air || world.wonderSite(Math.floor(x / 192), Math.floor(z / 192)) ||
      Math.abs(x - Math.floor(arrival.x)) <= 8 && Math.abs(z - Math.floor(arrival.z)) <= 8) return true;
  for (let j = Math.floor((z - 2) / 256); j <= Math.floor((z + 2) / 256); j++) {
    for (let i = Math.floor((x - 2) / 256); i <= Math.floor((x + 2) / 256); i++) {
      const ramp = world.entrance(i, j);
      if (ramp && x >= ramp.start - 2 && x <= ramp.end + 5 && Math.abs(z - ramp.z) <= 4) return true;
    }
  }
  for (let j = Math.floor((z - 2) / 128); j <= Math.floor((z + 2) / 128); j++) {
    for (let i = Math.floor((x - 2) / 128); i <= Math.floor((x + 2) / 128); i++) {
      const trail = [...(world.deepRoute(i, j) ?? []), ...world.endpointPads(i, j)];
      if (trail.some(point => Math.abs(point.x - x) <= 2 && Math.abs(point.z - z) <= 2)) return true;
    }
  }
  for (let y = floor; y <= top; y++) {
    const material = world.cell(x, y, z);
    if (material !== air && material !== surface.stone) return true;
  }
  return false;
}

export function createAetherwildsCloudGallery(world, trial) {
  const exit = trial.plan.bounds.R;
  const center = { x: exit + 29, y: trial.plan.bounds.minY, z: trial.plan.anchors[1].z };
  const { first, last, front, back, top } = { first: center.x - 14, last: center.x + 14,
    front: center.z - 12, back: center.z + 12, top: center.y + 8 };
  const gate = [1, 2, 3].map(dy => [exit, center.y + dy, center.z]);
  if (!trial.open || trial.plan.rotation !== 3 ||
      gate.some(cell => trial.cell(...cell) !== shell || trial.cell(cell[0] - 1, cell[1], cell[2]) !== air))
    throw Error('Cloud Gallery requires the original supported trial exit');
  const arrival = world.arrival();
  const authored = new Map(room.cells.map(({ x, y, z, material }) =>
    [key(center.x + z, center.y + y, center.z - x), material]));
  const materials = new Map(), changed = [];
  function put(x, y, z, material) {
    materials.set(key(x, y, z), material);
    changed.push([x, y, z]);
  }
  for (let x = exit + 1; x <= last; x++) {
    const corridor = x < first;
    const minZ = corridor ? center.z - 1 : front, maxZ = corridor ? center.z + 1 : back;
    const ceiling = corridor ? center.y + 4 : top;
    for (let z = minZ; z <= maxZ; z++) {
      if (protectedAetherwildsRoomColumn(world, arrival, { biome: room.biome, x, z, floor: center.y, top: ceiling }))
        throw Error('Cloud Gallery conflicts with protected terrain');
      for (let y = center.y; y <= ceiling; y++) {
        const border = z === minZ || z === maxZ || x === last || x === first && z !== center.z;
        const material = authored.get(key(x, y, z)) ?? (y === center.y || y === ceiling || border ? shell : air);
        put(x, y, z, material);
      }
    }
  }
  for (const [x, y, z] of gate) put(x, y, z, air);
  return Object.freeze({ changed, center: Object.freeze(center),
    observe({ x, feet, z, onGround }) {
      return onGround && Math.floor(x) === center.x && Math.floor(z) === center.z &&
        Math.abs(feet - center.y - 1) <= .06 ? { x: center.x, y: center.y + 1, z: center.z } : null;
    },
    cell(x, y, z) {
      if (x < exit || x > last || y < center.y || y > top || z < front || z > back) return undefined;
      return materials.get(key(x, y, z));
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && x >= first && x <= last && z > front && z < back &&
        Math.abs(feet - center.y - 1) <= .1 ? room.name : null;
    },
  });
}
