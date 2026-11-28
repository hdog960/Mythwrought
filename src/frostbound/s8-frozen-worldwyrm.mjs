// Colossal ice formation on retained Glacierlands footing and approach cells.
import { BLOCK, worldKey } from '../voxel.mjs';
import { glacierlandsWeight } from './s4-glacierlands.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const ribs = [[-11, 3], [-7, 4], [-3, 4], [1, 5], [5, 4], [9, 3]];
const spineHeight = run => 11 - Math.floor(Math.abs(run - 1) / 3);

export function surveyFrozenWorldwyrm(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function' ||
      glacierlandsWeight(x, z, world.seed) < .78) return null;
  const at = (run, cross) => axis === 'x' ? [x + run, z + cross] : [x + cross, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const vacant = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (glacierlandsWeight(a, b, world.seed) < .6) return null;
    const floor = Math.max(...world._columnPlan(a, b).keys());
    if (floor < 4 || floor > 13 || !caps.has(world.get(a, floor, b)) || protectedAt(a, floor, b) ||
        protectedAt(a, floor - 1, b) || world.get(a, floor - 1, b) === BLOCK.AIR) return null;
    return floor;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = new Map(), footings = [], route = [];
  function add(a, low, high, b, id) {
    for (let y = low; y <= high; y++) {
      if (!vacant(a, y, b)) return false;
      const key = worldKey(a, y, b);
      if (!cells.has(key)) cells.set(key, [a, y, b, id]);
    }
    return true;
  }
  for (let run = -10; run <= 10; run++) {
    const [a, b] = at(run, 0), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 1 ||
        (route.length > 0 && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => vacant(a, ground + dy, b))) return null;
    route.push([a, ground + 1, b]);
  }
  for (let run = -15; run <= 13; run++) {
    const [a, b] = at(run, 0), crown = floor + spineHeight(run);
    if (!add(a, crown - 1, crown, b, run % 4 === 0 ? rime : blueIce)) return null;
  }
  for (const [run, width] of ribs) for (const side of [-1, 1]) {
    const [a, b] = at(run, width * side), ground = cap(a, b), crown = floor + spineHeight(run);
    if (ground === null || Math.abs(ground - floor) > 2) return null;
    footings.push([a, ground, b]);
    // Every inward step shares an edge with the outer step and the spine.
    let outerTop = crown - Math.ceil(width * .8);
    if (!add(a, ground + 1, outerTop, b, blueIce)) return null;
    for (let cross = width - 1; cross >= 1; cross--) {
      const [c, d] = at(run, cross * side), top = crown - Math.floor(cross * .8);
      if (!add(c, outerTop, top, d, cross === 1 ? clearIce : blueIce)) return null;
      outerTop = top;
    }
  }
  for (let run = 13; run <= 15; run++) {
    const crown = floor + spineHeight(13);
    for (let cross = -2; cross <= 2; cross++) {
      const [a, b] = at(run, cross);
      if (!add(a, crown - 2, crown + Number(run < 15), b, Math.abs(cross) === 2 ? rime : blueIce)) return null;
    }
  }
  return { name: 'Frozen Worldwyrm', origin: [x, floor, z], axis, cells: [...cells.values()], footings, route };
}

export const openFrozenWorldwyrmWitness = openFrostboundIceFormationWitness;
