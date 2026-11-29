// Broad blue-ice treads leading to a retained Glacierlands ridge.
import { BLOCK, worldKey } from '../voxel.mjs';
import { glacierlandsWeight } from './s4-glacierlands.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const runs = Array.from({ length: 17 }, (_, index) => index - 8);

export function surveyGiantsStairway(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || !directions[turn] || typeof reservedAt !== 'function' ||
      glacierlandsWeight(x, z, world.seed) < .72) return null;
  const [dx, dz] = directions[turn];
  const at = (run, cross) => [x + run * dx - cross * dz, z + run * dz + cross * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (glacierlandsWeight(a, b, world.seed) < .58) return null;
    const y = Math.max(...world._columnPlan(a, b).keys());
    return y >= 4 && y <= 18 && caps.has(world.get(a, y, b)) && !protectedAt(a, y, b) &&
      !protectedAt(a, y - 1, b) && world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const lower = cap(...at(-8, 0)), upper = cap(...at(8, 0));
  if (lower === null || upper === null) return null;
  const rise = upper - lower;
  if (rise < 5 || rise > 9) return null;
  const natural = runs.map(run => cap(...at(run, 0)));
  if (natural.includes(null)) return null;

  // Raise only the low spots that prevent a continuous one-block grade.
  // Both terminal stations must still land on their original snow or ice.
  const grade = natural.map((_, index) => Math.max(lower + Math.floor(index * rise / 16),
    ...natural.map((height, from) => height - Math.abs(from - index))));
  if (grade[0] !== lower || grade.at(-1) !== upper || grade.some((height, i) =>
    i > 0 && (height < grade[i - 1] || height > grade[i - 1] + 1))) return null;

  const cells = [], footings = [], route = [];
  function column(a, b, bottom, top, surface) {
    if (bottom >= top || top - bottom > 5) return false;
    for (let y = bottom + 1; y <= top; y++) {
      if (!clear(a, y, b)) return false;
      cells.push([a, y, b, y === top ? surface : blueIce]);
    }
    footings.push([a, bottom, b]);
    return true;
  }
  let addedTreads = 0;
  for (const [index, run] of runs.entries()) {
    const floor = grade[index], [a, b] = at(run, 0);
    if (![1, 2, 3].every(dy => clear(a, floor + dy, b))) return null;
    route.push([a, floor + 1, b]);
    if (floor > natural[index]) {
      if (!column(a, b, natural[index], floor, clearIce)) return null;
      addedTreads++;
    }
    if (Math.abs(run) > 6) continue;
    for (const cross of [-1, 1]) {
      const [c, d] = at(run, cross), base = cap(c, d);
      if (base === null || base > floor + 1) return null;
      if (base < floor && !column(c, d, base, floor, rime)) return null;
    }
  }
  if (addedTreads < 4) return null;
  const crests = [];
  for (const cross of [-2, 2]) {
    const [a, b] = at(5, cross), base = cap(a, b), peak = grade[13] + 4;
    if (base === null || !column(a, b, base, peak, clearIce)) return null;
    crests.push([a, peak, b]);
  }
  return { name: "Giant's Stairway", origin: [x, grade[8], z], axis: dx === 0 ? 'z' : 'x',
    cells, footings, route, crest: crests[0], crests, rise, addedTreads };
}

export const openGiantsStairwayWitness = openFrostboundIceFormationWitness;
