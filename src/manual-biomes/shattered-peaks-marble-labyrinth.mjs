import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const regions = new Set(['broken-ridges', 'crown-peaks', 'crystal-escarpments']);
const range = (start, end) => Array.from({ length: end - start + 1 }, (_, index) => start + index);
const spine = range(-12, 6).map(u => [u, 0]);
const branches = [-1, 1].map(side => [
  ...range(0, 4).map(v => [-4, side * v]), ...range(-3, 4).map(u => [u, side * 4]),
  ...range(0, 3).toReversed().map(v => [4, side * v]), ...range(-4, 3).toReversed().map(u => [u, 0])
]);

export function surveyMarbleLabyrinth(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !Number.isInteger(turn) || !directions[turn] ||
      typeof reservedAt !== 'function' || !regions.has(planMountainSubregionAt(x, z, world.seed))) return null;
  const [dx, dz] = directions[turn];
  const at = (u, v) => [x + dx * u + dz * v, z + dz * u - dx * v];
  const cap = (a, b) => world.terraceColumn(a, b)?.topY;
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves?.get(a, y, b) !== undefined || world.originalNatural(a, y, b) !== BLOCK.AIR;
  const solid = (a, y, b) => mountainV8Material(world.get(a, y, b))?.terrain && !protectedAt(a, y, b);
  const entrance = cap(...at(-12, 0)), inner = cap(x, z);
  if (!Number.isInteger(entrance) || !Number.isInteger(inner) || entrance < 23 || entrance > 164 || inner < entrance) return null;

  const footprint = new Map();
  const touch = (u, v) => footprint.set(`${u},${v}`, [u, v]);
  for (const [u, v] of spine) for (const offset of [-1, 0, 1]) {
    if (u >= -7 || offset === 0) touch(u, v + offset);
  }
  for (const loop of branches) for (const [u, v] of loop) {
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) touch(u + a, v + b);
  }
  const roofHeight = Math.min(...[...footprint.values()].filter(([u]) => u >= -5).map(([u, v]) => cap(...at(u, v))));
  const floor = Math.min(entrance, roofHeight - 4);
  if (!Number.isInteger(floor) || floor < 20 || entrance - floor > 6) return null;
  const cells = [], footings = [], roof = [], pathHeights = new Map();
  for (const [u, v] of footprint.values()) {
    const [a, b] = at(u, v), top = cap(a, b), covered = u >= -5;
    const level = covered ? floor : Math.min(top, Math.max(floor, entrance - (u + 12)));
    if (!Number.isInteger(top) || !Number.isInteger(level) || level < floor || !solid(a, level, b)) return null;
    if (v === 0) pathHeights.set(u, level + 1);
    footings.push([a, level, b]);
    if (covered) {
      if (top < level + 4 || !solid(a, level + 4, b)) return null;
      roof.push([a, level + 4, b]);
    } else if (top > level + 8) return null;
    const stop = covered ? level + 3 : Math.max(level + 3, top);
    for (let y = level + 1; y <= stop; y++) {
      if (protectedAt(a, y, b)) return null;
      const id = world.get(a, y, b);
      if (mountainV8Material(id)?.terrain) cells.push([a, y, b, BLOCK.AIR]);
      else if (covered || id !== BLOCK.AIR) return null;
    }
  }
  // Surface the veined band on the two retained pillars between the passages.
  for (const side of [-2, 2]) for (const u of [-2, 0, 2]) {
    const [a, b] = at(u, side);
    if (footprint.has(`${u},${side}`) || !solid(a, floor + 2, b)) return null;
    cells.push([a, floor + 2, b, material.gneiss]);
  }
  const station = ([u, v]) => {
    const [a, b] = at(u, v);
    return [a, v === 0 ? pathHeights.get(u) : floor + 1, b];
  };
  const route = spine.map(station);
  if (route.some((point, index) => index > 0 && Math.abs(point[1] - route[index - 1][1]) > 1)) return null;
  const [a, b] = at(-2, 2), marker = [a, floor + 2, b];
  return { name: 'The Marble Labyrinth', origin: [x, floor, z], turn, cells, footings, roof,
    route, loops: branches.map(loop => loop.map(station)), marker, crest: [x, floor + 4, z] };
}

export const openMarbleLabyrinthWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'Marble Labyrinth');
