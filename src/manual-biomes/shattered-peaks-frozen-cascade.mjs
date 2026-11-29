// A frozen chute fused to native rock, with an open walk below its toe.
import { BLOCK, worldKey } from '../voxel.mjs';
import { mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';

const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const clearIce = 275, blueIce = 276, rime = 279;

export function surveyFrozenCascade(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || !directions[turn] || typeof reservedAt !== 'function') return null;
  const [dx, dz] = directions[turn];
  const at = (run, side) => [x + run * dx - side * dz, z + run * dz + side * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves?.get(a, y, b) !== undefined || reservedAt(a, y, b);
  const rock = (a, y, b) => mountainV8Material(world.get(a, y, b))?.terrain === true && !protectedAt(a, y, b);
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR &&
    world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(run, side) {
    const [a, b] = at(run, side), y = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(y) && y >= 24 && y <= 225 && rock(a, y, b) ? [a, y, b] : null;
  }

  const center = Array.from({ length: 7 }, (_, run) => cap(run, 0));
  if (center.some(point => point === null)) return null;
  const drop = center[0][1] - center.at(-1)[1];
  if (drop < 8 || drop > 20) return null;
  const route = [], cells = [], footings = [], faces = [];
  for (let side = -4; side <= 4; side++) {
    const floor = cap(8, side);
    if (!floor) return null;
    const [a, y, b] = floor;
    if (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1 || ![1, 2, 3].every(rise => clear(a, y + rise, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (let run = 0; run < center.length; run++) {
    const y = center[run][1], previous = center[run - 1]?.[1] ?? y;
    const grade = previous - y;
    if (grade < 0 || grade > 6) return null;
    for (const side of [-1, 0, 1]) {
      const footing = side === 0 ? center[run] : cap(run, side);
      if (!footing || Math.abs(footing[1] - y) > 3) return null;
      const [a, base, b] = footing;
      footings.push(footing);
      const top = Math.max(base + 1, y + 1, side === 0 ? previous + 1 : previous);
      for (let level = base + 1; level <= top; level++) {
        if (!clear(a, level, b)) return null;
        const id = level === top ? side === 0 ? clearIce : rime : blueIce;
        cells.push([a, level, b, id]);
      }
      if (side === 0 && grade >= 2) faces.push([a, top - 1, b]);
    }
  }
  if (faces.length < 2) return null;
  const head = [x, center[0][1] + 1, z];
  return { name: 'The Frozen Cascade', origin: head, head, drop, cells, footings, route, faces };
}

export const openFrozenCascadeWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'frozen-cascade');
