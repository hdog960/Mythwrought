// A fallen stone figure on untouched White Expanse terrain, with a walk along its face.
import { BLOCK, worldKey } from '../voxel.mjs';
import { whiteExpanseWeight } from './s4-white-expanse.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, blueIce = 276, permafrost = 278, rime = 279;
const caps = new Set([snow, 275, blueIce, rime]);
// Side rows trace two boots, a lean torso, one outstretched arm and a head above the collar.
const profile = [
  [-3,  0, [2, 3, 4, 6, 5, 4, 3]],
  [-2, -8, [3, 4, 3, 3, 3, 3, 4, 5, 6, 8, 8, 6, 7, 9, 10, 9, 6]],
  [-1, -9, [3, 4, 5, 4, 3, 3, 4, 5, 6, 7, 9, 10, 9, 8, 10, 12, 11, 8, 5]],
  [ 0, -5, [2, 3, 4, 5, 6, 7, 9, 10, 9, 7, 10, 12, 13, 10, 6]],
  [ 1, -9, [4, 5, 5, 4, 4, 4, 4, 5, 6, 7, 8, 9, 8, 7, 9, 11, 11, 9, 5]],
  [ 2, -8, [4, 4, 3, 3, 3, 4, 5, 5, 5, 6, 7, 8, 5, 7, 8, 8, 6]],
  [ 3,  0, [4, 5, 6, 6, 4, 3]],
  [ 4,  0, [3, 4, 4, 3, 3]]
];

export function surveySleepingTitan(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function' ||
      whiteExpanseWeight(x, z, world.seed) < .85) return null;
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const at = (run, cross) => [x + run * dx - cross * dz, z + run * dz + cross * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const vacant = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (whiteExpanseWeight(a, b, world.seed) < .66) return null;
    const floor = Math.max(...world._columnPlan(a, b).keys());
    if (floor < 4 || floor > 14 || !caps.has(world.get(a, floor, b)) || protectedAt(a, floor, b) ||
        protectedAt(a, floor - 1, b) || world.get(a, floor - 1, b) === BLOCK.AIR) return null;
    return floor;
  }

  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = [], footings = [], route = [];
  for (let run = -9; run <= 9; run++) {
    const [a, b] = at(run, -5), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 3 ||
        (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => vacant(a, ground + dy, b))) return null;
    route.push([a, ground + 1, b]);
  }
  for (const [cross, start, heights] of profile) for (const [index, height] of heights.entries()) {
    const run = start + index, [a, b] = at(run, cross), ground = cap(a, b), top = floor + height;
    if (ground === null || Math.abs(ground - floor) > 2 || ground >= top) return null;
    footings.push([a, ground, b]);
    for (let y = ground + 1; y <= top; y++) {
      if (!vacant(a, y, b)) return null;
      const glaze = y === top || (run >= 5 && cross === -2 && y === top - 1);
      cells.push([a, y, b, glaze ? (run >= 5 && cross === -2 ? blueIce : rime) : permafrost]);
    }
  }
  const [a, b] = at(7, 0);
  return { name: 'Sleeping Titan', origin: [x, floor, z], axis: turn % 2 === 0 ? 'x' : 'z',
    crest: [a, floor + 13, b], cells, footings, route };
}

export const openSleepingTitanWitness = openFrostboundIceFormationWitness;
