// Two fractured ice rims around a passage through the White Expanse.
import { BLOCK, worldKey } from '../voxel.mjs';
import { whiteExpanseWeight } from './s4-white-expanse.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const rims = [
  [[-5, -2, 3], [-4, -2, 6], [-4, -3, 4], [-3, -2, 8], [-3, -3, 5], [-2, -2, 5], [-1, -2, 3]],
  [[0, 3, 3], [1, 3, 5], [1, 4, 3], [2, 3, 7], [2, 4, 4], [3, 3, 4], [4, 3, 3]]
];

export function surveyBrokenCrown(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function' ||
    whiteExpanseWeight(x, z, world.seed) < .8) return null;
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const at = (run, cross) => [x + run * dx - cross * dz, z + run * dz + cross * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const vacant = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (whiteExpanseWeight(a, b, world.seed) < .64) return null;
    const y = Math.max(...world._columnPlan(a, b).keys());
    return y >= 4 && y <= 14 && caps.has(world.get(a, y, b)) && !protectedAt(a, y, b) &&
      !protectedAt(a, y - 1, b) && world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [];
  for (let run = -6; run <= 6; run++) {
    const [a, b] = at(run, 0), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 2 || (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
      ![1, 2, 3].every(dy => vacant(a, ground + dy, b))) return null;
    route.push([a, ground + 1, b]);
  }
  const clusters = [], footings = [];
  for (const rim of rims) {
    const cells = [];
    for (const [run, cross, rise] of rim) {
      const [a, b] = at(run, cross), ground = cap(a, b), top = floor + rise;
      if (ground === null || Math.abs(ground - floor) > 1 || ground + 1 >= top) return null;
      footings.push([a, ground, b]);
      for (let y = ground + 1; y <= top; y++) {
        if (!vacant(a, y, b)) return null;
        cells.push([a, y, b, y === top ? rime : rise >= 6 && y > top - 3 ? clearIce : blueIce]);
      }
    }
    clusters.push(cells);
  }
  const [a, b] = at(-3, -2);
  return { name: 'Broken Crown', origin: [x, floor, z], axis: turn % 2 === 0 ? 'x' : 'z',
    tip: [a, floor + 8, b], cells: clusters.flat(), clusterSizes: clusters.map(cells => cells.length), footings, route };
}

export const openBrokenCrownWitness = openFrostboundIceFormationWitness;
