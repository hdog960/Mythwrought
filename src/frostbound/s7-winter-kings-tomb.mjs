// A grounded froststone chamber with an undisturbed central passage.
import { BLOCK, worldKey } from '../voxel.mjs';
import { whiteExpanseWeight } from './s4-white-expanse.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const chamber = [[-4, 2, 5], [-3, 3, 5], [-2, 4, 6], [-1, 4, 6], [0, 4, 7],
  [1, 4, 6], [2, 4, 6], [3, 3, 5], [4, 2, 5]];

export function surveyWinterKingsTomb(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || !directions[turn] || typeof reservedAt !== 'function' ||
      whiteExpanseWeight(x, z, world.seed) < .75) return null;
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
  const route = [], footings = [], cells = [];
  function put(run, side, level, id) {
    const [a, b] = at(run, side), y = floor + level;
    if (!clear(a, y, b)) return false;
    cells.push([a, y, b, id]);
    return true;
  }
  for (let run = -7; run <= 7; run++) {
    const [a, b] = at(run, 0), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 1 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, y + dy, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (const [run, width, high] of chamber) {
    for (const side of [-width, width]) {
      const [a, b] = at(run, side), native = cap(a, b);
      if (native === null || native < floor - 2 || native >= floor + 2) return null;
      footings.push([a, native, b]);
      for (let y = native + 1; y < floor + high - 1; y++) {
        if (!put(run, side, y - floor, blueIce)) return null;
      }
    }
    for (let side = -width; side <= width; side++) {
      const shoulder = Math.abs(side) >= width - 1;
      for (let level = high - 1; level <= high - Number(shoulder); level++) {
        const id = run === 0 && side === 0 ? clearIce : level === high ? rime : blueIce;
        if (!put(run, side, level, id)) return null;
      }
    }
  }
  // The raised casket is tucked into a side alcove, clear of the entire walk.
  for (let run = -1; run <= 1; run++) {
    const [a, b] = at(run, 2), native = cap(a, b);
    if (native === null || Math.abs(native - floor) > 1) return null;
    footings.push([a, native, b]);
    for (let y = native + 1; y <= floor + 2; y++) {
      if (!put(run, 2, y - floor, y === floor + 2 ? rime : blueIce)) return null;
    }
  }
  if (!put(0, 2, 3, clearIce)) return null;
  const blocked = new Set(cells.map(([a, y, b]) => worldKey(a, y, b)));
  if (route.some(([a, feet, b]) => [0, 1, 2].some(dy => blocked.has(worldKey(a, feet + dy, b))))) return null;
  const [a, b] = at(0, 2);
  return { name: "Winter King's Tomb", origin: [x, floor, z], axis: dx ? 'x' : 'z', cells, footings, route,
    crest: [x, floor + 7, z], casket: [a, floor + 3, b] };
}

export const openWinterKingsTombWitness = openFrostboundIceFormationWitness;
