// S6 geological discovery in an original Silverwood rock or ice clearing.
import { BLOCK, worldKey } from '../voxel.mjs';
import { ENVIRONMENT_GROUND as geology } from '../environment-ground.mjs';
import { silverwoodWeight } from './s4-silverwood-barrens.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const nativeFloor = new Set([272, 275, 276, 279, geology.slate, geology.gneiss]);
const pillars = [[-3, -3, 3], [-2, 2, 5], [2, -2, 4], [3, 3, 3]];

export function surveyWhisperingStones(world, { x, z, axis }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || silverwoodWeight(x, z, world.seed) < .8) return null;
  const at = (along, across) => axis === 'x' ? [x + along, z + across] : [x + across, z + along];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    if (silverwoodWeight(a, b, world.seed) < .7) return null;
    const floor = Math.max(...world._columnPlan(a, b).keys());
    if (floor < 3 || floor > 16 || !nativeFloor.has(world.get(a, floor, b)) ||
        world.get(a, floor - 1, b) === BLOCK.AIR || protectedAt(a, floor, b) || protectedAt(a, floor - 1, b)) return null;
    return floor;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [], cells = [], footings = [];
  for (let along = -5; along <= 5; along++) {
    const [a, b] = at(along, 0), y = cap(a, b);
    if (y !== floor) return null;
    for (let offset = 1; offset <= 3; offset++) {
      if (world.get(a, y + offset, b) !== BLOCK.AIR || protectedAt(a, y + offset, b)) return null;
    }
    route.push([a, y + 1, b]);
  }
  for (const [along, across, height] of pillars) {
    for (const width of [across, across + Math.sign(across)]) {
      const [a, b] = at(along, width), y = cap(a, b), top = width === across ? height : height - 1;
      if (y === null || Math.abs(y - floor) > 1) return null;
      footings.push([a, y, b]);
      for (let offset = 1; offset <= top; offset++) {
        if (world.get(a, y + offset, b) !== BLOCK.AIR || protectedAt(a, y + offset, b)) return null;
        cells.push([a, y + offset, b, offset === top ? 276 : width === across ? geology.slate : geology.gneiss]);
      }
    }
  }
  return { name: 'Whispering Stones', origin: [x, floor, z], axis, route, footings, cells };
}

export const openWhisperingStonesWitness = openFrostboundIceFormationWitness;
