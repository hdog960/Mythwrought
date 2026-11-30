import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export function surveyVaultOfStone(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !Number.isInteger(turn) || !directions[turn] || typeof reservedAt !== 'function' ||
      planMountainSubregionAt(x, z, world.seed) !== 'broken-ridges') return null;
  const [dx, dz] = directions[turn];
  const at = (run, side) => [x + dx * run + dz * side, z + dz * run - dx * side];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves?.get(a, y, b) !== undefined || world.originalNatural(a, y, b) !== BLOCK.AIR;
  const solid = (a, y, b) => mountainV8Material(world.get(a, y, b))?.terrain && !protectedAt(a, y, b);
  const top = (a, b) => world.terraceColumn(a, b)?.topY;
  const floor = top(...at(-8, 0)), innerTop = top(x, z);
  if (!Number.isInteger(floor) || floor < 27 || floor > 151 || !Number.isInteger(innerTop) || innerTop < floor + 4) return null;

  const cells = [], footings = [], roof = [], route = [];
  for (let run = -8; run <= 8; run++) {
    const room = run >= 0, covered = run >= -2, width = room ? 3 : 1;
    const level = run < -6 ? top(...at(run, 0)) : floor;
    if (!Number.isInteger(level) || Math.abs(level - floor) > 1) return null;
    for (let side = -width; side <= width; side++) {
      const [a, b] = at(run, side), cap = top(a, b), bodyCells = room && Math.abs(side) === 3 ? 2 : 3;
      if (!Number.isInteger(cap) || cap < level || !solid(a, level, b)) return null;
      if (!covered && (run < -6 ? cap > level : cap > level + 8)) return null;
      footings.push([a, level, b]);
      if (side === 0) route.push([a, level + 1, b]);
      const ceiling = level + bodyCells + 1;
      if (covered) {
        if (cap < ceiling || !solid(a, ceiling, b)) return null;
        roof.push([a, ceiling, b]);
      }
      const stop = covered ? ceiling - 1 : Math.max(cap, level + 3);
      for (let y = level + 1; y <= stop; y++) {
        if (protectedAt(a, y, b)) return null;
        const id = world.get(a, y, b);
        if (mountainV8Material(id)?.terrain) cells.push([a, y, b, BLOCK.AIR]);
        else if (covered || id !== BLOCK.AIR) return null;
      }
    }
  }
  for (let run = -2; run <= 9; run++) {
    const edges = run === 9 ? [-3, -2, -1, 0, 1, 2, 3] :
      run === -1 ? [-3, -2, 2, 3] : run < 0 ? [-2, 2] : [-4, 4];
    for (const side of edges) {
      const [a, b] = at(run, side);
      if (![0, 1, 2, 3].every(rise => solid(a, floor + rise, b))) return null;
      if ([1, 4, 7].includes(run)) cells.push([a, floor + 2, b, material.slate]);
    }
  }
  const [a, b] = at(4, -4);
  return { name: 'The Vault of Stone', origin: [x, floor, z], turn, cells, footings, roof, route, marker: [a, floor + 2, b] };
}

export const openVaultOfStoneWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'vault of stone');
