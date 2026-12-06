// The original discovery atlas supplies bounded, per-region mountain probes.
import { BLOCK, worldKey } from '../voxel.mjs';
import { physicalRegionAt, PHYSICAL_MAX_Y } from '../world-height.mjs';
import { planMountainSubregionAt } from '../manual-biomes/shattered-peaks-subregions.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';
import { surveyGlassCathedral } from './glass-cathedral.mjs';
import { surveyEchoingHall } from './echoing-hall.mjs';
import { surveyObsidianCrown } from './obsidian-crown.mjs';
import { surveyCrystalSanctuary } from './crystal-sanctuary.mjs';
import { surveyVaultOfStone } from './vault-of-stone.mjs';
import { surveyDragonspineRidge } from './dragonspine-ridge.mjs';
import { surveySleepingColossus } from './sleeping-colossus.mjs';
import { surveyWorldscar } from './worldscar.mjs';
import { surveyStarwatchObservatory } from './starwatch-observatory.mjs';
import { surveyLostValley } from './lost-valley.mjs';
import { surveyMarbleLabyrinth } from './marble-labyrinth.mjs';

const tileSize = 128, margin = 3, width = tileSize - 2 * margin;
const variants = 6, probes = 8192, tileLimit = 32;
const noDiscoveries = Object.freeze([]);
const cathedral = { region: 'crystal-escarpments', low: 27, high: 218, survey: surveyGlassCathedral,
  poses: [0, 1, 2, 3].map(turn => ({ turn, span: 6 })) };
const axisPoses = ['x', 'z'].map(axis => ({ axis }));
const echoingHall = { region: 'broken-ridges', low: 25, high: 136, survey: surveyEchoingHall, poses: axisPoses };
const obsidianCrown = { region: 'crown-peaks', low: 25, high: 133, survey: surveyObsidianCrown, poses: axisPoses };
const crystalSanctuary = { region: 'crystal-escarpments', low: 25, high: 133, survey: surveyCrystalSanctuary, poses: axisPoses };
const vaultOfStone = { region: 'broken-ridges', low: 31, high: 240, survey: surveyVaultOfStone,
  poses: [0, 1, 2, 3].map(turn => ({ turn })) };
const dragonspineRidge = { regions: ['broken-ridges', 'crown-peaks'], low: 26, high: 152,
  survey: surveyDragonspineRidge, poses: axisPoses };
const sleepingColossus = { regions: ['ironpine-highlands', 'emerald-highlands', 'broken-ridges', 'crown-peaks'],
  low: 26, high: 146, survey: surveySleepingColossus,
  poses: ['x', 'z'].flatMap(axis => [-1, 1].map(direction => ({ axis, direction }))) };

