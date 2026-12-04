// The original discovery atlas supplies bounded, per-region mountain probes.
import { BLOCK, worldKey } from '../voxel.mjs';
import { physicalRegionAt } from '../world-height.mjs';
import { planMountainSubregionAt } from '../manual-biomes/shattered-peaks-subregions.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { surveyGlassCathedral } from './glass-cathedral.mjs';
import { surveyEchoingHall } from './echoing-hall.mjs';

const tileSize = 128, margin = 3, width = tileSize - 2 * margin;
const variants = 6, probes = 8192, tileLimit = 32;
const cathedral = { region: 'crystal-escarpments', low: 27, high: 218, survey: surveyGlassCathedral,
  poses: [0, 1, 2, 3].map(turn => ({ turn, span: 6 })) };
const echoingHall = { region: 'broken-ridges', low: 25, high: 136, survey: surveyEchoingHall,
  poses: ['x', 'z'].map(axis => ({ axis })) };

function tileHash(seed, tx, tz) {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(tx, 0x7feb352d) ^ Math.imul(tz, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function createAscensionPeaksDiscoveries(world, peaks, read, { includeEchoingHall } = {}) {
  const { seed } = world;
  const source = { seed, get: read, originalNatural: peaks.originalNatural, terraceColumn: peaks.terraceColumn,
    edits: new Map(), environmentCaves: world.environmentCaves };
  const tiles = new Map();
  let active;

  function survey(tx, tz, roll, recipe) {
    const inside = ([x, , z]) => Math.floor(x / tileSize) === tx && Math.floor(z / tileSize) === tz;
    const reservedAt = (x, y, z) => world.naturalUnderworldCutAt(x, y, z);
    for (let start = 0; start < probes; start += variants) {
      const index = (roll + start / variants * 191) % (width * width);
      const x = tx * tileSize + margin + index % width, z = tz * tileSize + margin + Math.floor(index / width);
      if (planMountainSubregionAt(x, z, seed) !== recipe.region) continue;
      const terrace = peaks.terraceColumn(x, z);
      if (!terrace || terrace.topY < recipe.low || terrace.topY > recipe.high) continue;
      for (let i = start; i < Math.min(start + variants, probes); i++) {
        const pose = recipe.poses[(i + (roll >>> 13)) % variants];
        if (!pose) continue;
        const formation = recipe.survey(source, { x, z, ...pose, reservedAt });
        if (!formation || ![...formation.cells, ...formation.route, ...formation.footings].every(inside)) continue;
        const cells = new Map(formation.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
        const shaped = { get: (x, y, z) => cells.get(worldKey(x, y, z)) ?? read(x, y, z) };
        const route = formation.route.map(([x, feet, z]) => ({ x, feet, z }));
        if (traverseRetainedDescent(shaped, route).reached !== route.length ||
            traverseRetainedDescent(shaped, route.toReversed()).reached !== route.length) continue;
        const owners = new Set(formation.cells.map(([x, y, z]) => physicalRegionAt(x, y, z).key));
        const heights = formation.cells.map(([, y]) => y);
        return { cells, owners, x, z, bottom: Math.min(...heights), top: Math.max(...heights) };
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
      const roll = tileHash(seed, tx, tz);
      const formation = ((roll >>> 20) & 3) === 0 ?
        survey(tx, tz, roll, cathedral) ?? (includeEchoingHall && (roll & 3) === 2 ? survey(tx, tz, roll, echoingHall) : null) :
        null;
      tiles.set(key, { tx, tz, formation });
    }
    active = tiles.get(key);
    return active.formation;
  }
  return Object.freeze({
    get(x, y, z) {
      if (y < (includeEchoingHall ? 25 : 27) || y > 228 || ![x, y, z].every(Number.isSafeInteger)) return undefined;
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
