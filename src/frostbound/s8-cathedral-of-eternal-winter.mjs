// Pointed ice ribs and a high spire above a retained White Expanse nave.
import { BLOCK, worldKey } from '../voxel.mjs';
import { whiteExpanseWeight } from './s4-white-expanse.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const ribs = [-6, -3, 0, 3, 6];

export function surveyCathedralOfEternalWinter(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || !directions[turn] || typeof reservedAt !== 'function' ||
      whiteExpanseWeight(x, z, world.seed) < .78) return null;
  const [dx, dz] = directions[turn];
  const at = (run, side) => [x + run * dx - side * dz, z + run * dz + side * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (whiteExpanseWeight(a, b, world.seed) < .61) return null;
    const y = Math.max(...world._columnPlan(a, b).keys());
    return y >= 4 && y <= 15 && caps.has(world.get(a, y, b)) && !protectedAt(a, y, b) &&
      !protectedAt(a, y - 1, b) && world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [], footings = [], cells = new Map();
  function put(run, side, height, id) {
    const [a, b] = at(run, side), y = floor + height;
    if (!clear(a, y, b)) return false;
    cells.set(worldKey(a, y, b), [a, y, b, id]);
    return true;
  }
  for (let run = -9; run <= 9; run++) {
    const [a, b] = at(run, 0), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 2 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, y + dy, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (const run of ribs) {
    for (const side of [-4, 4]) {
      const [a, b] = at(run, side), y = cap(a, b);
      if (y === null || Math.abs(y - floor) > 2) return null;
      footings.push([a, y, b]);
      for (let height = y + 1 - floor; height <= 7; height++) {
        if (!put(run, side, height, height === 7 ? rime : blueIce)) return null;
      }
    }
    for (let side = -3; side <= 3; side++) {
      const high = 11 - Math.abs(side);
      if (!put(run, side, high - 1, blueIce) || !put(run, side, high, clearIce)) return null;
    }
  }
  for (let run = -6; run <= 6; run++) {
    if (!put(run, 0, 11, rime)) return null;
    for (const side of [-4, 4]) if (!put(run, side, 7, rime)) return null;
  }
  for (let height = 12; height <= 16; height++) if (!put(0, 0, height, height >= 15 ? clearIce : blueIce)) return null;
  for (const run of [-1, 1]) for (let height = 12; height <= 13; height++) {
    if (!put(run, 0, height, blueIce)) return null;
  }
  return { name: 'Cathedral of Eternal Winter', origin: [x, floor, z], axis: dx ? 'x' : 'z', cells: [...cells.values()],
    footings, route, crest: [x, floor + 16, z], nave: [x, floor + 10, z] };
}

export const openCathedralOfEternalWinterWitness = openFrostboundIceFormationWitness;
