// Twin blue-ice piers frame a glacier route with a raised rime crest.
import { BLOCK, worldKey } from '../voxel.mjs';
import { glacierlandsWeight } from './s4-glacierlands.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);

export function surveyFrostboundGateway(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function' ||
      glacierlandsWeight(x, z, world.seed) < .78) return null;
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const at = (run, cross) => [x + run * dx - cross * dz, z + run * dz + cross * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (glacierlandsWeight(a, b, world.seed) < .66) return null;
    const y = Math.max(...world._columnPlan(a, b).keys());
    return y >= 4 && y <= 13 && caps.has(world.get(a, y, b)) && !protectedAt(a, y, b) &&
      world.get(a, y - 1, b) !== BLOCK.AIR && !protectedAt(a, y - 1, b) ? y : null;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [], footings = [], cells = [];
  function put(run, cross, bottom, top, id) {
    const [a, b] = at(run, cross);
    for (let y = bottom; y <= top; y++) {
      if (!clear(a, y, b)) return false;
      cells.push([a, y, b, id]);
    }
    return true;
  }
  for (let run = -6; run <= 6; run++) {
    const [a, b] = at(run, 0), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 1 || (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, ground + dy, b))) return null;
    route.push([a, ground + 1, b]);
  }
  for (const side of [-1, 1]) for (const [run, width, height] of [[0, 2, 6], [1, 2, 6], [0, 3, 3], [1, 3, 4], [1, 4, 2]]) {
    const cross = side * width, [a, b] = at(run, cross), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 1 || !put(run, cross, ground + 1, floor + height, blueIce)) return null;
    footings.push([a, ground, b]);
  }
  for (const run of [0, 1]) for (let cross = -1; cross <= 1; cross++) {
    if (!put(run, cross, floor + 5, floor + 6, run === 0 && cross !== 0 ? rime : clearIce)) return null;
  }
  for (const cross of [-1, 0, 1]) {
    if (!put(0, cross, floor + 7, floor + 7, rime)) return null;
  }
  if (!put(0, 0, floor + 8, floor + 8, clearIce)) return null;
  return { name: 'Frostbound Gateway', origin: [x, floor, z], axis: dx ? 'x' : 'z', route, cells, footings,
    crest: [x, floor + 8, z] };
}

export const openFrostboundGatewayWitness = openFrostboundIceFormationWitness;
