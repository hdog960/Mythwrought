// SP8 native rock arch founded on both banks of existing upper terrain.
import { BLOCK, worldKey } from '../voxel.mjs';
import { MOUNTAIN_V8_MATERIAL as material } from './mountain-v8-materials.mjs';
import { openShatteredNaturalShapeWitness } from './shattered-peaks-conifers.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const regions = new Set(['broken-ridges', 'emerald-highlands', 'crystal-escarpments']);
const rock = new Set([material.stone, material.gneiss, material.slate, material.scree]);
const bands = [[12, 14], [12, 14], [11, 14], [10, 13], [9, 12], [8, 11], [6, 10], [3, 8], [0, 6]];

export function surveyTitansArch(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  if (!regions.has(planMountainSubregionAt(x, z, world.seed))) return null;
  const at = (span, approach) => axis === 'x' ? [x + span, z + approach] : [x + approach, z + span];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b);
  const floor = world.terraceColumn(x, z)?.topY;
  if (!Number.isInteger(floor) || floor < 25 || floor > 122) return null;
  const cells = [], footings = [], route = [];
  for (let run = -7; run <= 8; run++) {
    const [a, b] = at(0, run), surface = world.terraceColumn(a, b)?.topY;
    if (!Number.isInteger(surface) || Math.abs(surface - floor) > 4 || world.get(a, surface, b) === BLOCK.AIR ||
        protectedAt(a, surface, b)) return null;
    if (route.length && Math.abs(route.at(-1)[1] - surface - 1) > 1) return null;
    for (let y = surface + 1; y <= surface + 3; y++) {
      if (world.get(a, y, b) !== BLOCK.AIR || protectedAt(a, y, b)) return null;
    }
    route.push([a, surface + 1, b]);
  }
  for (let span = -8; span <= 8; span++) for (let run = 0; run <= 1; run++) {
    const [a, b] = at(span, run);
    if (!regions.has(planMountainSubregionAt(a, b, world.seed))) return null;
    const [low, high] = bands[Math.abs(span)];
    let bottom = floor + low;
    if (Math.abs(span) >= 7) {
      const ground = world.terraceColumn(a, b)?.topY;
      if (!Number.isInteger(ground) || ground < floor - 12 || ground > floor + 5 || world.get(a, ground, b) === BLOCK.AIR ||
          !rock.has(world.get(a, ground - 4, b)) || protectedAt(a, ground, b)) return null;
      bottom = ground + 1;
      footings.push([a, ground, b]);
    }
    for (let y = bottom; y <= floor + high; y++) {
      if (world.get(a, y, b) !== BLOCK.AIR || world.originalNatural(a, y, b) !== BLOCK.AIR || protectedAt(a, y, b)) return null;
      const id = ((a + b + Math.floor(y / 2)) & 3) === 0 ? material.slate : material.gneiss;
      cells.push([a, y, b, id]);
    }
  }
  return { name: 'The Titan’s Arch', origin: [x, floor, z], axis, cells, footings, route };
}

export const openTitansArchWitness = (world, arch) => openShatteredNaturalShapeWitness(world, arch, 'rock arch');
