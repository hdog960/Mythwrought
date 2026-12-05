import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const regions = new Set(['broken-ridges', 'crystal-escarpments', 'crown-peaks', 'emerald-highlands']);
const bends = [-2, -2, -2, -1, -1, 0, 0, 1, 1, 1, 1, 0, 0, -1, -1, -1, -2, -2, -2];

export function surveyWhisperingGorge(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function' ||
      !regions.has(planMountainSubregionAt(x, z, world.seed))) return null;
  const at = (run, side) => axis === 'x' ? [x + run, z + side] : [x + side, z + run];
  const top = (a, b) => world.terraceColumn(a, b)?.topY;
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves?.get(a, y, b) !== undefined || world.originalNatural(a, y, b) !== BLOCK.AIR;
  const rock = id => mountainV8Material(id)?.terrain === true;
  const solid = (a, y, b) => rock(world.get(a, y, b)) && !protectedAt(a, y, b);
  const entrance = top(...at(-9, bends[0])), exit = top(...at(9, bends.at(-1)));
  if (![entrance, exit].every(y => Number.isInteger(y) && y >= 24 && y <= 151) || Math.abs(entrance - exit) > 5) return null;
  const low = Math.min(entrance, exit) - 4;
  const route = [], footings = [], rim = [], cells = [];
  let cutStations = 0, middleFloor;
  for (const [index, bend] of bends.entries()) {
    const run = index - 9, previous = bends[index - 1] ?? bend;
    const cap = top(...at(run, bend));
    const floor = Math.min(cap, Math.max(low, entrance - index, exit - (18 - index)));
    if (!Number.isInteger(floor) || floor < 20 || (route.length && Math.abs(floor + 1 - route.at(-1)[1]) > 1)) return null;
    if (run === 0) middleFloor = floor;
    if (cap - floor >= 3) cutStations++;
    const opening = Math.abs(run) === 9 ? 0 : 1;
    const left = Math.min(previous, bend) - opening, right = Math.max(previous, bend) + opening;
    for (let side = left; side <= right; side++) {
      const [a, b] = at(run, side), level = top(a, b);
      const path = side === bend || side === previous;
      const support = path ? floor : Math.min(floor, level);
      if (!Number.isInteger(level) || level < support || floor - support > 1 || level - support > 12 || !solid(a, support, b)) return null;
      footings.push([a, support, b]);
      for (let y = support + 1; y <= Math.max(level, support + 3); y++) {
        if (protectedAt(a, y, b)) return null;
        const id = world.get(a, y, b);
        if (rock(id)) cells.push([a, y, b, BLOCK.AIR]);
        else if (id !== BLOCK.AIR) return null;
      }
    }
    // Enter the bend along the old heading before the lateral step.
    for (const side of previous === bend ? [bend] : [previous, bend]) {
      const [a, b] = at(run, side);
      route.push([a, floor + 1, b]);
    }
    if (Math.abs(run) <= 4) for (const side of [left - 1, right + 1]) {
      const [a, b] = at(run, side), level = top(a, b);
      if (!Number.isInteger(level) || level < floor + 2 || !solid(a, level, b)) return null;
      rim.push([a, level, b]);
    }
  }
  if (cutStations < 9) return null;
  const [a, b] = at(0, bends[9] + 2), marker = [a, middleFloor + 2, b];
  if (!solid(...marker)) return null;
  cells.push([...marker, material.slate]);
  return { name: 'The Whispering Gorge', origin: [x, low, z], axis, cells, footings, rim, route, marker, cutStations,
    crest: rim.reduce((tallest, point) => point[1] > tallest[1] ? point : tallest) };
}

export const openWhisperingGorgeWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'Whispering Gorge');
