// An abandoned White Expanse enclosure with two gates and four rooted towers.
import { BLOCK, worldKey } from '../voxel.mjs';
import { whiteExpanseWeight } from './s4-white-expanse.mjs';
import { openFrostboundIceFormationWitness } from './s5-glacier-arch.mjs';

const snow = 272, clearIce = 275, blueIce = 276, rime = 279;
const caps = new Set([snow, clearIce, blueIce, rime]);
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export function surveyIceboundFortress(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || !directions[turn] || typeof reservedAt !== 'function' ||
      whiteExpanseWeight(x, z, world.seed) < .76) return null;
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
  const route = [], footings = [], cells = [], crests = [], gates = [];
  function put(run, side, level, id) {
    const [a, b] = at(run, side), y = floor + level;
    if (!clear(a, y, b)) return false;
    cells.push([a, y, b, id]);
    return true;
  }
  for (let run = -8; run <= 8; run++) {
    const [a, b] = at(run, 0), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 2 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, y + dy, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (let run = -6; run <= 6; run++) for (let side = -5; side <= 5; side++) {
    const end = Math.abs(run) === 6, long = Math.abs(side) === 5;
    const tower = Math.abs(run) >= 5 && Math.abs(side) >= 4;
    const gate = end && Math.abs(side) <= 1;
    const turretTip = tower && end && long;
    if (gate) {
      const [a, b] = at(run, side), y = cap(a, b);
      if (y === null || y > floor + 1 || ![1, 2, 3].every(dy => clear(a, y + dy, b))) return null;
      if (!put(run, side, 5, rime) || !put(run, side, 6, side === 0 ? clearIce : blueIce)) return null;
      if (side === 0) gates.push([a, floor + 6, b]);
    } else if (end || long || tower) {
      const [a, b] = at(run, side), y = cap(a, b);
      if (y === null || Math.abs(y - floor) > 2) return null;
      footings.push([a, y, b]);
      const gatePier = end && Math.abs(side) === 2;
      const top = turretTip ? 8 : tower || gatePier ? 6 : 3 + Number((run + side + 12) % 2 === 0);
      for (let level = y - floor + 1; level <= top; level++) {
        const id = level === top ? turretTip ? clearIce : rime : blueIce;
        if (!put(run, side, level, id)) return null;
      }
      if (turretTip) crests.push([a, floor + 8, b]);
    }
  }
  return { name: 'Icebound Fortress', origin: [x, floor, z], axis: dx ? 'x' : 'z', cells, footings, route,
    crest: crests[0], crests, gates };
}

export const openIceboundFortressWitness = openFrostboundIceFormationWitness;
