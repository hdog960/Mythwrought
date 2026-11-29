// Five mineral ribs frame a naturally graded passage through a crystalline ridge.
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export function surveyGlassCathedral(world, { x, z, turn, span = 8, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || !directions[turn] || ![6, 8].includes(span) || typeof reservedAt !== 'function' ||
    planMountainSubregionAt(x, z, world.seed) !== 'crystal-escarpments') return null;
  const [dx, dz] = directions[turn];
  const ribs = [-2, -1, 0, 1, 2].map(step => step * (span / 2 - 1));
  const at = (run, side) => [x + run * dx - side * dz, z + run * dz + side * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves?.get(a, y, b) !== undefined || reservedAt(a, y, b);
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    const y = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(y) && y >= 27 && y <= 218 && [0, 1].every(dy =>
      mountainV8Material(world.get(a, y - dy, b))?.terrain && !protectedAt(a, y - dy, b)) ? y : null;
  }
  const floor = cap(x, z), route = [], footings = [], cells = [];
  if (floor === null) return null;
  function put(run, rise, side, id) {
    const [a, b] = at(run, side), y = floor + rise;
    if (!clear(a, y, b)) return false;
    cells.push([a, y, b, id]);
    return true;
  }
  for (let run = -span; run <= span; run++) {
    const [a, b] = at(run, 0), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 3 || (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
      ![1, 2, 3].every(rise => clear(a, ground + rise, b))) return null;
    route.push([a, ground + 1, b]);
  }
  for (const run of ribs) {
    for (const side of [-3, 3]) {
      const [a, b] = at(run, side), ground = cap(a, b);
      if (ground === null || Math.abs(ground - floor) > 3 ||
        planMountainSubregionAt(a, b, world.seed) !== 'crystal-escarpments') return null;
      footings.push([a, ground, b]);
      for (let y = ground + 1; y <= floor + 6; y++) {
        if (!put(run, y - floor, side, y < floor + 3 ? material.gneiss : BLOCK.CRYSTAL)) return null;
      }
    }
    for (const side of [-2, -1, 0, 1, 2]) {
      const height = 9 - Math.abs(side);
      if (!put(run, height - 1, side, material.gneiss) || !put(run, height, side, BLOCK.CRYSTAL)) return null;
    }
    if (!put(run, 10, 0, BLOCK.CRYSTAL)) return null;
  }
  for (let run = -span + 3; run <= span - 3; run++) {
    if (ribs.includes(run)) continue;
    if (!put(run, 9, 0, BLOCK.CRYSTAL) || (Math.abs(run) <= 2 && !put(run, 10, 0, BLOCK.CRYSTAL))) return null;
  }
  return { name: 'The Glass Cathedral', origin: [x, floor, z], route, cells, footings, crest: [x, floor + 10, z] };
}

export const openGlassCathedralWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'glass-cathedral');
