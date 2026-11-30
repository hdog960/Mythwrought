import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const arc = [[2, 3], [3, 2], [3, 4], [4, 2], [4, 6], [4, 2], [3, 4], [3, 2], [2, 3]];

export function surveyCrystalSanctuary(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function' ||
      planMountainSubregionAt(x, z, world.seed) !== 'crystal-escarpments') return null;
  const at = (run, side) => axis === 'x' ? [x + run, z + side] : [x + side, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves?.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR &&
    world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function surface(a, b) {
    const y = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(y) && y >= 25 && y <= 133 && [0, 1].every(depth =>
      mountainV8Material(world.get(a, y - depth, b))?.terrain && !protectedAt(a, y - depth, b)) ? y : null;
  }
  const floor = surface(x, z);
  if (floor === null) return null;
  const route = [], footings = [], cells = [];
  for (let run = -8; run <= 8; run++) {
    const [a, b] = at(run, 0), ground = surface(a, b);
    if (ground === null || Math.abs(ground - floor) > 4 ||
        (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(rise => clear(a, ground + rise, b))) return null;
    route.push([a, ground + 1, b]);
  }
  let crest;
  for (const [index, [offset, height]] of arc.entries()) {
    for (const side of [-offset, offset]) {
      const [a, b] = at(index - 4, side), ground = surface(a, b);
      if (ground === null || Math.abs(ground - floor) > 4) return null;
      footings.push([a, ground, b]);
      for (let rise = 1; rise <= height; rise++) {
        const y = ground + rise;
        if (!clear(a, y, b)) return null;
        const id = rise > height - (height >= 3 ? 2 : 1) ? BLOCK.CRYSTAL : material.gneiss;
        cells.push([a, y, b, id]);
        if (id === BLOCK.CRYSTAL && (!crest || y > crest[1])) crest = [a, y, b];
      }
    }
  }
  return { name: 'The Crystal Sanctuary', origin: [x, floor, z], axis, cells, footings, route, crest };
}

export const openCrystalSanctuaryWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'crystal sanctuary');
