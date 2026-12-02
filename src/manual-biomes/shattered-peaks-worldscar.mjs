import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const regions = new Set(['broken-ridges', 'emerald-highlands', 'crystal-escarpments', 'crown-peaks']);

export function surveyWorldscar(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function' ||
      !regions.has(planMountainSubregionAt(x, z, world.seed))) return null;
  const at = (run, side) => axis === 'x' ? [x + run, z + side] : [x + side, z + run];
  const top = (a, b) => world.terraceColumn(a, b)?.topY;
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves?.get(a, y, b) !== undefined || world.originalNatural(a, y, b) !== BLOCK.AIR;
  const solid = (a, y, b) => mountainV8Material(world.get(a, y, b))?.terrain && !protectedAt(a, y, b);
  const entrance = top(...at(-12, 0)), exit = top(...at(12, 0));
  if (![entrance, exit].every(y => Number.isInteger(y) && y >= 29 && y <= 151) || Math.abs(entrance - exit) > 5) return null;
  const bottom = Math.min(entrance, exit) - 7;

  const cells = [], footings = [], rim = [], route = [];
  for (let run = -12; run <= 12; run++) {
    const [a, b] = at(run, 0);
    const level = Math.min(top(a, b), Math.max(bottom, entrance - (run + 12), exit - (12 - run)));
    if (!Number.isInteger(level) || level < 21 || (route.length && Math.abs(level + 1 - route.at(-1)[1]) > 1)) return null;
    route.push([a, level + 1, b]);

    const left = Math.abs(run) === 12 ? 0 : run >= -5 && run <= 1 ? 2 : 1;
    const right = Math.abs(run) === 12 ? 0 : run >= 0 && run <= 6 ? 2 : 1;
    for (let side = -left; side <= right; side++) {
      const [c, d] = at(run, side), cap = top(c, d);
      const floor = Math.min(cap, level);
      if (!Number.isInteger(cap) || level - floor > 1 || cap - floor > 15 || !solid(c, floor, d)) return null;
      footings.push([c, floor, d]);
      for (let y = floor + 1; y <= Math.max(cap, floor + 3); y++) {
        if (protectedAt(c, y, d)) return null;
        const id = world.get(c, y, d);
        if (mountainV8Material(id)?.terrain) cells.push([c, y, d, BLOCK.AIR]);
        else if (id !== BLOCK.AIR) return null;
      }
    }
    if (Math.abs(run) <= 6) for (const side of [-left - 1, right + 1]) {
      const [c, d] = at(run, side), cap = top(c, d);
      if (!Number.isInteger(cap) || cap - level < 4 || !solid(c, cap, d) || !solid(c, level + 2, d)) return null;
      rim.push([c, cap, d]);
    }
  }
  const [a, b] = at(-3, -3), marker = [a, route[9][1] + 1, b];
  cells.push([...marker, material.gneiss]);
  return { name: 'The Worldscar', origin: [x, route[12][1] - 1, z], axis, cells, footings, rim, route, marker,
    crest: rim.reduce((highest, point) => point[1] > highest[1] ? point : highest) };
}

export const openWorldscarWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'Worldscar');
