// Sandstone discoveries use existing stone and keep original cave and oasis ownership.
import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from '../manual-biomes/desert-m3.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { desertApproachCells, walkDesertDiscoveryApproach } from './lost-oasis.mjs';
import { surveyLostTemple } from './lost-temple.mjs';
import { surveyThreeMoonObservatory } from './three-moon-observatory.mjs';
import { surveyHollowSun } from './hollow-sun.mjs';
import { surveyDesertCelestialForm } from './desert-celestial-forms.mjs';
import { surveyTwinMawSentinel } from './twin-maw-sentinel.mjs';
import { surveyDesertWorldwyrm } from './desert-worldwyrm.mjs';
import { surveyDesertFallenGiant } from './fallen-stone-giant.mjs';

const dryCaps = new Set([rock.pale, rock.red, rock.hardpan, rock.salt, rock.sandstone, rock.banded]);
const ribs = [[-2, 0], [-1, 0], [-1, 1], [0, 0], [0, -1], [1, 0], [1, 1], [2, 0]];
const fragments = [[-2, 0, 1], [-1, 0, 3], [0, 0, 2], [1, 0, 1], [2, 0, 1], [-1, -1, 1], [0, -1, 1]];

export function surveyDesertDiscovery(world, { x, z, axis, family, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) ||
      !['exposed-fossil', 'buried-fragment'].includes(family) || typeof reservedAt !== 'function') return null;
  const at = (run, cross) => axis === 'x' ? [x + run, z + cross] : [x + cross, z + run];
  const protectedAt = (a, y, b) => reservedAt(a, y, b) || world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .88 || world._oasisNear(a, b, 3, biome)) return null;
    const column = world._columnPlan(a, b), y = Math.max(...column.keys());
    if (y < 3 || y > 14 || !dryCaps.has(column.get(y)) || world.get(a, y, b) !== column.get(y) ||
        protectedAt(a, y, b) || protectedAt(a, y - 1, b) || world.get(a, y - 1, b) === BLOCK.AIR) return null;
    return y;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = [], footings = [], approach = [];
  for (let run = -3; run <= 3; run++) {
    const [a, b] = at(run, 2), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 1 || (approach.length && Math.abs(y + 1 - approach.at(-1)[1]) > 1)) return null;
    for (const dy of [1, 2, 3]) if (protectedAt(a, y + dy, b) || world.get(a, y + dy, b) !== BLOCK.AIR) return null;
    approach.push([a, y + 1, b]);
  }
  const fossil = family === 'exposed-fossil';
  for (const [run, cross, height = 0] of fossil ? ribs : fragments) {
    const [a, b] = at(run, cross), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 1) return null;
    for (let dy = 1; dy <= height + 1; dy++) {
      if (protectedAt(a, y + dy, b) || world.get(a, y + dy, b) !== BLOCK.AIR) return null;
    }
    if (fossil) cells.push([a, y, b, rock.fossil]);
    for (let dy = 1; dy <= height; dy++) cells.push([a, y + dy, b, dy === height ? rock.banded : rock.varnish]);
    footings.push([a, fossil ? y - 1 : y, b]);
  }
  return { name: fossil ? 'Exposed Fossil' : 'Buried Fragment', family, origin: [x, floor, z], axis, cells, footings, approach };
}

const tileSize = 128, margin = 20, width = tileSize - 2 * margin;
const maxProbes = 512, cacheTiles = 32;
const smallRadius = Math.max(...[...ribs, ...fragments].map(([run, cross]) => Math.max(Math.abs(run), Math.abs(cross))));
const mediumRadius = 9;
const colossalRadius = 19;
// Small rolls 2 and 3 belong to the basin and sandstone arch owners.
const smallSlots = [
  { survey: surveyDesertDiscovery, family: 'exposed-fossil' },
  { survey: surveyDesertDiscovery, family: 'buried-fragment' },
];
const colossalSlots = [{ survey: surveyDesertWorldwyrm }, { survey: surveyDesertFallenGiant }];

