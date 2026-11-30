import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const ridges = new Set(['broken-ridges', 'crown-peaks']);
const spurs = [5, 4, 8, 5, 11, 5, 8, 4, 13, 6, 10, 5, 8, 5, 7, 4, 6];

export function surveyDragonspineRidge(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function' ||
      !ridges.has(planMountainSubregionAt(x, z, world.seed))) return null;
  const at = (run, side) => axis === 'x' ? [x + run, z + side] : [x + side, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves?.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR &&
    world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function surface(a, b) {
    const y = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(y) && y >= 26 && y <= 152 && [0, 1].every(depth =>
      mountainV8Material(world.get(a, y - depth, b))?.terrain && !protectedAt(a, y - depth, b)) ? y : null;
  }
  const floor = surface(x, z);
  if (floor === null) return null;
  const route = [], footings = [], cells = [];
  for (let run = -10; run <= 10; run++) {
    const [a, b] = at(run, 0), ground = surface(a, b);
    if (ground === null || Math.abs(ground - floor) > 5 ||
        (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(rise => clear(a, ground + rise, b))) return null;
    route.push([a, ground + 1, b]);
  }
  const banks = spurs.map((_, index) => (index % 4 === 0 ? [3, 4] : [3]).map(side => {
    const [a, b] = at(index - 8, side);
    return [a, surface(a, b), b];
  }));
  if (banks.some(bank => bank.some(([, ground]) => ground === null || Math.abs(ground - floor) > 6))) return null;
  let crest;
  for (const [index, bank] of banks.entries()) {
    const next = banks[index + 1]?.[0][1], previous = banks[index - 1]?.[0][1];
    for (const [side, [a, ground, b]] of bank.entries()) {
      const support = side === 0 ? Math.max(next ?? ground, previous ?? ground, bank[1]?.[1] ?? ground) : bank[0][1];
      // Adjacent stone columns overlap at least one layer even where the shelf rises.
      const top = Math.max(ground + (side === 0 ? spurs[index] : 4), support + 1);
      footings.push([a, ground, b]);
      for (let y = ground + 1; y <= top; y++) {
        if (!clear(a, y, b)) return null;
        cells.push([a, y, b, y >= top - 1 ? material.slate : material.gneiss]);
      }
      if (!crest || top > crest[1]) crest = [a, top, b];
    }
  }
  return { name: 'Dragonspine Ridge', origin: [x, floor, z], axis, cells, footings, route, crest };
}

export const openDragonspineRidgeWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'Dragonspine Ridge');
