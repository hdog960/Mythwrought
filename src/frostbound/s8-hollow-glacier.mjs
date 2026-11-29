// A broad glacial shell encloses a retained, through-walkable ice hall.
import { BLOCK, worldKey } from '../voxel.mjs';
import { glacierlandsWeight } from './s4-glacierlands.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const shell = [[2, 5], [3, 6], [4, 7], [5, 8], [6, 9], [6, 10], [6, 11], [7, 12],
  [7, 12], [7, 12], [6, 11], [6, 10], [5, 9], [4, 8], [4, 7], [3, 6], [2, 5]];

export function surveyHollowGlacier(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || !directions[turn] || typeof reservedAt !== 'function' ||
      glacierlandsWeight(x, z, world.seed) < .77) return null;
  const [dx, dz] = directions[turn];
  const at = (run, side) => [x + run * dx - side * dz, z + run * dz + side * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (glacierlandsWeight(a, b, world.seed) < .58) return null;
    const y = Math.max(...world._columnPlan(a, b).keys());
    return y >= 4 && y <= 15 && caps.has(world.get(a, y, b)) && !protectedAt(a, y, b) &&
      !protectedAt(a, y - 1, b) && world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [], footings = [], cells = [];
  function put(run, side, y, id) {
    const [a, b] = at(run, side);
    if (!clear(a, y, b)) return false;
    cells.push([a, y, b, id]);
    return true;
  }
  for (let run = -10; run <= 10; run++) {
    const [a, b] = at(run, 0), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 2 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, y + dy, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (const [index, [width, crest]] of shell.entries()) {
    const run = index - 8;
    for (let side = -width; side <= width; side++) {
      const edge = Math.abs(side) === width;
      const roof = floor + crest - Math.ceil(Math.abs(side) / 2);
      let bottom = roof - 1;
      if (edge) {
        const [a, b] = at(run, side), y = cap(a, b);
        if (y === null || y < floor - 3 || y >= roof - 1) return null;
        footings.push([a, y, b]);
        bottom = y + 1;
      }
      for (let y = bottom; y <= roof; y++) {
        const id = y === roof ? side === 0 && Math.abs(run) <= 3 ? clearIce : rime : blueIce;
        if (!put(run, side, y, id)) return null;
      }
    }
  }
  const blocked = new Set(cells.map(([a, y, b]) => worldKey(a, y, b)));
  if (route.some(([a, feet, b]) => [0, 1, 2].some(dy => blocked.has(worldKey(a, feet + dy, b))))) return null;
  return { name: 'Hollow Glacier', origin: [x, floor, z], axis: dx ? 'x' : 'z', cells, footings, route,
    crest: [x, floor + 12, z], ceiling: [x, floor + 11, z] };
}

export const openHollowGlacierWitness = openFrostboundIceFormationWitness;
