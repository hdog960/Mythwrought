// An ancient Frostfather and its rooted younger pines in a sheltered clearing.
import { BLOCK, worldKey } from '../voxel.mjs';
import { admitTree } from './s2-trees.mjs';
import { winterTreeMaterials } from './s2-forest.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';
import { inspectFrostboundFormationWalk } from './s7-glacier-bridge.mjs';

const caps = new Set([272, 276, 279]);

export function surveyFrostfatherGrove(world, cx, cz, { reservedAt = () => false } = {}) {
  if (![cx, cz].every(Number.isSafeInteger) || typeof reservedAt !== 'function') return null;
  const root = world.forestChunk(cx, cz).site;
  if (root?.family !== 'frostfather' || world.get(root.x, root.floor + 1, root.z) !== BLOCK.WOOD) return null;
  const { x, floor, z } = root, young = [], cells = [], reserved = new Set();
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    const y = Math.max(...world._columnPlan(a, b).keys());
    if (!Number.isInteger(y) || y < 4 || y > 11 || !caps.has(world.get(a, y, b)) || protectedAt(a, y, b) ||
        protectedAt(a, y - 1, b) || world.get(a, y - 1, b) === BLOCK.AIR) return null;
    return y;
  }
  for (const side of [-1, 1]) {
    for (const [dx, dz] of [[6, -6], [7, -5], [7, -3], [6, 6], [7, 5], [7, 3]]) {
      const a = x + dx * side, b = z + dz, y = cap(a, b);
      if (y === null || Math.abs(y - floor) > 3) continue;
      const pine = admitTree(world, 'snowpine', a, y, b, 8);
      if (!pine || pine.some(([p, q, r]) => reserved.has(worldKey(p, q, r)) || protectedAt(p, q, r))) continue;
      young.push([a, y, b]);
      for (const cell of winterTreeMaterials('snowpine', pine, a, b)) {
        reserved.add(worldKey(...cell.slice(0, 3)));
        cells.push(cell);
      }
      break;
    }
  }
  if (young.length !== 2) return null;
  for (const offset of [3, 4, -3, -4, 5, -5]) {
    const route = [];
    for (let run = -7; run <= 7; run++) {
      const a = x + run, b = z + offset, y = cap(a, b);
      if (y === null || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
          ![1, 2].every(dy => world.get(a, y + dy, b) === BLOCK.AIR && !protectedAt(a, y + dy, b) &&
            !reserved.has(worldKey(a, y + dy, b)))) break;
      route.push([a, y + 1, b]);
    }
    if (route.length !== 15 || protectedAt(x, floor, z)) continue;
    const plan = { name: 'Frostfather Grove', origin: [x, floor, z], evergreens: young, ancient: root,
      high: [x, floor + root.height, z], cells, axis: 'x', route };
    const walk = inspectFrostboundFormationWalk(world, plan);
    if (walk) return { ...plan, walk };
  }
  return null;
}

export const openFrostfatherGroveWitness = openFrostboundIceFormationWitness;
