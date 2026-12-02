import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const regions = new Set(['crown-peaks', 'broken-ridges', 'emerald-highlands']);
const deck = [];
for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) {
  if (u * u + v * v <= 20) deck.push([u, v]);
}

export function surveyStarwatchObservatory(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function' ||
      !regions.has(planMountainSubregionAt(x, z, world.seed))) return null;
  const at = (u, v) => axis === 'x' ? [x + u, z + v] : [x + v, z + u];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves?.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR &&
    world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function surface(a, b) {
    const y = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(y) && y >= 21 && y <= 212 && [0, 1].every(depth =>
      mountainV8Material(world.get(a, y - depth, b))?.terrain && !protectedAt(a, y - depth, b)) ? y : null;
  }
  const center = surface(x, z);
  if (center === null) return null;
  const supports = deck.map(([u, v]) => surface(...at(u, v)));
  if (supports.some(ground => ground === null)) return null;
  const floor = Math.max(...supports) + 1;
  if (floor - Math.min(...supports) > 9) return null;
  const route = [], cells = [], footings = [];
  for (let u = -9; u <= 9; u++) {
    const [a, b] = at(u, 0), distance = Math.abs(u);
    const native = distance <= 4 ? floor : surface(a, b);
    if (native === null) return null;
    const y = Math.max(native, floor - Math.max(0, distance - 4));
    if ((distance === 9 && y !== native) || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(rise => clear(a, y + rise, b))) return null;
    if (y > native) {
      footings.push([a, native, b]);
      for (let level = native + 1; level <= y; level++) {
        if (!clear(a, level, b)) return null;
        cells.push([a, level, b, material.gneiss]);
      }
    }
    route.push([a, y + 1, b]);
  }
  for (const [index, [u, v]] of deck.entries()) {
    const [a, b] = at(u, v), ground = supports[index];
    footings.push([a, ground, b]);
    // Keep the cardinal sight lines open between the four low rim segments.
    const rim = Math.abs(u) >= 2 && Math.abs(v) >= 2 && u * u + v * v >= 13;
    const top = floor + (rim ? 1 : 0);
    if (!clear(a, top + 1, b)) return null;
    for (let y = ground + 1; y <= top; y++) {
      if (!clear(a, y, b)) return null;
      cells.push([a, y, b, y === floor && (u === 0 || v === 0) ? material.gneiss : material.slate]);
    }
  }
  for (let y = floor + 1; y <= floor + 20; y++) if (!clear(x, y, z)) return null;
  const [a, b] = at(3, 3);
  return { name: 'The Starwatch Observatory', origin: [x, floor, z], axis, cells, footings, route,
    marker: [x, floor, z], crest: [a, floor + 1, b] };
}

export const openStarwatchObservatoryWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'Starwatch Observatory');
