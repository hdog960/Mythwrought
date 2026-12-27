// Original Forgotten Sands geometry from the protected 51f2c39ca source.
import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from '../manual-biomes/desert-m3.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { desertApproachCells } from './lost-oasis.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';

const ledges = [[7, 9], [7, 9], [6, 8], [5, 8], [4, 7], [0, 6], [0, 4]];
const dry = new Set([rock.red, rock.pale, rock.hardpan, rock.sandstone, rock.banded, rock.varnish]);

export function surveySandstoneArch(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (run, span) => axis === 'x' ? [x + run, z + span] : [x + span, z + run];
  const protectedAt = (a, y, b) => reservedAt(a, y, b) || world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .91 || world._oasisNear(a, b, 3, biome)) return null;
    const column = world._columnPlan(a, b), y = Math.max(...column.keys());
    return y >= 3 && y <= 12 && dry.has(column.get(y)) && world.get(a, y, b) === column.get(y) &&
      world.get(a, y - 1, b) !== BLOCK.AIR && !protectedAt(a, y, b) && !protectedAt(a, y - 1, b) ? y : null;
  }
  const floor = cap(x, z);
  if (floor === null || floor > 10) return null;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  const cells = [], footings = [], route = [];
  for (let run = -8; run <= 8; run++) {
    const [a, b] = at(run, 0), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 2 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(rise => clear(a, y + rise, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (let span = -6; span <= 6; span++) for (let run = -1; run <= 1; run++) {
    const [a, b] = at(run, span), ground = cap(a, b), bank = Math.abs(span) >= 5;
    if (ground === null || Math.abs(ground - floor) > 2) return null;
    const [low, high] = ledges[Math.abs(span)];
    const top = floor + high - (run === 1 ? 1 : 0);
    const start = bank ? ground + 1 : floor + low;
    if (bank) footings.push([a, ground, b]);
    for (let y = start; y <= top; y++) {
      if (!clear(a, y, b)) return null;
      const id = (y - floor) % 4 === 1 ? rock.banded : rock.sandstone;
      cells.push([a, y, b, id]);
    }
  }
  const [a, b] = at(0, 0);
  return { name: 'Sandstone Arch', origin: [x, floor, z], axis, cells, footings, route, crest: [a, floor + 9, b] };
}

const tileSize = 128, margin = 20, width = tileSize - 2 * margin;
const maxProbes = 512, cacheTiles = 32;

function tileHash(seed, tx, tz) {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(tx, 0x7feb352d) ^ Math.imul(tz, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function createAscensionSandstoneArches(world, readNatural, reservedAt) {
  const source = { seed: world.seed, get: readNatural, edits: new Map(), environmentCaves: world.environmentCaves,
    _columnPlan: world._columnPlan.bind(world), _oasisNear: world._oasisNear.bind(world) };
  const tiles = new Map();
  let lastTileX, lastTileZ, lastResult;

  function surveyTile(tx, tz) {
    const hash = tileHash(source.seed, tx, tz), ticket = hash % 100;
    if (ticket < 12 || ticket >= 37 || ((hash >>> 16) & 3) !== 3) return null;
    for (let index = 0; index < maxProbes; index++) {
      const cell = ((hash >>> 8) + index * 193) % (width * width);
      const x = tx * tileSize + margin + cell % width;
      const z = tz * tileSize + margin + Math.floor(cell / width);
      const biome = v6BiomeAt(x, z, source.seed);
      if (biome?.name !== 'desert' || biome.weight < .91) continue;
      const axis = (hash + index) % 2 === 0 ? 'x' : 'z';
      const plan = surveySandstoneArch(source, { x, z, axis, reservedAt });
      if (!plan) continue;
      const cells = new Map(plan.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
      const view = { get: (x, y, z) => cells.get(worldKey(x, y, z)) ?? readNatural(x, y, z) };
      const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
      if (traverseRetainedDescent(view, route).ok && traverseRetainedDescent(view, route.toReversed()).ok)
        return { cells, x, z, crest: plan.crest[1], reserved: desertApproachCells([plan.route]) };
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
      if (y < 4 || y > 19 || !Number.isSafeInteger(x) || !Number.isSafeInteger(y) || !Number.isSafeInteger(z)) return undefined;
      const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize);
      const localX = x - tx * tileSize, localZ = z - tz * tileSize, edge = margin - 6;
      if (localX < edge || localZ < edge || localX >= tileSize - edge || localZ >= tileSize - edge) return undefined;
      const found = tileAt(tx, tz);
      if (!found || y > found.crest || Math.abs(x - found.x) > 6 || Math.abs(z - found.z) > 6)
        return undefined;
      return found.cells.get(worldKey(x, y, z));
    },
    reserves(x, y, z) {
      return tileAt(Math.floor(x / tileSize), Math.floor(z / tileSize))?.reserved.has(worldKey(x, y, z)) === true;
    },
  });
}
