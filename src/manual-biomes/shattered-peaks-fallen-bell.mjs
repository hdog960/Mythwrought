// A breached stone bell lies across an intact alpine shoulder.
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const regions = new Set(['broken-ridges', 'emerald-highlands', 'crystal-escarpments', 'ironpine-highlands']);
const rock = new Set([material.stone, material.gneiss, material.slate, material.scree]);
const profile = [[-3, 4, 6], [-2, 4, 6], [-1, 3, 6], [0, 3, 5], [1, 3, 5], [2, 2, 5], [3, 2, 5]];

export function surveyFallenBell(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (run, cross) => axis === 'x' ? [x + run, z + cross] : [x + cross, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves?.get(a, y, b) !== undefined || reservedAt(a, y, b);
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (!regions.has(planMountainSubregionAt(a, b, world.seed))) return null;
    const top = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(top) && top >= 29 && top <= 112 && rock.has(world.get(a, top - 4, b)) &&
      [0, 1, 2, 3, 4].every(dy => world.get(a, top - dy, b) !== BLOCK.AIR && !protectedAt(a, top - dy, b)) ? top : null;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = [], footings = [], route = [];
  const put = (a, y, b, id) => {
    if (!clear(a, y, b)) return false;
    cells.push([a, y, b, id]);
    return true;
  };
  for (let run = -7; run <= 7; run++) {
    const [a, b] = at(run, 0), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 2 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, y + dy, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (const [run, width, height] of profile) {
    for (let cross = -width; cross <= width; cross++) {
      const [a, b] = at(run, cross), distance = width - Math.abs(cross);
      if (distance === 0) {
        const y = cap(a, b);
        if (y === null || y < floor - 4 || y > floor + 2) return null;
        footings.push([a, y, b]);
        for (let level = y + 1; level <= floor + 3; level++) {
          if (run === -1 && cross < 0 && level > y + 1 && level >= floor + 2) continue;
          if (!put(a, level, b, run === -3 ? material.slate : material.scree)) return null;
        }
      } else {
        const bottom = distance === 1 ? 3 : height - 1, top = distance === 1 ? height - 1 : height;
        for (let level = bottom; level <= top; level++) {
          if (!put(a, floor + level, b, run === -3 || run === 3 ? material.slate : material.gneiss)) return null;
        }
      }
    }
  }
  const [crownX, crownZ] = at(2, 0);
  if (!put(crownX, floor + 6, crownZ, material.slate) || !put(crownX, floor + 7, crownZ, material.slate)) return null;
  const covered = new Set(cells.map(([a, y, b]) => worldKey(a, y, b)));
  for (const [a, feet, b] of route) {
    if ([0, 1, 2].some(dy => covered.has(worldKey(a, feet + dy, b)))) return null;
  }
  const [lipX, lipZ] = at(-3, 0);
  return { name: 'The Fallen Bell', origin: [x, floor, z], axis, cells, footings, route,
    lip: [lipX, floor + 6, lipZ], crown: [crownX, floor + 7, crownZ] };
}

export const openFallenBellWitness = (world, bell) => openShatteredNaturalShapeWitness(world, bell, 'fallen-bell');
