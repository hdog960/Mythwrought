// Frostbound's v4 grove pairs its ancient forest owner with two low snowpines.
import { BLOCK, worldKey } from '../voxel.mjs';
import { physicalRegionAt } from '../world-height.mjs';
import { admitFrostboundTree, forestModulo as mod, frostboundForestRoll as forestRoll } from './forest-trees.mjs';

export const FROSTFATHER_MAX_Y = 77;

const caps = new Set([272, 276, 279]);

export function surveyFrostfatherGrove(world, cx, cz, { reservedAt, inspectWalk }) {
  const { seed } = world;
  // The source selects an ancient site once per 12×12 forest-chunk lattice.
  if (mod(cx - mod(seed, 12), 12) || mod(cz - mod(seed >>> 4, 12), 12) || forestRoll(cx, cz, seed, 81) >= .88)
    return null;
  const x = cx * 16 + 8, z = cz * 16 + 8;
  const floor = Math.max(...world._columnPlan(x, z).keys());
  const height = 35 + Math.floor(forestRoll(cx, cz, seed, 97) * 26);
  if (!Number.isInteger(floor) || floor + height > FROSTFATHER_MAX_Y) return null;
  const protectedAt = (a, y, b) => reservedAt(a, y, b) || world.environmentCaves.get(a, y, b) !== undefined;
  const ancient = admitFrostboundTree(world, 'frostfather', x, floor, z, height, protectedAt);
  if (!ancient) return null;
  const owners = new Set(ancient.map(([a, y, b]) => physicalRegionAt(a, y, b)).filter(region => region.kind === 'upper')
    .map(region => region.key));
  if (owners.size > 4) return null;

  const cells = [...ancient], evergreens = [];
  const reserved = new Set(ancient.map(([a, y, b]) => worldKey(a, y, b)));
  const groveProtected = (a, y, b) => protectedAt(a, y, b) || reserved.has(worldKey(a, y, b));
  function cap(a, b) {
    const y = Math.max(...world._columnPlan(a, b).keys());
    if (!Number.isInteger(y) || y < 4 || y > 11 || !caps.has(world.get(a, y, b)) || groveProtected(a, y, b) ||
        groveProtected(a, y - 1, b) || !world.get(a, y - 1, b)) return null;
    return y;
  }
  for (const side of [-1, 1]) for (const [dx, dz] of [[6, -6], [7, -5], [7, -3], [6, 6], [7, 5], [7, 3]]) {
    const a = x + dx * side, b = z + dz, y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 3) continue;
    const pine = admitFrostboundTree(world, 'snowpine', a, y, b, 8, groveProtected);
    if (!pine) continue;
    evergreens.push([a, y, b]);
    for (const cell of pine) {
      reserved.add(worldKey(...cell));
      cells.push(cell);
    }
    break;
  }
  if (evergreens.length !== 2) return null;

  for (const offset of [3, 4, -3, -4, 5, -5]) {
    const route = [];
    for (let run = -7; run <= 7; run++) {
      const a = x + run, b = z + offset, y = cap(a, b);
      if (y === null || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
          ![1, 2].every(dy => world.get(a, y + dy, b) === BLOCK.AIR && !groveProtected(a, y + dy, b))) break;
      route.push([a, y + 1, b]);
    }
    if (route.length !== 15) continue;
    const plan = { name: 'Frostfather Grove', origin: [x, floor, z], evergreens, high: [x, floor + height, z],
      cells, axis: 'x', route };
    const walk = inspectWalk(world, plan);
    if (walk) return { ...plan, walk };
  }
  return null;
}
