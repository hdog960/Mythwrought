// Two separated glacial shards rising above an original walking shelf.
import { BLOCK, worldKey } from '../voxel.mjs';
import { glacierlandsWeight } from './s4-glacierlands.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const shards = [
  { center: [0, 0], base: 2, levels: [[0, 0, 2], [0, 0, 2], [-1, 0, 1], [-1, 0, 1], [-1, 0, 1],
    [-1, 1, 1], [-1, 1, 1], [-1, 1, 0], [-2, 1, 1], [-2, 1, 0], [-2, 1, 0]] },
  { center: [5, -2], base: 1, levels: [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, -1, 1],
    [0, -1, 0], [0, -1, 0]] }
];

export function surveyShatteredSpire(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || !directions[turn] || typeof reservedAt !== 'function' ||
      glacierlandsWeight(x, z, world.seed) < .74) return null;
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
  const route = [], footings = [], cells = [], tips = [];
  function put(run, side, y, id) {
    const [a, b] = at(run, side);
    if (!clear(a, y, b)) return false;
    cells.push([a, y, b, id]);
    return true;
  }
  for (let run = -6; run <= 8; run++) {
    const [a, b] = at(run, 4), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 3 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, y + dy, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (const { center: [run, side], base, levels } of shards) {
    for (let a = -base; a <= base; a++) for (let b = -base; b <= base; b++) {
      if (Math.abs(a) + Math.abs(b) > base) continue;
      const [px, pz] = at(run + a, side + b), native = cap(px, pz);
      if (native === null || Math.abs(native - floor) > 2 || native >= floor + 2) return null;
      for (let y = native + 1; y <= floor + 2; y++) {
        if (!put(run + a, side + b, y, blueIce)) return null;
      }
      footings.push([px, native, pz]);
    }
    for (const [index, [a, b, radius]] of levels.entries()) {
      const y = floor + index + 3;
      for (let i = -radius; i <= radius; i++) for (let j = -radius; j <= radius; j++) {
        if (Math.abs(i) + Math.abs(j) > radius) continue;
        const id = index >= levels.length - 2 ? clearIce : i === -radius ? rime : blueIce;
        if (!put(run + a + i, side + b + j, y, id)) return null;
      }
    }
    const [a, b] = levels.at(-1), [tx, tz] = at(run + a, side + b);
    tips.push([tx, floor + levels.length + 2, tz]);
  }
  return { name: 'Shattered Spire', origin: [x, floor, z], axis: dx ? 'x' : 'z', cells, footings, route, crest: tips[0], tips };
}

export const openShatteredSpireWitness = openFrostboundIceFormationWitness;
