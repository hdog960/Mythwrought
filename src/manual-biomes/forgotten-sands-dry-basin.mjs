import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as material } from './desert-m3.mjs';
import { openDesertDiscoveryWitness } from './forgotten-sands-small-discoveries.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';

const dry = new Set([material.red, material.pale, material.salt, material.hardpan, material.sandstone, material.mud]);
const longRadius = 14, shortRadius = 9;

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

export const openDesertBasinWitness = (world, plan) => openDesertDiscoveryWitness(world,
  { cells: plan.cells.map(point => [...point, BLOCK.AIR]) });
