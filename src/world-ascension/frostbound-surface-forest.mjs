import { BLOCK, chunkCoord, worldKey } from '../voxel.mjs';
import { physicalRegionAt } from '../world-height.mjs';
import { WORLD_MAX_Y } from '../depth.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { admitFrostboundTree, forestModulo, frostboundForestRoll } from '../frostbound/forest-trees.mjs';
import { blackfrostWeight, frostwoodWeight, glacierlandsWeight, mirrorfrostWeight, silverwoodWeight,
  whiteExpanseWeight } from '../frostbound/mirrorfrost-weight.mjs';

const families = ['snowpine', 'snowpine', 'snowpine', 'silverbirch', 'silverbirch', 'silverbirch',
  'winterwillow', 'winterwillow', 'blackfrost', 'blackfrost'];
const upperFamilies = ['snowpine', 'frostspire', 'silverbirch', 'glacierFir', 'winterwillow', 'blackfrost'];
const ranges = { snowpine: [8, 16], frostspire: [16, 30], silverbirch: [10, 20], glacierFir: [18, 32],
  winterwillow: [12, 22], blackfrost: [5, 14] };

export function createFrostboundForest(world, read, { includeUpper } = {}) {
  const { seed } = world, chunks = new Map();
  const lx = forestModulo(seed, 12), lz = forestModulo(seed >>> 4, 12);
  const source = { seed, get: read };
  const protectedAt = (x, y, z) => world.frostboundLandmarkReserved(x, y, z) ||
    world.naturalUnderworldCutAt(x, y, z) || world.environmentCaves.get(x, y, z) !== undefined;

  function reservation(cx, cz) {
    // The source keeps upper sites and ancient roots on their own lattice.
    const dx = forestModulo(cx - lx, 12), dz = forestModulo(cz - lz, 12);
    if (dx === 0 && dz === 0) return null;
    const nearAncient = Math.min(dx, 12 - dx) <= 4 && Math.min(dz, 12 - dz) <= 4;
    return !nearAncient && dx % 3 === 0 && dz % 3 === 0 ? 'upper' : 'surface';
  }

  function build(cx, cz, slot) {
    if (!slot || slot === 'upper' && !includeUpper) return null;
    const x = cx * 16 + 8, z = cz * 16 + 8, region = v6BiomeAt(x, z, seed);
    if (region?.name !== 'snow' || region.weight < .65) return null;
    const barrens = blackfrostWeight(x, z, seed);
    const chance = .88 * (1 - .9 * whiteExpanseWeight(x, z, seed)) * (1 - .72 * glacierlandsWeight(x, z, seed)) *
      (1 - .8 * mirrorfrostWeight(x, z, seed)) * (1 - .66 * barrens);
    if (frostboundForestRoll(cx, cz, seed, 81) >= chance) return null;
    const floor = Math.max(...world._columnPlan(x, z).keys());
    const room = WORLD_MAX_Y - floor;
    const feasible = slot === 'upper' ? upperFamilies : families.filter(family => ranges[family][0] <= room);
    if (floor < 3 || floor > WORLD_MAX_Y || !feasible.length || read(x, floor + 1, z) !== BLOCK.AIR) return null;
    const silver = silverwoodWeight(x, z, seed);
    const original = frostboundForestRoll(cx, cz, seed, 38) * (1 - .62 * frostwoodWeight(x, z, seed));
    const choice = original * (1 - .94 * (silver + barrens)) + .94 * (.45 * silver + .96 * barrens);
    const family = feasible[Math.floor(choice * feasible.length)];
    const [lo, hi] = ranges[family];
    const maximum = slot === 'upper' ? hi : Math.min(hi, room);
    const height = lo + Math.floor(frostboundForestRoll(cx, cz, seed, 97) * (maximum - lo + 1));
    const tree = admitFrostboundTree(source, family, x, floor, z, height, protectedAt);
    if (!tree) return null;
    const owners = new Set();
    for (const [x, y, z] of tree) if (y > WORLD_MAX_Y) owners.add(physicalRegionAt(x, y, z).key);
    if (owners.size > 2) return null;
    return { cells: new Map(tree.map(([a, y, b, id]) => [worldKey(a, y, b), id])), owners, floor };
  }

  function chunk(cx, cz, slot) {
    const key = cx + ',' + cz;
    if (!chunks.has(key)) {
      if (chunks.size === 64) chunks.delete(chunks.keys().next().value);
      chunks.set(key, build(cx, cz, slot));
    }
    return chunks.get(key);
  }

  return Object.freeze({
    get(x, y, z) {
      if (y < 4 || y > (includeUpper ? WORLD_MAX_Y + 32 : WORLD_MAX_Y) || ![x, y, z].every(Number.isSafeInteger) ||
          (x & 15) < 3 || (x & 15) > 13 || (z & 15) < 3 || (z & 15) > 13) return undefined;
      const cx = chunkCoord(x), cz = chunkCoord(z), slot = reservation(cx, cz);
      if (y > WORLD_MAX_Y && slot !== 'upper') return undefined;
      return chunk(cx, cz, slot)?.cells.get(worldKey(x, y, z));
    },
    surfaceCandidate(cx, cz) {
      if (reservation(cx, cz) !== 'surface') return;
      const tree = chunk(cx, cz, 'surface');
      if (!tree) return;
      return tree.surfaceCandidate ??= Object.freeze({
        tx: cx, tz: cz, root: Object.freeze([cx * 16 + 8, tree.floor, cz * 16 + 8]),
        cells: Object.freeze([...tree.cells].map(([key, id]) =>
          Object.freeze([...key.split(',').map(Number), id]))),
      });
    },
    occupied(key) {
      if (!includeUpper) return false;
      const match = /^sky:(-?\d+),(-?\d+),[0-1]$/.exec(key);
      if (!match) return false;
      const cx = Number(match[1]), cz = Number(match[2]);
      return [cx, cz].every(Number.isSafeInteger) && reservation(cx, cz) === 'upper' &&
        chunk(cx, cz, 'upper')?.owners.has(key) === true;
    },
  });
}
