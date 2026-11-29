// Three weathered stone figures on a walking ridge, rooted in native rock.
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const regions = new Set(['broken-ridges', 'crystal-escarpments', 'emerald-highlands']);
const stone = new Set([material.stone, material.gneiss, material.slate, material.scree]);
const figures = [[-7, -2, 7], [0, -3, 11], [7, -2, 9]];

export function surveyThreeSentinels(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (along, across) => axis === 'x' ? [x + along, z + across] : [x + across, z + along];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves?.get(a, y, b) !== undefined || reservedAt(a, y, b);
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (!regions.has(planMountainSubregionAt(a, b, world.seed))) return null;
    const y = world.terraceColumn(a, b)?.topY;
    if (!Number.isInteger(y) || y < 30 || y > 100 || !stone.has(world.get(a, y - 4, b)) ||
        ![0, 1, 2].every(dy => world.get(a, y - dy, b) !== BLOCK.AIR && !protectedAt(a, y - dy, b))) return null;
    return y;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [], cells = [], footings = [], heads = [];
  for (let run = -8; run <= 8; run++) {
    const [a, b] = at(run, 2), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 4 || (route.length && Math.abs(y + 1 - route.at(-1).feet) > 1) ||
        ![1, 2, 3].every(dy => clear(a, y + dy, b))) return null;
    route.push({ x: a, feet: y + 1, z: b });
  }
  for (const [run, across, height] of figures) {
    const [a, b] = at(run, across), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 4) return null;
    const head = y + height;
    heads.push([a, head, b]);
    // Footings and torso narrow into a raised head with a projecting brow.
    for (const [along, width, top] of [[0, 0, head], [-1, 0, head - 3], [1, 0, head - 4],
      [0, -1, head - 5], [0, 1, head - 5]]) {
      const [c, d] = at(run + along, across + width), ground = cap(c, d);
      if (ground === null || Math.abs(ground - y) > 2 || ground >= top) return null;
      footings.push([c, ground, d]);
      for (let level = ground + 1; level <= top; level++) {
        if (!clear(c, level, d)) return null;
        cells.push([c, level, d, level >= head - 1 ? material.slate : level === ground + 1 ? material.scree : material.gneiss]);
      }
    }
    const [c, d] = at(run, across + 1);
    for (const level of [head - 2, head - 1]) {
      if (!clear(c, level, d)) return null;
      cells.push([c, level, d, material.slate]);
    }
  }
  return { name: 'The Three Sentinels', origin: [x, floor, z], axis, cells, footings, heads, route };
}

export const openThreeSentinelsWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'sentinel');