function tileHash(seed, tx, tz) {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(tx, 0x7feb352d) ^ Math.imul(tz, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

const worldscar = { regions: ['broken-ridges', 'emerald-highlands', 'crystal-escarpments', 'crown-peaks'],
  low: 21, high: 166, survey: surveyWorldscar, poses: axisPoses };

const starwatchObservatory = { regions: ['crown-peaks', 'broken-ridges', 'emerald-highlands'],
  low: 21, high: 212, survey: surveyStarwatchObservatory, poses: axisPoses };
const lostValley = { regions: ['emerald-highlands', 'ironpine-highlands', 'skywater-basins', 'broken-ridges', 'crystal-escarpments'],
  low: 16, high: 160, survey: surveyLostValley, poses: axisPoses };
const marbleLabyrinth = { regions: ['broken-ridges', 'crown-peaks', 'crystal-escarpments'],
  low: 23, high: 228, survey: surveyMarbleLabyrinth, poses: [0, 1, 2, 3].map(turn => ({ turn })) };

export function createAscensionPeaksDiscoveries(world, peaks, read, {
  includeEchoingHall, includeCrownAndSanctuary, includeVaultAndRidge, includeSleepingColossus, includeWorldscar, includeFinalPeaks
} = {}) {
  const { seed } = world;
  const minimumY = includeFinalPeaks ? 17 : includeWorldscar ? 22 : includeEchoingHall ? 25 : 27;
  const source = { seed, get: read, originalNatural: peaks.originalNatural, terraceColumn: peaks.terraceColumn,
    edits: new Map(), environmentCaves: world.environmentCaves };
  const tiles = new Map();
  let active;

  function survey(tx, tz, roll, recipe, earlier = noDiscoveries) {
    const terrain = earlier.length ? { ...source, get: (x, y, z) => {
      const key = worldKey(x, y, z);
      for (const plan of earlier) if (plan.cells.has(key)) return plan.cells.get(key);
      return read(x, y, z);
    } } : source;
    const inside = ([x, , z]) => Math.floor(x / tileSize) === tx && Math.floor(z / tileSize) === tz;
    const reservedAt = (x, y, z) => world.naturalUnderworldCutAt(x, y, z) ||
      earlier.some(plan => plan.reserved.has(worldKey(x, y, z)));
    for (let start = 0; start < probes; start += variants) {
      const index = (roll + start / variants * 191) % (width * width);
      const x = tx * tileSize + margin + index % width, z = tz * tileSize + margin + Math.floor(index / width);
      const region = planMountainSubregionAt(x, z, seed);
      if (recipe.regions ? !recipe.regions.includes(region) : region !== recipe.region) continue;
      const terrace = peaks.terraceColumn(x, z);
      if (!terrace || terrace.topY < recipe.low || terrace.topY > recipe.high) continue;
      for (let i = start; i < Math.min(start + variants, probes); i++) {
        const pose = recipe.poses[(i + (roll >>> 13)) % variants];
        if (!pose) continue;
        const formation = recipe.survey(terrain, { x, z, ...pose, reservedAt });
        if (!formation) continue;
        const retained = [...formation.footings, ...(formation.roof ?? []), ...(formation.rim ?? []), ...(formation.clearance ?? [])];
        const paths = [formation.route, ...(formation.loops ?? [])];
        if (![...formation.cells, ...paths.flat(), ...retained].every(inside)) continue;
        const cells = new Map(formation.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
        const shaped = { get: (x, y, z) => cells.get(worldKey(x, y, z)) ?? terrain.get(x, y, z) };
        if (!paths.every(path => {
          const route = path.map(([x, feet, z]) => ({ x, feet, z }));
          return traverseRetainedDescent(shaped, route).reached === route.length &&
            traverseRetainedDescent(shaped, route.toReversed()).reached === route.length;
        })) continue;
        const owners = new Set(formation.cells.map(([x, y, z]) => physicalRegionAt(x, y, z).key));
        const reserved = new Set(cells.keys());
        for (const point of retained) reserved.add(worldKey(...point));
        for (const [x, feet, z] of paths.flat())
          for (const offset of [-1, 0, 1, 2]) reserved.add(worldKey(x, feet + offset, z));
        const xs = formation.cells.map(([x]) => x), ys = formation.cells.map(([, y]) => y), zs = formation.cells.map(([, , z]) => z);
        return { cells, owners, reserved, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys),
          minZ: Math.min(...zs), maxZ: Math.max(...zs) };
      }
    }
    return null;
  }

  function discoveries(tx, tz) {
    const roll = tileHash(seed, tx, tz);
    if (((roll >>> 20) & 3) !== 0) return noDiscoveries;
    const earlier = survey(tx, tz, roll, cathedral) ??
      (includeEchoingHall && (roll & 3) === 2 ? survey(tx, tz, roll, echoingHall) : null);
    const formations = earlier ? [earlier] : [];
    if (includeCrownAndSanctuary) {
      const territory = roll & 7;
      const recipe = territory === 7 ? obsidianCrown : territory === 2 ? crystalSanctuary : null;
      if (recipe) add(recipe);
    }
    if (includeVaultAndRidge) {
      if ((roll & 3) === 2) add(vaultOfStone);
      if ((roll & 7) === 6) add(dragonspineRidge);
    }
    if (includeSleepingColossus && (roll & 15) === 8) add(sleepingColossus);
    if (includeWorldscar && (roll & 15) === 9) add(worldscar);
    if (includeFinalPeaks) {
      const territory = roll & 15;
      if (territory === 11) add(starwatchObservatory);
      if (territory === 12) add(lostValley);
      if (territory === 4) add(marbleLabyrinth);
    }
    return formations;

    function add(recipe) {
      const addition = survey(tx, tz, roll, recipe, formations);
      if (addition) formations.push(addition);
    }
  }

  function tile(x, z) {
    const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize);
    if (active?.tx === tx && active.tz === tz) return active.formations;
    if (Math.max(Math.abs(tx), Math.abs(tz)) > 78000) return noDiscoveries;
    const key = tx + ',' + tz;
    if (!tiles.has(key)) {
      if (tiles.size === tileLimit) tiles.delete(tiles.keys().next().value);
      tiles.set(key, { tx, tz, formations: discoveries(tx, tz) });
    }
    active = tiles.get(key);
    return active.formations;
  }
  return Object.freeze({
    get(x, y, z) {
      if (y < minimumY || y > 228 || ![x, y, z].every(Number.isSafeInteger)) return undefined;
      for (const plan of tile(x, z)) {
        if (x < plan.minX || x > plan.maxX || y < plan.minY || y > plan.maxY || z < plan.minZ || z > plan.maxZ) continue;
        const result = plan.cells.get(worldKey(x, y, z));
        if (result !== undefined) return result;
      }
      return undefined;
    },
    reserves(x, y, z) {
      if (y < minimumY - 1 || y > PHYSICAL_MAX_Y || ![x, y, z].every(Number.isSafeInteger)) return false;
      const key = worldKey(x, y, z);
      return tile(x, z).some(plan => plan.reserved.has(key));
    },
    occupied(key) {
      const match = /^sky:(-?\d+),(-?\d+),[0-9]+$/.exec(key);
      if (!match) return false;
      const x = Number(match[1]) * 16, z = Number(match[2]) * 16;
      return [x, z].every(Number.isSafeInteger) && tile(x, z).some(plan => plan.owners.has(key));
    },
  });
}
