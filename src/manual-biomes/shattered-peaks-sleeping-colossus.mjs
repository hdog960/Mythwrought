import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const regions = new Set(['ironpine-highlands', 'emerald-highlands', 'broken-ridges', 'crown-peaks']);
// Lengthwise sections taper from the head, through the neck and shoulder, to the feet.
const silhouette = [[1, 3], [2, 5], [2, 7], [2, 7], [1, 5], [1, 4], [2, 7], [3, 9], [3, 9],
  [3, 8], [3, 7], [3, 7], [2, 6], [2, 5], [2, 4], [2, 4], [2, 3], [1, 2], [1, 1]];

export function surveySleepingColossus(world, { x, z, axis, direction, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || ![-1, 1].includes(direction) ||
      typeof reservedAt !== 'function' || !regions.has(planMountainSubregionAt(x, z, world.seed))) return null;
  const at = (along, side) => axis === 'x' ? [x + direction * along, z + side] : [x + side, z + direction * along];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves?.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR &&
    world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function surface(a, b) {
    const y = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(y) && y >= 26 && y <= 146 && [0, 1].every(depth =>
      mountainV8Material(world.get(a, y - depth, b))?.terrain && !protectedAt(a, y - depth, b)) ? y : null;
  }
  const floor = surface(x, z);
  if (floor === null) return null;
  const route = [], columns = [], footings = [], cells = [];
  for (let along = -11; along <= 11; along++) {
    const [a, b] = at(along, 4), y = surface(a, b);
    if (y === null || Math.abs(y - floor) > 5 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(rise => clear(a, y + rise, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (const [index, [width, height]] of silhouette.entries()) {
    for (let side = -width; side <= width; side++) {
      const [a, b] = at(index - 9, side), y = surface(a, b);
      if (y === null || Math.abs(y - floor) > 4) return null;
      columns.push({ a, b, y, index, side, height });
    }
  }
  const ground = new Map(columns.map(({ a, b, y }) => [`${a},${b}`, y]));
  let crest;
  for (const { a, b, y, index, side, height } of columns) {
    const adjacent = [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]];
    const top = Math.max(y + Math.max(1, height - Math.abs(side) * 2),
      ...adjacent.map(point => (ground.get(point.join(',')) ?? y) + 1));
    footings.push([a, y, b]);
    for (let level = y + 1; level <= top; level++) {
      if (!clear(a, level, b)) return null;
      const cap = index < 4 || index >= 7 && index <= 11;
      cells.push([a, level, b, level === top && cap ? material.slate : material.gneiss]);
    }
    if (!crest || top > crest[1]) crest = [a, top, b];
  }
  return { name: 'The Sleeping Colossus', origin: [x, floor, z], axis, direction, cells, footings, route, crest };
}

export const openSleepingColossusWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'Sleeping Colossus');
