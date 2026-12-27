// Original Frostbound S2 tree geometry and species materials.
import { BLOCK, worldKey } from '../voxel.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';

const branches = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const caps = new Set([272, 276, 279]);
const bark = { snowpine: 370, frostspire: 371, silverbirch: 369, glacierFir: 370, winterwillow: 372,
  blackfrost: 408, frostfather: BLOCK.WOOD };
const coniferRadius = { snowpine: 3, frostspire: 2, glacierFir: 4, frostfather: 5 };

export const forestModulo = (n, d) => ((n % d) + d) % d;

export function frostboundForestRoll(cx, cz, seed, salt) {
  let hash = Math.imul(cx ^ salt, 0x7feb352d) ^ Math.imul(cz ^ seed, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

function branchRoll(x, z, seed) {
  return (Math.imul(x ^ seed, 73856093) ^ Math.imul(z + seed, 19349663)) >>> 0;
}

export function admitFrostboundTree(world, family, x, floor, z, height, protectedAt) {
  if (!caps.has(world.get(x, floor, z)) || !world.get(x, floor - 1, z) ||
      protectedAt(x, floor, z) || protectedAt(x, floor - 1, z)) return null;
  const cells = new Map();
  function put(dx, dy, dz, id) {
    if (dy < 1 || dy > height) return;
    const a = x + dx, y = floor + dy, b = z + dz, key = worldKey(a, y, b);
    if (!cells.has(key) || id === BLOCK.WOOD) cells.set(key, [a, y, b, id]);
  }
  for (let y = 1; y <= height; y++) put(0, y, 0, BLOCK.WOOD);
  const radius = coniferRadius[family];
  if (radius) {
    const tier = family === 'frostfather' ? 4 : 3;
    const start = Math.max(4, Math.floor(height * .36));
    for (let y = start; y < height; y += tier) {
      const r = Math.max(1, Math.ceil(radius * (height - y) / (height - start)));
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) + Math.abs(dz) <= r + 1) put(dx, y, dz, 406);
        if (Math.abs(dx) + Math.abs(dz) < r) put(dx, y + 1, dz, 407);
      }
    }
  } else {
    const bare = family === 'blackfrost', willow = family === 'winterwillow', radius = willow ? 4 : 3;
    for (const [index, [dx, dz]] of branches.entries()) {
      const y = Math.max(3, height - 3 - index % 2);
      const length = radius - Number(branchRoll(x + index, z, world.seed) / 4294967296 < .35);
      for (let step = 1; step <= length; step++) {
        put(dx * step, y, dz * step, BLOCK.WOOD);
        if (step === length) put(dx * step, y + 1, dz * step, BLOCK.WOOD);
      }
      if (!bare) {
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          put(dx * length + a, y + 2, dz * length + b, 407);
          put(dx * length + a, y + 1, dz * length + b, 406);
        }
        if (willow) for (let depth = 1; depth <= 3; depth++) put(dx * length, y - depth, dz * length, 406);
      }
    }
    if (!bare) for (const [dx, dz] of branches) put(dx, height, dz, 407);
  }
  const columns = new Set();
  for (const row of cells.values()) {
    const [a, y, b, id] = row, key = a + ',' + b;
    if (!columns.has(key)) {
      const region = v6BiomeAt(a, b, world.seed);
      if (region?.name !== 'snow' || region.weight < .65) return null;
      columns.add(key);
    }
    if (world.get(a, y, b) !== BLOCK.AIR || protectedAt(a, y, b)) return null;
    if ((family === 'silverbirch' || family === 'glacierFir') && id === 406 && !cells.has(worldKey(a, y + 1, b))) row[3] = 407;
    if (id === BLOCK.WOOD && (family === 'blackfrost' ||
        (a === x && b === z && !branches.some(([dx, dz]) => cells.has(worldKey(a + dx, y, b + dz)))))) row[3] = bark[family];
  }
  return [...cells.values()];
}
