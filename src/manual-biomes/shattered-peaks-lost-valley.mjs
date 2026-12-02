import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const regions = new Set(['emerald-highlands', 'ironpine-highlands', 'skywater-basins', 'broken-ridges', 'crystal-escarpments']);
const bankHeights = [3, 4, 5, 6, 7, 6, 8, 6, 5, 7, 5, 4, 3];
const legacyTerrain = new Set([BLOCK.GRASS, BLOCK.DIRT, BLOCK.STONE]);

export function surveyLostValley(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function' ||
      !regions.has(planMountainSubregionAt(x, z, world.seed))) return null;
  const at = (along, side) => axis === 'x' ? [x + along, z + side] : [x + side, z + along];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves?.get(a, y, b) !== undefined;
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR &&
    world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function surface(a, b) {
    const y = world.terraceColumn(a, b)?.topY;
    if (!Number.isInteger(y) || y < 16 || y > 160 || protectedAt(a, y, b)) return null;
    const id = world.get(a, y, b);
    return (mountainV8Material(id)?.terrain || legacyTerrain.has(id)) && world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const center = surface(x, z);
  if (center === null) return null;
  const route = [], cells = [], footings = [];
  let crest;
  for (let along = -9; along <= 9; along++) {
    const [a, b] = at(along, 0), floor = surface(a, b);
    if (floor === null || (route.length && Math.abs(floor + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(rise => clear(a, floor + rise, b))) return null;
    route.push([a, floor + 1, b]);
  }
  let shelteredStations = 0;
  const banks = bankHeights.map((height, index) => {
    const along = index - 6;
    return [-1, 1].map(side => {
      const [a, b] = at(along, side * (side === -1 ? 4 : 6)), y = surface(a, b);
      return { a, b, y, rise: side === -1 ? height : bankHeights.at(-1 - index) };
    });
  });
  if (banks.some(bank => bank.some(({ y }) => y === null))) return null;
  for (const [index, bank] of banks.entries()) {
    const floor = route[index + 3][1] - 1, tops = [];
    for (const [side, { a, b, y, rise }] of bank.entries()) {
      const top = Math.max(y + rise, (banks[index - 1]?.[side].y ?? y) + 1, (banks[index + 1]?.[side].y ?? y) + 1);
      if (Math.abs(y - floor) > 8 || top - y > 11) return null;
      footings.push([a, y, b]);
      tops.push(top);
      for (let level = y + 1; level <= top; level++) {
        if (!clear(a, level, b)) return null;
        cells.push([a, level, b, level >= top - 1 ? material.gneiss : material.scree]);
      }
      if (!crest || top > crest[1]) crest = [a, top, b];
    }
    if (Math.min(...tops) - floor >= 4) shelteredStations++;
  }
  if (shelteredStations < 7) return null;
  return { name: 'The Lost Valley', origin: [x, center, z], axis, route, cells, footings, shelteredStations, crest };
}

export const openLostValleyWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'Lost Valley');
