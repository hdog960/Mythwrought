import { BLOCK, worldKey } from '../voxel.mjs';
import { WORLD_MAX_Y } from '../depth.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../world-height.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { wildsRegionIndex } from './surface-columns.mjs';
import { buildWildsFamily, WILDS_RADIUS } from './wilds-families.mjs';

const grid = 32, maxSites = 128, maxChunks = 64;
const maxY = 75, worldRadius = 1e7;
const weights = [[0, 0, 2, 2, 3, 4, 5, 9], [0, 1, 1, 3, 4, 5, 6], [0, 5, 5, 6, 7, 8, 9],
  [0, 1, 3, 4, 5, 6], [0, 2, 3, 3, 4, 7, 8]];
function hash(a, b, c, d) {
  let n = Math.imul(a, 0x7feb352d) ^ Math.imul(b, 0x846ca68b) ^ Math.imul(c, 0x9e3779b1) ^ Math.imul(d, 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
}

function cache(map, key, value, maximum) {
  map.set(key, value);
  if (map.size > maximum) map.delete(map.keys().next().value);
  return value;
}

export function createAscensionWildsCanopies(world, readNatural, protectedAt) {
  const { seed } = world;
  const sites = new Map(), chunks = new Map();
  let previousX, previousZ, previousChunk;

  function site(tx, tz) {
    const key = tx + ',' + tz;
    if (sites.has(key)) return sites.get(key);
    for (let i = 0; i < 8; i++) {
      const x = tx * grid + 8 + hash(tx, tz, seed, 101 + i * 11) % 16;
      const z = tz * grid + 8 + hash(tx, tz, seed, 103 + i * 11) % 16;
      if (Math.abs(x) > worldRadius - WILDS_RADIUS || Math.abs(z) > worldRadius - WILDS_RADIUS) continue;
      const biome = v6BiomeAt(x, z, seed);
      if (biome?.name !== 'enchanted' || biome.weight < .82) continue;
      const region = wildsRegionIndex(x, z, seed);
      if (region === 3 && hash(tx, tz, seed, 913) % 3 === 0) break;
      const options = weights[region];
      const id = options[hash(tx, tz, seed, 107 + i * 11) % options.length];
      const column = world._columnPlan(x, z);
      if (!column.size) continue;
      const floor = Math.max(...column.keys());
      const plan = buildWildsFamily(id, x, floor, z, seed, hash(tx, tz, seed, 109 + i * 11) % 4);
      if (!plan || plan.footprint.some(([a, c]) => {
        const column = world._columnPlan(a, c);
        return !column.size || Math.max(...column.keys()) !== floor || readNatural(a, floor, c) !== column.get(floor) ||
          readNatural(a, floor - 1, c) === BLOCK.AIR || protectedAt(a, floor, c) || protectedAt(a, floor - 1, c);
      })) continue;
      const checkedColumns = new Set();
      const clear = plan.cells.every(([a, y, c]) => {
        const columnKey = a + ',' + c;
        if (!checkedColumns.has(columnKey)) {
          checkedColumns.add(columnKey);
          if (v6BiomeAt(a, c, seed)?.name !== 'enchanted') return false;
        }
        return !protectedAt(a, y, c) && readNatural(a, y, c) === BLOCK.AIR;
      });
      if (clear) return cache(sites, key, plan, maxSites);
    }
    return cache(sites, key, null, maxSites);
  }

  function chunk(cx, cz) {
    if (cx === previousX && cz === previousZ) return previousChunk;
    previousX = cx;
    previousZ = cz;
    const key = cx + ',' + cz;
    if (chunks.has(key)) return previousChunk = chunks.get(key);

    const rows = new Map(), upper = new Set();
    const x0 = cx * 16, z0 = cz * 16;
    for (let tx = Math.floor((x0 - WILDS_RADIUS) / grid); tx <= Math.floor((x0 + 15 + WILDS_RADIUS) / grid); tx++) {
      for (let tz = Math.floor((z0 - WILDS_RADIUS) / grid); tz <= Math.floor((z0 + 15 + WILDS_RADIUS) / grid); tz++) {
        const plan = site(tx, tz);
        if (!plan) continue;
        for (const [x, y, z, id] of plan.cells) {
          if (x < x0 || x > x0 + 15 || z < z0 || z > z0 + 15) continue;
          rows.set(worldKey(x, y, z), id);
          if (y > WORLD_MAX_Y) upper.add(runtimeMeshKey(cx, cz, runtimeSectionForY(y)));
        }
      }
    }
    return previousChunk = cache(chunks, key, { rows, upper }, maxChunks);
  }

  return Object.freeze({
    // Read-only provenance: every admitted site whose envelope reaches column
    // (x, z), with its whole plan. Uses the same cached site decision as get().
    sitesNear(x, z) {
      if (![x, z].every(Number.isSafeInteger)) return [];
      const found = [];
      for (let tx = Math.floor((x - WILDS_RADIUS) / grid); tx <= Math.floor((x + WILDS_RADIUS) / grid); tx++)
        for (let tz = Math.floor((z - WILDS_RADIUS) / grid); tz <= Math.floor((z + WILDS_RADIUS) / grid); tz++) {
          const plan = site(tx, tz);
          if (plan) found.push({ site: [tx, tz], plan });
        }
      return found;
    },
    get(x, y, z) {
      if (y < 1 || y > maxY || ![x, y, z].every(Number.isSafeInteger) || Math.max(Math.abs(x), Math.abs(z)) > worldRadius)
        return undefined;
      return chunk(Math.floor(x / 16), Math.floor(z / 16)).rows.get(worldKey(x, y, z));
    },
    occupied(owner) {
      const match = /^sky:(-?\d+),(-?\d+),(\d+)$/.exec(owner);
      return Boolean(match && +match[3] < runtimeSectionForY(maxY) && Math.max(Math.abs(+match[1]), Math.abs(+match[2])) <= 625000 &&
        chunk(+match[1], +match[2]).upper.has(owner));
    },
  });
}
