// Forgotten Sands Dry Basin kernel from 51f2c39ca, with its original tile roll and survey order.
import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as material } from '../manual-biomes/desert-m3.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { desertApproachCells } from './lost-oasis.mjs';
import { traverseRetainedDescent } from '../living-underworld/retained-switchback-descent-route.mjs';

const dry = new Set([material.red, material.pale, material.salt, material.hardpan, material.sandstone, material.mud]);
const longRadius = 14, shortRadius = 9;
const tileSize = 128, margin = 20, width = tileSize - 2 * margin;
const maxProbes = 512, cacheTiles = 32;

export function surveyDesertBasin(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (along, across) => axis === 'x' ? [x + along, z + across] : [x + across, z + along];
  const protectedAt = (a, y, b) => reservedAt(a, y, b) || world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .89 || world._oasisNear(a, b, 2, biome)) return null;
    const column = world._columnPlan(a, b), top = Math.max(...column.keys()), id = column.get(top);
    return top >= 4 && top <= 17 && dry.has(id) && world.get(a, top, b) === id ? top : null;
  }
  const near = cap(...at(-longRadius, 0)), far = cap(...at(longRadius, 0)), center = cap(x, z);
  if ([near, far, center].includes(null)) return null;
  const bottom = Math.max(2, Math.min(near, far, center) - 4);
  if (Math.min(near, far) - bottom < 2) return null;

  const cells = [], floors = [], route = [];
  let deep = 0;
  for (let along = -longRadius; along <= longRadius; along++) {
    for (let across = -shortRadius; across <= shortRadius; across++) {
      const radius = Math.hypot(along / longRadius, across / shortRadius);
      if (radius > 1) continue;
      const [a, b] = at(along, across), top = cap(a, b);
      if (top === null) return null;
      const grade = Math.max(0, Math.ceil((radius - .48) * 8));
      const approach = across === 0 ? Math.max(near - (along + longRadius), far - (longRadius - along)) : bottom;
      const floor = Math.min(top, Math.max(bottom + grade, approach));
      if (floor < 2 || !dry.has(world.get(a, floor, b)) || world.get(a, floor - 1, b) === BLOCK.AIR) return null;
      for (let y = floor - 1; y <= Math.max(floor + 2, top + 1); y++) {
        if (protectedAt(a, y, b)) return null;
        if (y > top && world.get(a, y, b) !== BLOCK.AIR) return null;
        if (y <= floor || y > top) continue;
        if (!dry.has(world.get(a, y, b))) return null;
        cells.push([a, y, b]);
      }
      floors.push([a, floor, b]);
      if (top - floor >= 3) deep++;
      if (across !== 0) continue;
      if (route.length && Math.abs(route.at(-1)[1] - floor - 1) > 1) return null;
      route.push([a, floor + 1, b]);
    }
  }
  if (deep < 45) return null;
  return { name: 'Dry Basin', origin: [x, bottom, z], axis, cells, floors, route, deep };
}

function tileHash(seed, tx, tz) {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(tx, 0x7feb352d) ^ Math.imul(tz, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function createAscensionDryBasins(world, readNatural, reservedAt) {
  // Immutable generator inputs exclude mutable save deltas. The existing
  // VoxelWorld reader applies player edits over this natural source afterward.
  const source = {
    seed: world.seed, get: readNatural, edits: new Map(), environmentCaves: world.environmentCaves,
    _columnPlan: world._columnPlan.bind(world), _oasisNear: world._oasisNear.bind(world),
  };
  const tiles = new Map();
  function surveyTile(tx, tz) {
    const hash = tileHash(source.seed, tx, tz), ticket = hash % 100;
    if (ticket < 12 || ticket >= 37 || ((hash >>> 16) & 3) !== 2) return null;
    for (let index = 0; index < maxProbes; index++) {
      const cell = ((hash >>> 8) + index * 193) % (width * width);
      const x = tx * tileSize + margin + cell % width;
      const z = tz * tileSize + margin + Math.floor(cell / width);
      const biome = v6BiomeAt(x, z, source.seed);
      if (biome?.name !== 'desert' || biome.weight < .91) continue;
      const axis = (hash + index) % 2 === 0 ? 'x' : 'z';
      const plan = surveyDesertBasin(source, { x, z, axis, reservedAt });
      if (!plan) continue;
      const cuts = new Set(plan.cells.map(point => worldKey(...point)));
      const view = { get: (x, y, z) => cuts.has(worldKey(x, y, z)) ? BLOCK.AIR : readNatural(x, y, z) };
      const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
      if (traverseRetainedDescent(view, route).ok && traverseRetainedDescent(view, route.toReversed()).ok)
        return { cuts, reserved: desertApproachCells([plan.route]) };
    }
    return null;
  }

  function tileAt(tx, tz) {
    if (Math.max(Math.abs(tx), Math.abs(tz)) > 7800) return null;
    const key = tx + ',' + tz;
    if (!tiles.has(key)) {
      if (tiles.size === cacheTiles) tiles.delete(tiles.keys().next().value);
      tiles.set(key, surveyTile(tx, tz));
    }
    return tiles.get(key);
  }

  return Object.freeze({
    get(x, y, z) {
      if (y < 3 || y > 17 || !Number.isSafeInteger(x) || !Number.isSafeInteger(y) || !Number.isSafeInteger(z))
        return undefined;
      const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize);
      const localX = x - tx * tileSize, localZ = z - tz * tileSize, edge = margin - longRadius;
      if (localX < edge || localZ < edge || localX >= tileSize - edge || localZ >= tileSize - edge)
        return undefined;
      return tileAt(tx, tz)?.cuts.has(worldKey(x, y, z)) ? BLOCK.AIR : undefined;
    },
    reserves(x, y, z) {
      return tileAt(Math.floor(x / tileSize), Math.floor(z / tileSize))?.reserved.has(worldKey(x, y, z)) === true;
    },
  });
}
