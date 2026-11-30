// A stone vault on two native ridges, with open approaches at either end.
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

export function surveyEchoingHall(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function' ||
      planMountainSubregionAt(x, z, world.seed) !== 'broken-ridges') return null;
  const at = (run, side) => axis === 'x' ? [x + run, z + side] : [x + side, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves?.get(a, y, b) !== undefined || reservedAt(a, y, b);
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR &&
    world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    const y = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(y) && y >= 25 && y <= 136 && [0, 1].every(dy =>
      mountainV8Material(world.get(a, y - dy, b))?.terrain && !protectedAt(a, y - dy, b)) ? y : null;
  }

  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = [], footings = [], route = [];
  for (let run = -6; run <= 6; run++) {
    const [a, b] = at(run, 0), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 4 ||
        (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(rise => clear(a, ground + rise, b))) return null;
    route.push([a, ground + 1, b]);
  }

  for (let run = -3; run <= 3; run++) {
    const runFloor = route[run + 6][1] - 1;
    // Wall columns meet the two-layer stepped vault with face contact.
    for (let side = -3; side <= 3; side++) {
      const [a, b] = at(run, side), wall = Math.abs(side) === 3;
      const top = runFloor + 6 + (3 - Math.abs(side));
      let bottom = top - 1;
      if (wall) {
        const ground = cap(a, b);
        if (ground === null || Math.abs(ground - runFloor) > 5) return null;
        bottom = ground + 1;
        footings.push([a, ground, b]);
      }
      for (let y = bottom; y <= top; y++) {
        if (!clear(a, y, b)) return null;
        const id = y === top ? material.slate : material.gneiss;
        cells.push([a, y, b, id]);
      }
    }
  }
  return { name: 'The Echoing Hall', origin: [x, floor, z], axis, cells, footings, route, crest: [x, floor + 9, z] };
}

export const openEchoingHallWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'echoing hall');
