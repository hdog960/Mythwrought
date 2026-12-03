import { blackfrostWeight, glacierlandsWeight, whiteExpanseWeight } from '../frostbound/mirrorfrost-weight.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { BLOCK, terrainHeight, worldKey } from '../voxel.mjs';
import { frostboundWindField } from './frostbound-ground.mjs';

// Frostbound S3/S4 at 9546093f7. Use the receiving terrain and the existing
// registered shapes, with the original pockets, support and material rules.
const surfaceMaterials = [271, 273, 274, 281, 283, 306];
const winter = new Set([272, 276, 279]);
const pockets = [[3, 3], [3, 12], [12, 3], [12, 12], [12, 8, 370]];
const pocketPositions = new Set(pockets.map(([x, z]) => x * 16 + z));
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function roll(x, z, seed, salt) {
  let hash = Math.imul(x ^ salt, 0x7feb352d) ^ Math.imul(z ^ seed, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

function material(x, z, seed) {
  if (blackfrostWeight(x, z, seed) >= .62) return 274;
  if (glacierlandsWeight(x, z, seed) >= .58) return frostboundWindField(x, z, seed) >= .45 ? 281 : 274;
  if (whiteExpanseWeight(x, z, seed) >= .5) return frostboundWindField(x, z, seed) >= .5 ? 273 : 274;
  return surfaceMaterials[Math.floor(roll(x, z, seed, 733) * surfaceMaterials.length)];
}

export function createAscensionFrostboundGroundDetails(world, readNatural) {
  const { seed } = world, chunks = new Map();
  const protectedAt = (x, y, z) => world.naturalUnderworldCutAt(x, y, z) || world.environmentCaves.get(x, y, z) !== undefined;

  function build(cx, cz) {
    const cells = new Map();
    for (const [dx, dz, stump] of pockets) {
      const x = cx * 16 + dx, z = cz * 16 + dz, region = v6BiomeAt(x, z, seed);
      if (region?.name !== 'snow' || region.weight < (stump ? .8 : .72) || roll(x, z, seed, 719) >= (stump ? .24 : .48)) continue;
      const column = world._columnPlan(x, z);
      const floor = column.size ? Math.max(...column.keys()) : terrainHeight(x, z, seed), y = floor + 1;
      if (y > 17 || !winter.has(readNatural(x, floor, z)) || !readNatural(x, floor - 1, z) ||
          [floor - 1, floor, y, y + 1].some(height => protectedAt(x, height, z)) ||
          readNatural(x, y, z) !== BLOCK.AIR || readNatural(x, y + 1, z) !== BLOCK.AIR ||
          neighbors.some(([a, b]) => !readNatural(x + a, floor - 1, z + b) || protectedAt(x + a, floor - 1, z + b))) continue;
      cells.set(worldKey(x, y, z), stump ?? material(x, z, seed));
    }
    return cells;
  }

  return (x, y, z) => {
    if (y < 3 || y > 17 || !pocketPositions.has((x & 15) * 16 + (z & 15)) ||
        ![x, y, z].every(Number.isSafeInteger)) return undefined;
    const cx = Math.floor(x / 16), cz = Math.floor(z / 16), key = cx + ',' + cz;
    if (!chunks.has(key)) {
      if (chunks.size === 64) chunks.delete(chunks.keys().next().value);
      chunks.set(key, build(cx, cz));
    }
    return chunks.get(key).get(worldKey(x, y, z));
  };
}
