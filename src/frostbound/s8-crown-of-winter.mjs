// A ring of wind-sculpted ice pinnacles around an open White Expanse approach.
import { BLOCK, worldKey } from '../voxel.mjs';
import { whiteExpanseWeight } from './s4-white-expanse.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const peaks = [[-7, 0, 6], [-6, -4, 9], [-3, -7, 11], [0, -8, 13], [3, -7, 10], [6, -4, 9], [7, 0, 6]];

export function surveyCrownOfWinter(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function' ||
      whiteExpanseWeight(x, z, world.seed) < .82) return null;
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const at = (a, b) => [x + a * dx - b * dz, z + a * dz + b * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const vacant = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    if (whiteExpanseWeight(a, b, world.seed) < .65) return null;
    const floor = Math.max(...world._columnPlan(a, b).keys());
    if (floor < 4 || floor > 14 || !caps.has(world.get(a, floor, b)) || protectedAt(a, floor, b) ||
        protectedAt(a, floor - 1, b) || world.get(a, floor - 1, b) === BLOCK.AIR) return null;
    return floor;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const cells = [], footings = [], route = [];
  for (let run = 6; run >= -5; run--) {
    const [a, b] = at(0, run), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 2 ||
        (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => vacant(a, ground + dy, b))) return null;
    route.push([a, ground + 1, b]);
  }
  for (const [a, b, height] of peaks) {
    const crown = floor + height, shoulder = Math.sign(a);
    for (const [dx, dz, top] of [[0, 0, crown], [0, 1, crown - 3], [shoulder || 1, 0, crown - 5]]) {
      const [c, d] = at(a + dx, b + dz), ground = cap(c, d);
      if (ground === null || Math.abs(ground - floor) > 2 || ground >= top) return null;
      footings.push([c, ground, d]);
      for (let y = ground + 1; y <= top; y++) {
        if (!vacant(c, y, d)) return null;
        cells.push([c, y, d, y === top ? rime : dx === 0 && dz === 0 && y > crown - 4 ? clearIce : blueIce]);
      }
    }
  }
  const [a, b] = at(0, -8);
  return { name: 'Crown of Winter', origin: [x, floor, z], axis: turn % 2 === 0 ? 'z' : 'x',
    tip: [a, floor + 13, b], cells, footings, route };
}

export const openCrownOfWinterWitness = openFrostboundIceFormationWitness;
