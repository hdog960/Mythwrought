import { biome130Block } from '../biome130-registry.mjs';
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material, mountainV8Material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const obsidian = biome130Block('biome130:107').blockId;
const rock = new Set([material.stone, material.slate, material.gneiss, material.scree]);
const prongs = [4, 0, 2, 0, 5, 0, 2, 0, 4];

export function surveyObsidianCrown(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function' ||
      planMountainSubregionAt(x, z, world.seed) !== 'crown-peaks') return null;
  const at = (run, side) => axis === 'x' ? [x + run, z + side] : [x + side, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves?.get(a, y, b) !== undefined || reservedAt(a, y, b);
  const clear = (a, y, b) => world.get(a, y, b) === BLOCK.AIR &&
    world.originalNatural(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function surface(a, b) {
    const y = world.terraceColumn(a, b)?.topY;
    return Number.isInteger(y) && y >= 25 && y <= 133 &&
      mountainV8Material(world.get(a, y, b))?.terrain && rock.has(world.get(a, y - 3, b)) &&
      [0, 1, 2, 3].every(depth => !protectedAt(a, y - depth, b)) ? y : null;
  }

  const floor = surface(x, z);
  if (floor === null) return null;
  const cells = [], footings = [], route = [], rim = floor + 4;
  for (let run = -7; run <= 7; run++) {
    const [a, b] = at(run, 0), ground = surface(a, b);
    if (ground === null || Math.abs(ground - floor) > 4 ||
        (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(rise => clear(a, ground + rise, b))) return null;
    route.push([a, ground + 1, b]);
  }

  const columns = prongs.map((height, index) => [index - 4, 3, height]);
  columns.push([-3, 4, -1], [0, 4, -1], [3, 4, -1]);
  for (const [run, side, prong] of columns) {
    const [a, b] = at(run, side), ground = surface(a, b);
    if (ground === null || Math.abs(ground - floor) > 3 || ground >= rim + prong ||
        planMountainSubregionAt(a, b, world.seed) !== 'crown-peaks') return null;
    footings.push([a, ground, b]);
    for (let y = ground + 1; y <= rim + prong; y++) {
      if (!clear(a, y, b)) return null;
      cells.push([a, y, b, prong > 0 && y === rim + prong ? obsidian : material.slate]);
    }
  }
  const [crestX, crestZ] = at(0, 3);
  return { name: 'The Obsidian Crown', origin: [x, floor, z], axis, cells, footings, route, crest: [crestX, rim + 5, crestZ] };
}

export const openObsidianCrownWitness = (world, plan) => openShatteredNaturalShapeWitness(world, plan, 'obsidian crown');
