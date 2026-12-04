// Version 3 of the original discovery atlas supplies the crystal-escarpment probes.
import { BLOCK, worldKey } from '../voxel.mjs';
import { physicalRegionAt } from '../world-height.mjs';
import { planMountainSubregionAt } from '../manual-biomes/shattered-peaks-subregions.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { surveyGlassCathedral } from './glass-cathedral.mjs';

const tileSize = 128, margin = 3, width = tileSize - 2 * margin;
const variants = 6, probes = 8192, tileLimit = 32;

function tileHash(seed, tx, tz) {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(tx, 0x7feb352d) ^ Math.imul(tz, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function createAscensionGlassCathedrals(world, peaks, read) {
  const { seed } = world;
  const source = { seed, get: read, originalNatural: peaks.originalNatural, terraceColumn: peaks.terraceColumn,
    edits: new Map(), environmentCaves: world.environmentCaves };
  const tiles = new Map();
  let active;

  function survey(tx, tz) {
    const roll = tileHash(seed, tx, tz);
    if (((roll >>> 20) & 3) !== 0) return null;
    const inside = ([x, , z]) => Math.floor(x / tileSize) === tx && Math.floor(z / tileSize) === tz;
    const reservedAt = (x, y, z) => world.naturalUnderworldCutAt(x, y, z);
    for (let start = 0; start < probes; start += variants) {
      const index = (roll + start / variants * 191) % (width * width);
      const x = tx * tileSize + margin + index % width, z = tz * tileSize + margin + Math.floor(index / width);
      if (planMountainSubregionAt(x, z, seed) !== 'crystal-escarpments') continue;
      const terrace = peaks.terraceColumn(x, z);
      if (!terrace || terrace.topY < 27 || terrace.topY > 218) continue;
      for (let i = start; i < Math.min(start + variants, probes); i++) {
        const turn = (i + (roll >>> 13)) % variants;
        if (turn >= 4) continue;
        const formation = surveyGlassCathedral(source, { x, z, turn, span: 6, reservedAt });
        if (!formation || ![...formation.cells, ...formation.route, ...formation.footings].every(inside)) continue;
        const cells = new Map(formation.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
        const shaped = { get: (x, y, z) => cells.get(worldKey(x, y, z)) ?? read(x, y, z) };
        const route = formation.route.map(([x, feet, z]) => ({ x, feet, z }));
        if (traverseRetainedDescent(shaped, route).reached !== route.length ||
            traverseRetainedDescent(shaped, route.toReversed()).reached !== route.length) continue;
        const owners = new Set(formation.cells.map(([x, y, z]) => physicalRegionAt(x, y, z).key));
        return { cells, owners, x, z, bottom: formation.origin[1] - 2, top: formation.crest[1] };
      }
    }
    return null;
  }

  function tile(x, z) {
    const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize);
    if (active?.tx === tx && active.tz === tz) return active.formation;
    if (Math.max(Math.abs(tx), Math.abs(tz)) > 78000) return null;
    const key = tx + ',' + tz;
    if (!tiles.has(key)) {
      if (tiles.size === tileLimit) tiles.delete(tiles.keys().next().value);
      tiles.set(key, { tx, tz, formation: survey(tx, tz) });
    }
    active = tiles.get(key);
    return active.formation;
  }
  return Object.freeze({
    get(x, y, z) {
      if (y < 27 || y > 228 || ![x, y, z].every(Number.isSafeInteger)) return undefined;
      const plan = tile(x, z);
      if (!plan || y < plan.bottom || y > plan.top || Math.abs(x - plan.x) > 6 || Math.abs(z - plan.z) > 6)
        return undefined;
      return plan.cells.get(worldKey(x, y, z));
    },
    occupied(key) {
      const match = /^sky:(-?\d+),(-?\d+),[0-9]+$/.exec(key);
      if (!match) return false;
      const x = Number(match[1]) * 16, z = Number(match[2]) * 16;
      return [x, z].every(Number.isSafeInteger) && tile(x, z)?.owners.has(key) === true;
    },
  });
}