function tileHash(seed, tx, tz) {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(tx, 0x7feb352d) ^ Math.imul(tz, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function createAscensionDesertDiscoveries(world, readNatural, reservedAt, {
  includeLostTemple = false, includeCelestial = false, includeMonuments = false,
} = {}) {
  const source = { seed: world.seed, get: readNatural, edits: new Map(), environmentCaves: world.environmentCaves,
    _columnPlan: world._columnPlan.bind(world), _oasisNear: world._oasisNear.bind(world) };
  const tiles = new Map();
  const mediumSlots = includeCelestial ? [
    { survey: surveyThreeMoonObservatory }, { survey: surveyHollowSun },
    { survey: surveyDesertCelestialForm, family: 'singing-spires' },
    { survey: surveyDesertCelestialForm, family: 'serpent-altars' },
  ] : [];
  if (includeMonuments) mediumSlots[4] = { survey: surveyTwinMawSentinel };
  if (includeLostTemple) mediumSlots[5] = { survey: surveyLostTemple };
  const edge = margin - (includeMonuments ? colossalRadius : mediumSlots.length ? mediumRadius : smallRadius);
  const maxY = includeMonuments ? 20 : includeCelestial ? 19 : 17;
  let lastTileX, lastTileZ, lastResult;

  function surveyTile(tx, tz) {
    const hash = tileHash(source.seed, tx, tz), ticket = hash % 100;
    const medium = ticket >= 2 && ticket < 12 ? mediumSlots[(hash >>> 20) % 6] : undefined;
    const colossal = includeMonuments && ticket < 2 ? colossalSlots[(hash >>> 19) & 1] : undefined;
    const small = ticket >= 12 && ticket < 37 ? smallSlots[(hash >>> 16) & 3] : undefined;
    const entry = colossal ?? medium ?? small;
    if (!entry) return null;
    const { survey, family } = entry;
    const radius = colossal ? colossalRadius : medium ? mediumRadius : smallRadius;
    for (let index = 0; index < maxProbes; index++) {
      const cell = ((hash >>> 8) + index * 193) % (width * width);
      const x = tx * tileSize + margin + cell % width;
      const z = tz * tileSize + margin + Math.floor(cell / width);
      const biome = v6BiomeAt(x, z, source.seed);
      if (biome?.name !== 'desert' || biome.weight < .91) continue;
      const axis = (hash + index) % 2 === 0 ? 'x' : 'z';
      const plan = survey(source, { x, z, axis, family, reservedAt });
      if (!plan) continue;
      const routes = plan.routes ?? [plan.route ?? plan.approach];
      const bearing = plan.axis ?? 'z';
      const cells = new Map(plan.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
      const view = { get: (x, y, z) => cells.get(worldKey(x, y, z)) ?? readNatural(x, y, z) };
      if (routes.every(route => walkDesertDiscoveryApproach(view, route, bearing) &&
        walkDesertDiscoveryApproach(view, route.toReversed(), bearing)))
        return { cells, x, z, radius, reserved: desertApproachCells(routes),
          low: Math.min(...plan.cells.map(cell => cell[1])), high: Math.max(...plan.cells.map(cell => cell[1])) };
    }
    return null;
  }

  function tileAt(tx, tz) {
    if (tx !== lastTileX || tz !== lastTileZ) {
      if (Math.max(Math.abs(tx), Math.abs(tz)) > 7800) return null;
      const key = tx + ',' + tz;
      if (!tiles.has(key)) {
        if (tiles.size === cacheTiles) tiles.delete(tiles.keys().next().value);
        tiles.set(key, surveyTile(tx, tz));
      }
      lastTileX = tx;
      lastTileZ = tz;
      lastResult = tiles.get(key);
    }
    return lastResult;
  }

  return Object.freeze({
    get(x, y, z) {
      if (y < 3 || y > maxY || !Number.isSafeInteger(x) || !Number.isSafeInteger(y) || !Number.isSafeInteger(z)) return undefined;
      const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize);
      const localX = x - tx * tileSize, localZ = z - tz * tileSize;
      if (localX < edge || localZ < edge || localX >= tileSize - edge || localZ >= tileSize - edge) return undefined;
      const found = tileAt(tx, tz);
      if (!found || y < found.low || y > found.high ||
        Math.abs(x - found.x) > found.radius || Math.abs(z - found.z) > found.radius)
        return undefined;
      return found.cells.get(worldKey(x, y, z));
    },
    reserves(x, y, z) {
      return tileAt(Math.floor(x / tileSize), Math.floor(z / tileSize))?.reserved.has(worldKey(x, y, z)) === true;
    },
  });
}
