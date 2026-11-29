// A broad frozen Leviathan with flukes, paired flippers and a rime crest.
import { BLOCK, worldKey } from '../voxel.mjs';
import { glacierlandsWeight } from './s4-glacierlands.mjs';
import { whiteExpanseWeight } from './s4-white-expanse.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const profile = [[-9, 1, 4], [-8, 1, 5], [-7, 2, 6], [-6, 2, 6], [-5, 3, 7], [-4, 3, 7],
  [-3, 4, 8], [-2, 4, 8], [-1, 4, 8], [0, 4, 8], [1, 4, 8], [2, 4, 7], [3, 4, 7], [4, 4, 7],
  [5, 4, 6], [6, 3, 6], [7, 3, 5], [8, 2, 5]];

export const frozenLeviathanWeight = (x, z, seed) =>
  Math.max(glacierlandsWeight(x, z, seed), whiteExpanseWeight(x, z, seed));

export function surveyFrozenLeviathan(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function' ||
      frozenLeviathanWeight(x, z, world.seed) < .78) return null;
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const at = (run, cross) => [x + run * dx - cross * dz, z + run * dz + cross * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (frozenLeviathanWeight(a, b, world.seed) < .63) return null;
    const y = Math.max(...world._columnPlan(a, b).keys());
    return y >= 4 && y <= 13 && caps.has(world.get(a, y, b)) && !protectedAt(a, y, b) &&
      !protectedAt(a, y - 1, b) && world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [], footings = [], cells = new Map();
  function put(run, cross, height, id) {
    const [a, b] = at(run, cross), y = floor + height;
    if (!clear(a, y, b)) return false;
    cells.set(worldKey(a, y, b), [a, y, b, id]);
    return true;
  }
  for (let run = -10; run <= 10; run++) {
    const [a, b] = at(run, 8), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 2 || (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, ground + dy, b))) return null;
    route.push([a, ground + 1, b]);
  }
  for (const run of [-8, -4, 0, 4, 7]) for (const cross of [-1, 1]) {
    const [a, b] = at(run, cross), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 2) return null;
    footings.push([a, ground, b]);
    for (let height = ground - floor + 1; height <= 3; height++) {
      if (!put(run, cross, height, blueIce)) return null;
    }
  }
  for (const [run, width, top] of profile) for (let cross = -width; cross <= width; cross++) {
    const edge = Math.abs(cross) === width, bottom = edge && width > 2 ? 4 : 3;
    for (let height = bottom; height <= top - Number(edge); height++) {
      const eye = run === 6 && edge && height === 5;
      if (eye || !edge && height > bottom + 1 && height < top - 1 && Math.abs(run) < 6) continue;
      const id = height === top ? rime : run >= 6 && height >= 4 ? clearIce : blueIce;
      if (!put(run, cross, height, id)) return null;
    }
  }
  for (const side of [-1, 1]) {
    for (let width = 1; width <= 5; width++) {
      const run = -9 - Math.floor(width / 2), cross = side * width;
      if (!put(run, cross, 3, blueIce) || !put(run + 1, cross, 3, blueIce) ||
          !put(run, cross, 4, width >= 4 ? clearIce : rime)) return null;
    }
    for (let width = 4; width <= 7; width++) {
      const run = 5 - (width - 4), cross = side * width;
      if (!put(run, cross, 4, blueIce) || !put(run + 1, cross, 4, blueIce) ||
          !put(run + 1, cross, 5, width >= 6 ? clearIce : rime)) return null;
    }
  }
  for (const run of [-2, -1, 0]) if (!put(run, 0, 9, rime)) return null;
  if (!put(-1, 0, 10, clearIce)) return null;
  const [a, b] = at(-1, 0);
  return { name: 'Frozen Leviathan', origin: [x, floor, z], axis: dx ? 'x' : 'z', cells: [...cells.values()], footings, route,
    crest: [a, floor + 10, b] };
}

export const openFrozenLeviathanWitness = openFrostboundIceFormationWitness;
