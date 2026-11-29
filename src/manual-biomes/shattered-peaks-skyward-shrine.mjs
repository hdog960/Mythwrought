// A slate doorway and crystal altar on a retained high-mountain approach.
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';

const pillars = [[0, -2, 5], [0, 2, 5], [1, -2, 4], [1, 2, 4],
  [-2, -3, 2], [-2, 3, 2], [3, 2, 2], [3, 3, 4], [4, 3, 2]];

export function surveySkywardShrine(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (run, cross) => axis === 'x' ? [x + run, z + cross] : [x + cross, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves?.get(a, y, b) !== undefined || reservedAt(a, y, b);
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    const y = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(y) && y >= 142 && y <= 235 && [0, 1].every(dy =>
      mountainV8Material(world.get(a, y - dy, b))?.terrain && !protectedAt(a, y - dy, b)) ? y : null;
  }
  const floor = cap(x, z);
  if (floor === null) return null;
  const route = [], footings = [], cells = [];
  function put(run, cross, bottom, top, id) {
    const [a, b] = at(run, cross);
    for (let y = bottom; y <= top; y++) {
      if (!clear(a, y, b)) return false;
      cells.push([a, y, b, id]);
    }
    return true;
  }
  for (let run = -5; run <= 5; run++) {
    const [a, b] = at(run, 0), ground = cap(a, b);
    if (ground === null || Math.abs(ground - floor) > 5 || (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => clear(a, ground + dy, b))) return null;
    route.push([a, ground + 1, b]);
  }
  for (const [run, cross, height] of pillars) {
    const [a, b] = at(run, cross), ground = cap(a, b), top = floor + height;
    if (ground === null || ground >= top || ground > floor + 3 || ground < floor - 5 ||
        !put(run, cross, ground + 1, top, material.slate)) return null;
    footings.push([a, ground, b]);
  }
  for (const cross of [-1, 0, 1]) {
    if (!put(0, cross, floor + 5, floor + 6, material.gneiss)) return null;
  }
  if (!put(0, 0, floor + 7, floor + 7, BLOCK.CRYSTAL) || !put(3, 3, floor + 5, floor + 5, BLOCK.CRYSTAL)) return null;
  const [a, b] = at(3, 3);
  return { name: 'The Skyward Shrine', origin: [x, floor, z], axis, cells, footings, route,
    altar: [a, floor + 5, b], crest: [x, floor + 7, z] };
}

export const openSkywardShrineWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'skyward-shrine');
