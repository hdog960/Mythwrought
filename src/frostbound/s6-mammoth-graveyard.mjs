// Three rooted fossil silhouettes along a clear White Expanse passage.
import { BLOCK, worldKey } from '../voxel.mjs';
import { whiteExpanseWeight } from './s4-white-expanse.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';
import { inspectFrostboundFormationWalk } from './s7-glacier-bridge.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const sites = [[-7, -4, 5], [0, 5, 7], [7, -5, 6]];

export function surveyMammothGraveyard(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function' ||
    whiteExpanseWeight(x, z, world.seed) < .8) return null;
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const point = (run, cross) => [x + run * dx - cross * dz, z + run * dz + cross * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const vacant = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (whiteExpanseWeight(a, b, world.seed) < .62) return null;
    const y = Math.max(...world._columnPlan(a, b).keys());
    return y >= 4 && y <= 14 && caps.has(world.get(a, y, b)) && !protectedAt(a, y, b) &&
      !protectedAt(a, y - 1, b) && world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [], cells = new Map(), footings = [], skulls = [];
  for (let run = -9; run <= 9; run++) {
    const [a, b] = point(run, 0), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 2 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
      ![1, 2, 3].every(dy => vacant(a, y + dy, b))) return null;
    route.push([a, y + 1, b]);
  }
  function add(run, cross, low, high, id) {
    const [a, b] = point(run, cross);
    for (let y = low; y <= high; y++) {
      if (!vacant(a, y, b)) return false;
      cells.set(worldKey(a, y, b), [a, y, b, id]);
    }
    return true;
  }
  for (const [root, side, height] of sites) {
    const [a, b] = point(root, side), local = cap(a, b), spine = local + height;
    if (local === null || Math.abs(local - floor) > 2) return null;
    for (let run = root - 2; run <= root + 3; run++) {
      if (!add(run, side, spine - 1, spine, run === root + 3 ? clearIce : rime)) return null;
    }
    for (const run of [root - 2, root, root + 2]) for (const cross of [side - 2, side + 2]) {
      const [x, z] = point(run, cross), foot = cap(x, z);
      if (foot === null || Math.abs(foot - local) > 1 || !add(run, cross, foot + 1, spine - 2, blueIce)) return null;
      footings.push([x, foot, z]);
      if (!add(run, side + Math.sign(cross - side), spine - 2, spine, rime)) return null;
    }
    for (const direction of [-1, 1]) {
      const cross = side + direction;
      if (!add(root + 3, cross, spine - 2, spine - 1, rime) || !add(root + 4, cross, spine - 3, spine - 2, clearIce) ||
        !add(root + 5, cross, spine - 4, spine - 3, clearIce)) return null;
    }
    const [aHead, bHead] = point(root + 3, side);
    skulls.push([aHead, spine, bHead]);
  }
  const axis = turn % 2 === 0 ? 'x' : 'z';
  const plan = { name: 'Mammoth Graveyard', origin: [x, floor, z], axis, cells: [...cells.values()], footings, skulls, route };
  const walk = inspectFrostboundFormationWalk(world, plan);
  return walk ? { ...plan, walk } : null;
}

export const openMammothGraveyardWitness = openFrostboundIceFormationWitness;
