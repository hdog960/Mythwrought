// A weathered stone stair follows a short natural break in the mountain ridge.
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { replayShatteredPeaksGroundRoute } from './shattered-peaks-ground-route.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

export function surveyBrokenStair(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function' ||
    planMountainSubregionAt(x, z, world.seed) !== 'broken-ridges') return null;
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const at = (run, side) => [x + run * dx - side * dz, z + run * dz + side * dx];
  const protectedAt = (x, y, z) => world.edits.has(worldKey(x, y, z)) || reservedAt(x, y, z) ||
    world.environmentCaves?.get(x, y, z) !== undefined;
  const air = (x, y, z) => !protectedAt(x, y, z) && world.get(x, y, z) === BLOCK.AIR && world.originalNatural(x, y, z) === BLOCK.AIR;
  function cap(x, z) {
    const y = world.terraceColumn(x, z)?.topY;
    return Number.isInteger(y) && y >= 32 && y <= 126 && [0, 1].every(dy =>
      !protectedAt(x, y - dy, z) && mountainV8Material(world.get(x, y - dy, z))?.terrain) ? y : null;
  }
  const length = 13;
  const ground = Array.from({ length }, (_, run) => {
    const [x, z] = at(run, 0);
    return { x, z, floor: cap(x, z) };
  });
  if (ground.some(row => row.floor === null)) return null;
  const rise = ground.at(-1).floor - ground[0].floor;
  if (rise < 4 || rise > 9) return null;
  // Retain bare landings between surviving treads, with the least stone
  // fill needed to connect each tread to the original ridge.
  const treads = ground.map(({ floor }, i) => floor + Number(i % 4 === 2));
  const route = ground.map(({ x, z }, i) => ({ x, z,
    feet: 1 + Math.max(...treads.map((floor, j) => floor - Math.abs(i - j))) }));
  if (route[0].feet !== ground[0].floor + 1 || route.at(-1).feet !== ground.at(-1).floor + 1) return null;
  const cells = [], footings = [];
  for (const [i, { x, z, feet }] of route.entries()) {
    const floor = ground[i].floor;
    if (feet - floor > 3 || !Array.from({ length: feet - floor + 1 }, (_, n) => floor + n + 1).every(y => air(x, y, z))) return null;
    if (feet === floor + 1) continue;
    footings.push([x, floor, z]);
    for (let y = floor + 1; y < feet; y++) cells.push([x, y, z, y === feet - 1 ? material.slate : material.gneiss]);
  }
  if (cells.length < 3 || cells.length > 12) return null;
  const steps = cells.length, fragments = [];
  for (const [run, side] of [[2, -1], [4, 1], [7, -1], [9, 1]]) {
    const [a, b] = at(run, side), y = cap(a, b);
    if (y === null || Math.abs(y + 1 - route[run].feet) > 2 || !air(a, y + 1, b)) continue;
    footings.push([a, y, b]);
    const stone = [a, y + 1, b, material.gneiss];
    cells.push(stone);
    fragments.push(stone);
  }
  if (fragments.length < 3) return null;
  const plan = { name: 'The Broken Stair', origin: [x, ground[0].floor, z], rise, steps, fragments, route, cells, footings };
  const witness = openBrokenStairWitness(world, plan);
  const forward = replayShatteredPeaksGroundRoute(witness, route);
  const reverse = replayShatteredPeaksGroundRoute(witness, [...route].reverse());
  return forward.ok && reverse.ok ? { ...plan, forward, reverse } : null;
}

export const openBrokenStairWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'broken-stair');
