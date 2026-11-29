// A grounded ice curtain over a natural Glacierlands drop.
import { BLOCK, worldKey } from '../voxel.mjs';
import { glacierlandsWeight } from './s4-glacierlands.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';
import { inspectFrostboundFormationWalk } from './s7-glacier-bridge.mjs';

const clearIce = 275, blueIce = 276, rime = 279, caps = new Set([272, clearIce, blueIce, rime]);

export function surveyEverfrozenFalls(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function' ||
    glacierlandsWeight(x, z, world.seed) < .75) return null;
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const at = (run, across) => [x + run * dx - across * dz, z + run * dz + across * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const vacant = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function support(a, b) {
    const y = Math.max(...world._columnPlan(a, b).keys());
    return y >= 3 && y <= 15 && glacierlandsWeight(a, b, world.seed) >= .62 &&
      caps.has(world.get(a, y, b)) && !protectedAt(a, y, b) && !protectedAt(a, y - 1, b) &&
      world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const top = support(x, z), [frontX, frontZ] = at(1, 0), bottom = support(frontX, frontZ);
  if (top === null || bottom === null || top - bottom < 3 || top - bottom > 6) return null;
  const cells = [], footings = [], backing = [], route = [];
  for (let side = -1; side <= 1; side++) {
    const [a, b] = at(0, side), [c, d] = at(1, side);
    const bank = support(a, b), base = support(c, d);
    if (bank === null || base === null || Math.abs(bank - top) > 1 ||
      Math.abs(base - bottom) > 1 || bank - base < 2 || !vacant(a, bank + 1, b)) return null;
    footings.push([a, bank, b], [c, base, d]);
    cells.push([a, bank + 1, b, blueIce]);
    for (let y = base + 1; y <= bank + 1; y++) {
      if (!vacant(c, y, d)) return null;
      if (y <= bank) {
        if (protectedAt(a, y, b) || world.get(a, y, b) === BLOCK.AIR) return null;
        backing.push([a, y, b]);
      }
      cells.push([c, y, d, side === 0 && y > base + 1 ? clearIce : blueIce]);
    }
    const [e, f] = at(2, side), apron = support(e, f);
    if (apron === null || Math.abs(apron - base) > 1 || !vacant(e, apron + 1, f)) return null;
    footings.push([e, apron, f]);
    cells.push([e, apron + 1, f, rime]);
  }
  const axis = turn % 2 === 0 ? 'z' : 'x';
  for (const radius of [5, 4, 3]) for (const run of [4, 3, 5]) {
    route.length = 0;
    for (let side = -radius; side <= radius; side++) {
      const [a, b] = at(run, side), y = support(a, b);
      if (y === null || Math.abs(y - bottom) > 2 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => vacant(a, y + dy, b))) break;
      route.push([a, y + 1, b]);
    }
    if (route.length !== radius * 2 + 1) continue;
    const component = axis === 'x' ? 0 : 2;
    const path = route[0][component] < route.at(-1)[component] ? [...route] : [...route].reverse();
    const plan = { name: 'Everfrozen Falls', origin: [x, top, z], crest: [frontX, top + 1, frontZ],
      drop: top - bottom, axis, cells, footings, backing, route: path };
    const walk = inspectFrostboundFormationWalk(world, plan);
    if (walk) return { ...plan, walk };
  }
  return null;
}

export const openEverfrozenFallsWitness = openFrostboundIceFormationWitness;
