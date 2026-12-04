import { architecture18 } from '../aetherwilds/architecture-eighteen.mjs';
import { architecture19 } from '../aetherwilds/architecture-nineteen.mjs';

const air = 'aw:air';
export const ELDERWOOD_WORKPLACES = Object.freeze([
  ['aw:root-archivist', () => architecture19(1, 1), [-2269, 33, -1791]],
  ['aw:leaf-weaver', () => architecture19(1, 0), [-2276, 45, -1892]],
  ['aw:seed-trader', () => architecture18(1, 0), [-2185, 54, -1777]],
  ['aw:canopy-healer', () => architecture18(1, 1), [-2311, 50, -1927]],
].map(([id, build, center]) => Object.freeze({ id, build, center: Object.freeze(center) })));
const catchmentSites = [
  [0, [-1928, 36, -2004], 1],
  [1, [-2234, 45, -1892], 0],
  [2, [-2005, 46, -1604], 0],
  [3, [-764, 27, -673], 1],
  [4, [-1922, 40, -2476], 1],
  [5, [-2341, 28, -2350], 1],
];
const column = (x, z) => x + ',' + z;
const key = (x, y, z) => x + ',' + y + ',' + z;

function mountWorkplace(world, room, [cx, floor, cz], rotation = 1) {
  const cos = 1 - rotation, sin = rotation;
  const translate = (x, z) => [cx + cos * x - sin * z, cz + sin * x + cos * z];
  const footprint = room.cells.filter(cell => cell.y === 0);
  const cells = new Map(), floors = new Set();
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  function put(x, y, z, id) {
    min[0] = Math.min(min[0], x);
    min[1] = Math.min(min[1], y);
    min[2] = Math.min(min[2], z);
    max[0] = Math.max(max[0], x);
    max[1] = Math.max(max[1], y);
    max[2] = Math.max(max[2], z);
    cells.set(key(x, y, z), id);
  }
  const putPier = (x, z, ground, top, material) => {
    if (world.cell(x, ground, z) === air) return false;
    for (let y = ground + 1; y <= top; y++) if (world.cell(x, y, z) !== air) return false;
    for (let y = ground + 1; y <= top; y++) put(x, y, z, material);
    return true;
  };

  // Every authored voxel is mounted into clear space above the original land.
  for (const { x, y, z, material } of room.cells) {
    const [X, Z] = translate(x, z), Y = floor + y;
    if (world.cell(X, Y, Z) !== air) return null;
    put(X, Y, Z, material);
    if (y === 0) floors.add(column(X, Z));
  }
  const braced = new Set();
  let piers = 0;
  for (const { x, z, material } of footprint) {
    const [X, Z] = translate(x, z), surface = world.surface(X, Z);
    if (surface.biome !== room.biome || surface.height >= floor) return null;
    if (x % 4 === 0 && z % 4 === 0 && putPier(X, Z, surface.height, floor - 1, material)) {
      braced.add(column(x < 0, z < 0));
      piers++;
    }
  }
  if (piers < 12 || braced.size !== 4) return null;

  const tread = footprint.find(({ x, z }) => x === 0 && z === 0).material;
  for (const { x, z } of room.entrances) {
    let step = floor, attached = false;
    for (let distance = 1; distance <= 12; distance++) {
      const [X, Z] = translate(x, z + Math.sign(z) * distance);
      const ground = world.surface(X, Z).height;
      const next = Math.max(ground, step - 1);
      if (Math.abs(next - step) > 1 || world.cell(X, next + 1, Z) !== air ||
          world.cell(X, next + 2, Z) !== air || !putPier(X, Z, ground, next, tread)) return null;
      step = next;
      if (step === ground && distance >= 3) {
        attached = true;
        break;
      }
    }
    if (!attached) return null;
  }
  const [minX, minY, minZ] = min, [maxX, maxY, maxZ] = max;
  return {
    minY, maxY,
    cell(x, y, z) {
      if (x >= minX && x <= maxX && y >= minY && y <= maxY && z >= minZ && z <= maxZ) return cells.get(key(x, y, z));
    },
    nameAt({ x, feet, z, onGround }) {
      return onGround && Math.abs(feet - floor - 1) <= .1 &&
        floors.has(column(Math.floor(x), Math.floor(z))) ? room.name : null;
    },
  };
}

export function createAetherwildsWorkplaces(world) {
  const placed = [
    ...ELDERWOOD_WORKPLACES.map(({ build, center }) => mountWorkplace(world, build(), center)),
    ...catchmentSites.map(([biome, center, rotation]) => mountWorkplace(world, architecture18(biome, 2), center, rotation)),
  ].filter(Boolean);
  const minY = Math.min(...placed.map(site => site.minY)), maxY = Math.max(...placed.map(site => site.maxY));
  return Object.freeze({
    cell(x, y, z) {
      if (y < minY || y > maxY) return undefined;
      for (const workplace of placed) {
        const cell = workplace.cell(x, y, z);
        if (cell !== undefined) return cell;
      }
    },
    nameAt(pose) {
      for (const workplace of placed) {
        const name = workplace.nameAt(pose);
        if (name) return name;
      }
      return null;
    },
  });
}
