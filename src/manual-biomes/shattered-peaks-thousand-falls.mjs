// Three physical Pack 2 streams spill from a retained alpine cliff.
import { BLOCK, worldKey } from '../voxel.mjs';
import { waterCell } from '../block-packs/pack-2/water.mjs';
import { mountainV8Material } from './mountain-v8-materials.mjs';
import { openSkywaterPoolWitness } from './shattered-peaks-skywater.mjs';

const directions = [[1, 0, 'east'], [0, 1, 'south'], [-1, 0, 'west'], [0, -1, 'north']];
const sourceWater = waterCell();

export function surveyThousandFalls(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || !directions[turn] || typeof reservedAt !== 'function') return null;
  const [dx, dz, flow] = directions[turn];
  const at = (run, side) => [x + run * dx - side * dz, z + run * dz + side * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves?.get(a, y, b) !== undefined || reservedAt(a, y, b);
  const rock = (a, y, b) => mountainV8Material(world.get(a, y, b))?.terrain === true && !protectedAt(a, y, b);
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  const crest = world.terraceColumn(x, z)?.topY;
  if (!Number.isInteger(crest) || crest < 34 || crest > 198) return null;
  const runoff = waterCell({ level: 2, flow });
  const cells = [], falls = [], banks = [];
  function add(a, y, b, water = sourceWater) {
    if (!clear(a, y, b)) return false;
    cells.push([a, y, b, water.id, water]);
    return true;
  }
  for (const side of [-2, 0, 2]) {
    const bed = Array.from({ length: 6 }, (_, run) => {
      const [a, b] = at(run, side);
      return [a, world.terraceColumn(a, b)?.topY, b];
    });
    if (bed.some(([a, y, b]) => !Number.isInteger(y) || !rock(a, y, b))) return null;
    const [a, high, b] = bed[0], [u, low, v] = bed.at(-1);
    if (Math.abs(high - crest) > 3 || high - low < 6 || high - low > 18 || !add(a, high + 1, b)) return null;
    let drops = 0, lip;
    for (let run = 1; run < bed.length; run++) {
      const [px, previous, pz] = bed[run - 1], [x, y, z] = bed[run], grade = previous - y;
      if (grade < 0 || grade > 6) return null;
      if (grade > 0) {
        drops++;
        lip ??= [x, previous + 1, z];
      }
      for (let level = y + 1; level <= previous + 1; level++) {
        if (level <= previous && !rock(px, level, pz) || !add(x, level, z)) return null;
      }
    }
    if (drops < 2) return null;
    const [p, q] = at(6, side);
    if (!rock(p, low, q) || !add(p, low + 1, q, runoff)) return null;
    banks.push(...bed, [p, low, q]);
    falls.push({ head: [a, high + 1, b], lip, toe: [p, low + 1, q], bottom: [u, low + 1, v], drop: high - low, drops });
  }
  return { name: 'The Thousand Falls', origin: falls[1].head, cells, falls, banks, cuts: [], sill: [] };
}

export const openThousandFallsWitness = openSkywaterPoolWitness;
